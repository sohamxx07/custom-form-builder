/**
 * CloudForms Non-Destructive Environment Classification & Backfill Tool
 *
 * Inspects Users, Subscriptions, Payments, and WebhookEvents to classify clear
 * synthetic/test records while preserving ambiguous manual-review records
 * (including @cloudforms.io accounts) as `unknown` / `NULL`.
 *
 * Modes:
 *   --dry-run                Inspect and print classification report (default, zero writes)
 *   --apply --confirm        Apply idempotent metadata updates inside a transaction & save rollback snapshot
 *   --rollback=<path> --confirm
 *                            Restore previous isTestRecord / gatewayMode values from a rollback snapshot
 *
 * Optional flags:
 *   --sqlite-path=<path>     Target an isolated SQLite database file
 *   --report=<path>          Write JSON classification report to disk
 *   --rollback-out=<path>    Custom path for generated rollback JSON snapshot during --apply
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');

function getArg(name) {
  const prefix = `--${name}=`;
  const found = process.argv.find((arg) => arg.startsWith(prefix));
  return found ? found.slice(prefix.length) : null;
}

// Allow isolated SQLite targeting before loading backend config / models
const cliSqlitePath = getArg('sqlite-path');
if (cliSqlitePath) {
  process.env.DB_STORAGE = path.resolve(cliSqlitePath);
}

require(path.join(ROOT, 'backend/node_modules/dotenv')).config({
  path: path.join(ROOT, 'backend/.env'),
  quiet: true,
});

const runMigration = require(path.join(ROOT, 'backend/src/config/migrate'));
const {
  User,
  Subscription,
  Payment,
  WebhookEvent,
  sequelize,
} = require(path.join(ROOT, 'backend/src/models'));
const {
  VALID_GATEWAY_MODES,
  getTrustedGatewayMode,
  isSyntheticEmail,
  isSyntheticGoogleId,
  isSyntheticGatewayId,
} = require(path.join(ROOT, 'backend/src/utils/gatewayEnvironment'));
const {
  verifyOrderPaymentSignature,
  verifySubscriptionPaymentSignature,
} = require(path.join(ROOT, 'backend/src/utils/razorpay'));

function maskEmail(email) {
  if (!email || typeof email !== 'string') return '(none)';
  const parts = email.split('@');
  if (parts.length !== 2) return '***';
  const local = parts[0];
  const domain = parts[1];
  const visible = local.length <= 2 ? local[0] || '*' : local.slice(0, 2);
  return `${visible}***@${domain}`;
}

function createEmptyStats() {
  return {
    total: 0,
    byMode: { live: 0, test: 0, synthetic: 0, unknown: 0 },
  };
}

function summarizeRows(rows, getModeFn) {
  const stats = createEmptyStats();
  for (const row of rows) {
    stats.total += 1;
    const mode = getModeFn(row) || 'unknown';
    if (stats.byMode[mode] !== undefined) {
      stats.byMode[mode] += 1;
    } else {
      stats.byMode.unknown += 1;
    }
  }
  return stats;
}

/**
 * Computes conservative, deterministic classifications across all 4 tables without writing to the DB.
 */
function buildClassificationPlan({ users, subscriptions, payments, webhookEvents }) {
  const gwMode = getTrustedGatewayMode();
  const plan = {
    users: [],
    subscriptions: [],
    payments: [],
    webhookEvents: [],
    manualReviewUsers: [],
  };

  // Pass 1: Users
  const userTargetMap = new Map();
  for (const u of users) {
    const prevMode = u.gatewayMode || 'unknown';
    const prevIsTest = u.isTestRecord === undefined ? null : u.isTestRecord;
    let nextMode = prevMode;
    let nextIsTest = prevIsTest;
    let evidence = null;
    let confidence = null;

    if (prevMode === 'synthetic' || isSyntheticEmail(u.email) || isSyntheticGoogleId(u.googleId)) {
      nextMode = 'synthetic';
      nextIsTest = true;
      confidence = 'high';
      evidence = isSyntheticEmail(u.email)
        ? 'synthetic_email_domain'
        : isSyntheticGoogleId(u.googleId)
          ? 'synthetic_google_id'
          : 'existing_synthetic_stamp';
    } else if (prevMode === 'test' || prevMode === 'live') {
      // Preserve explicit existing classification
      nextMode = prevMode;
      nextIsTest = prevMode === 'test' ? true : false;
      confidence = 'preserved';
      evidence = `preserved_${prevMode}_stamp`;
    } else {
      // Explicitly leave non-synthetic & @cloudforms.io accounts unknown for manual review
      nextMode = 'unknown';
      nextIsTest = null;
      confidence = 'manual_review';
      evidence = /@cloudforms\.io$/i.test(String(u.email || ''))
        ? 'internal_cloudforms_domain_deferred'
        : 'non_synthetic_user_deferred';
      plan.manualReviewUsers.push({
        id: u.id,
        maskedEmail: maskEmail(u.email),
        domain: (u.email || '').split('@')[1] || null,
        authProvider: u.authProvider || 'local',
        evidence,
      });
    }

    userTargetMap.set(u.id, {
      gatewayMode: nextMode,
      isTestRecord: nextIsTest,
    });

    plan.users.push({
      id: u.id,
      maskedEmail: maskEmail(u.email),
      previous: { gatewayMode: prevMode, isTestRecord: prevIsTest },
      proposed: { gatewayMode: nextMode, isTestRecord: nextIsTest },
      changed: prevMode !== nextMode || prevIsTest !== nextIsTest,
      evidence: evidence || 'unchanged',
      confidence: confidence || 'high',
    });
  }

  // Pass 2: Payments
  const paymentTargetMap = new Map();
  const paymentsBySubId = new Map();
  for (const p of payments) {
    if (p.subscriptionId) {
      if (!paymentsBySubId.has(p.subscriptionId)) {
        paymentsBySubId.set(p.subscriptionId, []);
      }
      paymentsBySubId.get(p.subscriptionId).push(p);
    }

    const prevMode = p.gatewayMode || 'unknown';
    const prevIsTest = p.isTestRecord === undefined ? null : p.isTestRecord;
    const userTarget = userTargetMap.get(p.userId);

    let nextMode = prevMode;
    let nextIsTest = prevIsTest;
    let evidence = 'manual_review_deferred';
    let confidence = 'manual_review';

    const hasSynthPayId = Boolean(p.razorpayPaymentId && isSyntheticGatewayId(p.razorpayPaymentId, 'payment'));
    const hasSynthOrderId = Boolean(p.razorpayOrderId && isSyntheticGatewayId(p.razorpayOrderId, 'order'));
    const hasSynthSubId = Boolean(p.razorpaySubscriptionId && isSyntheticGatewayId(p.razorpaySubscriptionId, 'subscription'));

    if (prevMode === 'synthetic' || hasSynthPayId || hasSynthOrderId || hasSynthSubId || userTarget?.gatewayMode === 'synthetic') {
      nextMode = 'synthetic';
      nextIsTest = true;
      confidence = 'high';
      if (hasSynthPayId && p.razorpayOrderId && !hasSynthOrderId) {
        evidence = 'hybrid_real_order_with_synthetic_payment_id';
      } else if (hasSynthPayId) {
        evidence = 'synthetic_payment_id';
      } else if (hasSynthOrderId) {
        evidence = 'synthetic_order_id';
      } else if (hasSynthSubId) {
        evidence = 'synthetic_subscription_id';
      } else if (userTarget?.gatewayMode === 'synthetic') {
        evidence = 'linked_synthetic_user';
      } else {
        evidence = 'existing_synthetic_stamp';
      }
    } else if (prevMode === 'test' || prevMode === 'live') {
      nextMode = prevMode;
      nextIsTest = prevMode === 'test';
      confidence = 'preserved';
      evidence = `preserved_${prevMode}_stamp`;
    } else if (gwMode === 'test' && p.razorpayPaymentId && p.razorpaySignature) {
      let sigMatchesTestSecret = false;
      if (p.razorpayOrderId) {
        sigMatchesTestSecret = verifyOrderPaymentSignature({
          razorpayOrderId: p.razorpayOrderId,
          razorpayPaymentId: p.razorpayPaymentId,
          razorpaySignature: p.razorpaySignature,
        });
      } else if (p.razorpaySubscriptionId) {
        sigMatchesTestSecret = verifySubscriptionPaymentSignature({
          razorpayPaymentId: p.razorpayPaymentId,
          razorpaySubscriptionId: p.razorpaySubscriptionId,
          razorpaySignature: p.razorpaySignature,
        });
      }

      if (sigMatchesTestSecret) {
        nextMode = 'test';
        nextIsTest = true;
        confidence = 'high';
        evidence = 'authentic_razorpay_id_verified_with_test_secret';
      }
    }

    paymentTargetMap.set(p.id, { gatewayMode: nextMode, isTestRecord: nextIsTest });
    if (p.razorpayPaymentId) {
      paymentTargetMap.set(`rp:${p.razorpayPaymentId}`, { gatewayMode: nextMode, isTestRecord: nextIsTest });
    }

    plan.payments.push({
      id: p.id,
      userId: p.userId,
      subscriptionId: p.subscriptionId,
      razorpayPaymentId: p.razorpayPaymentId || null,
      razorpayOrderId: p.razorpayOrderId || null,
      previous: { gatewayMode: prevMode, isTestRecord: prevIsTest },
      proposed: { gatewayMode: nextMode, isTestRecord: nextIsTest },
      changed: prevMode !== nextMode || prevIsTest !== nextIsTest,
      evidence,
      confidence,
    });
  }

  // Pass 3: Subscriptions
  const subTargetMap = new Map();
  for (const s of subscriptions) {
    const prevMode = s.gatewayMode || 'unknown';
    const prevIsTest = s.isTestRecord === undefined ? null : s.isTestRecord;
    const userTarget = userTargetMap.get(s.userId);
    const linkedPayments = paymentsBySubId.get(s.id) || [];

    const hasSynthSubId = Boolean(s.razorpaySubscriptionId && isSyntheticGatewayId(s.razorpaySubscriptionId, 'subscription'));
    const hasSynthLinkedPay = linkedPayments.some((p) => paymentTargetMap.get(p.id)?.gatewayMode === 'synthetic');
    const hasTestLinkedPay = linkedPayments.some((p) => paymentTargetMap.get(p.id)?.gatewayMode === 'test');
    const meta = s.metadata && typeof s.metadata === 'object' ? s.metadata : {};
    const hasSynthMeta = meta.mock === true || meta.isTest === true || meta.source === 'mock_test';

    let nextMode = prevMode;
    let nextIsTest = prevIsTest;
    let evidence = 'manual_review_deferred';
    let confidence = 'manual_review';

    if (prevMode === 'synthetic' || hasSynthSubId || userTarget?.gatewayMode === 'synthetic' || hasSynthLinkedPay || hasSynthMeta) {
      nextMode = 'synthetic';
      nextIsTest = true;
      confidence = 'high';
      evidence = hasSynthSubId
        ? 'synthetic_subscription_id'
        : hasSynthLinkedPay
          ? 'linked_synthetic_payment'
          : userTarget?.gatewayMode === 'synthetic'
            ? 'linked_synthetic_user'
            : hasSynthMeta
              ? 'synthetic_metadata_marker'
              : 'existing_synthetic_stamp';
    } else if (prevMode === 'test' || hasTestLinkedPay) {
      nextMode = 'test';
      nextIsTest = true;
      confidence = prevMode === 'test' ? 'preserved' : 'high';
      evidence = prevMode === 'test' ? 'preserved_test_stamp' : 'linked_authentic_test_payment';
    } else if (prevMode === 'live') {
      nextMode = 'live';
      nextIsTest = false;
      confidence = 'preserved';
      evidence = 'preserved_live_stamp';
    }

    subTargetMap.set(s.id, { gatewayMode: nextMode, isTestRecord: nextIsTest });
    if (s.razorpaySubscriptionId) {
      subTargetMap.set(`rs:${s.razorpaySubscriptionId}`, { gatewayMode: nextMode, isTestRecord: nextIsTest });
    }

    plan.subscriptions.push({
      id: s.id,
      userId: s.userId,
      razorpaySubscriptionId: s.razorpaySubscriptionId || null,
      previous: { gatewayMode: prevMode, isTestRecord: prevIsTest },
      proposed: { gatewayMode: nextMode, isTestRecord: nextIsTest },
      changed: prevMode !== nextMode || prevIsTest !== nextIsTest,
      evidence,
      confidence,
    });
  }

  // Pass 4: WebhookEvents
  for (const w of webhookEvents) {
    const prevMode = w.gatewayMode || 'unknown';
    const prevIsTest = w.isTestRecord === undefined ? null : w.isTestRecord;
    const rawPayload = w.payload && typeof w.payload === 'object' ? w.payload : {};
    const inner = rawPayload.payload && typeof rawPayload.payload === 'object' ? rawPayload.payload : rawPayload;
    const pEntId = inner?.payment?.entity?.id || null;
    const sEntId = inner?.subscription?.entity?.id || null;
    const oEntId = inner?.order?.entity?.id || null;

    const hasSynthEventId = isSyntheticGatewayId(w.eventId, 'event');
    const hasSynthEntity =
      (pEntId && isSyntheticGatewayId(pEntId, 'payment')) ||
      (sEntId && isSyntheticGatewayId(sEntId, 'subscription')) ||
      (oEntId && isSyntheticGatewayId(oEntId, 'order'));

    const linkedPayTarget = pEntId ? paymentTargetMap.get(`rp:${pEntId}`) : null;
    const linkedSubTarget = sEntId ? subTargetMap.get(`rs:${sEntId}`) : null;

    let nextMode = prevMode;
    let nextIsTest = prevIsTest;
    let evidence = 'manual_review_deferred';
    let confidence = 'manual_review';

    if (
      prevMode === 'synthetic' ||
      hasSynthEventId ||
      hasSynthEntity ||
      linkedPayTarget?.gatewayMode === 'synthetic' ||
      linkedSubTarget?.gatewayMode === 'synthetic'
    ) {
      nextMode = 'synthetic';
      nextIsTest = true;
      confidence = 'high';
      evidence = hasSynthEventId
        ? 'synthetic_event_id'
        : hasSynthEntity
          ? 'synthetic_payload_entity_id'
          : 'linked_synthetic_billing_entity';
    } else if (prevMode === 'test' || linkedPayTarget?.gatewayMode === 'test' || linkedSubTarget?.gatewayMode === 'test') {
      nextMode = 'test';
      nextIsTest = true;
      confidence = prevMode === 'test' ? 'preserved' : 'high';
      evidence = prevMode === 'test' ? 'preserved_test_stamp' : 'linked_authentic_test_entity';
    } else if (prevMode === 'live') {
      nextMode = 'live';
      nextIsTest = false;
      confidence = 'preserved';
      evidence = 'preserved_live_stamp';
    }

    plan.webhookEvents.push({
      id: w.id,
      eventId: w.eventId,
      previous: { gatewayMode: prevMode, isTestRecord: prevIsTest },
      proposed: { gatewayMode: nextMode, isTestRecord: nextIsTest },
      changed: prevMode !== nextMode || prevIsTest !== nextIsTest,
      evidence,
      confidence,
    });
  }

  return plan;
}

function summarizePlan(plan) {
  const tables = ['users', 'subscriptions', 'payments', 'webhookEvents'];
  const summary = {};
  let totalChanged = 0;

  for (const key of tables) {
    const items = plan[key];
    const changedItems = items.filter((item) => item.changed);
    totalChanged += changedItems.length;
    summary[key] = {
      before: summarizeRows(items, (i) => i.previous.gatewayMode),
      after: summarizeRows(items, (i) => i.proposed.gatewayMode),
      updatesNeeded: changedItems.length,
    };
  }

  return {
    totalChanged,
    tables: summary,
    deferredManualReviewUsersCount: plan.manualReviewUsers.length,
  };
}

async function runClassificationTool(options = {}) {
  const mode = options.mode || 'dry-run'; // 'dry-run' | 'apply' | 'rollback'
  const confirm = Boolean(options.confirm);
  const reportPath = options.reportPath || null;
  const rollbackOutPath = options.rollbackOutPath || null;
  const rollbackInPath = options.rollbackInPath || null;
  const silent = Boolean(options.silent);

  const log = (...args) => {
    if (!silent) console.log(...args);
  };

  await sequelize.authenticate();

  if (mode !== 'dry-run') {
    await runMigration();
  }

  if (mode === 'rollback') {
    if (!confirm) {
      throw new Error('Safety check failed: --rollback requires --confirm flag.');
    }
    if (!rollbackInPath || !fs.existsSync(rollbackInPath)) {
      throw new Error(`Rollback snapshot file not found: ${rollbackInPath || '(none)'}`);
    }

    const raw = JSON.parse(fs.readFileSync(rollbackInPath, 'utf8'));
    if (!raw || !Array.isArray(raw.changes)) {
      throw new Error('Invalid rollback snapshot format.');
    }

    const modelByTable = {
      users: User,
      subscriptions: Subscription,
      payments: Payment,
      webhookEvents: WebhookEvent,
    };

    let restored = 0;
    await sequelize.transaction(async (tx) => {
      for (const entry of raw.changes) {
        const Model = modelByTable[entry.table];
        if (!Model || !entry.previous) continue;
        const prevMode = VALID_GATEWAY_MODES.includes(entry.previous.gatewayMode)
          ? entry.previous.gatewayMode
          : 'unknown';
        const prevIsTest = entry.previous.isTestRecord === undefined ? null : entry.previous.isTestRecord;

        const [affected] = await Model.update(
          { gatewayMode: prevMode, isTestRecord: prevIsTest },
          {
            where: { id: entry.id },
            transaction: tx,
            individualHooks: true,
            allowMetadataOverride: true,
          }
        );
        restored += affected;
      }
    });

    const result = {
      action: 'rollback',
      restoredCount: restored,
      rollbackFile: rollbackInPath,
    };
    log(JSON.stringify(result, null, 2));
    return result;
  }

  // Inspect schema cleanly so --dry-run executes zero writes even on pre-migration databases
  const qi = sequelize.getQueryInterface();
  const safeHasEnvCols = async (tableName) => {
    try {
      const desc = await qi.describeTable(tableName);
      return Boolean(desc.gatewayMode && desc.isTestRecord);
    } catch (_) {
      return false;
    }
  };

  const [hasUCols, hasSCols, hasPCols, hasWCols] = await Promise.all([
    safeHasEnvCols('users'),
    safeHasEnvCols('subscriptions'),
    safeHasEnvCols('payments'),
    safeHasEnvCols('webhook_events'),
  ]);

  // Load current state read-only
  const [users, subscriptions, payments, webhookEvents] = await Promise.all([
    User.findAll({
      attributes: hasUCols
        ? ['id', 'email', 'authProvider', 'googleId', 'isTestRecord', 'gatewayMode']
        : ['id', 'email', 'authProvider', 'googleId'],
      order: [['id', 'ASC']],
    }),
    Subscription.findAll({
      attributes: hasSCols
        ? ['id', 'userId', 'razorpaySubscriptionId', 'metadata', 'isTestRecord', 'gatewayMode']
        : ['id', 'userId', 'razorpaySubscriptionId', 'metadata'],
      order: [['id', 'ASC']],
    }),
    Payment.findAll({
      attributes: hasPCols
        ? [
            'id',
            'userId',
            'subscriptionId',
            'razorpayPaymentId',
            'razorpayOrderId',
            'razorpaySubscriptionId',
            'razorpaySignature',
            'isTestRecord',
            'gatewayMode',
          ]
        : [
            'id',
            'userId',
            'subscriptionId',
            'razorpayPaymentId',
            'razorpayOrderId',
            'razorpaySubscriptionId',
            'razorpaySignature',
          ],
      order: [['id', 'ASC']],
    }),
    WebhookEvent.findAll({
      attributes: hasWCols
        ? ['id', 'eventId', 'eventType', 'payload', 'isTestRecord', 'gatewayMode']
        : ['id', 'eventId', 'eventType', 'payload'],
      order: [['id', 'ASC']],
    }),
  ]);

  const plan = buildClassificationPlan({ users, subscriptions, payments, webhookEvents });
  const summary = summarizePlan(plan);

  const report = {
    generatedAt: new Date().toISOString(),
    action: mode,
    trustedGatewayMode: getTrustedGatewayMode(),
    summary,
    deferredManualReviewUsers: plan.manualReviewUsers,
    pendingChanges: {
      users: plan.users.filter((x) => x.changed),
      subscriptions: plan.subscriptions.filter((x) => x.changed),
      payments: plan.payments.filter((x) => x.changed),
      webhookEvents: plan.webhookEvents.filter((x) => x.changed),
    },
  };

  if (mode === 'dry-run') {
    if (reportPath) {
      fs.mkdirSync(path.dirname(path.resolve(reportPath)), { recursive: true });
      fs.writeFileSync(path.resolve(reportPath), JSON.stringify(report, null, 2));
    }
    log(JSON.stringify(report, null, 2));
    return report;
  }

  if (mode === 'apply') {
    if (!confirm) {
      throw new Error('Safety check failed: --apply requires --confirm flag.');
    }

    const rollbackChanges = [];
    const modelMap = [
      ['users', User],
      ['subscriptions', Subscription],
      ['payments', Payment],
      ['webhookEvents', WebhookEvent],
    ];

    for (const [key] of modelMap) {
      for (const item of plan[key]) {
        if (item.changed) {
          rollbackChanges.push({
            table: key,
            id: item.id,
            previous: item.previous,
            applied: item.proposed,
            evidence: item.evidence,
          });
        }
      }
    }

    let rollbackFile = null;
    if (rollbackChanges.length > 0) {
      const defaultRollback = path.join(
        ROOT,
        'backups',
        `classification-rollback-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
      );
      rollbackFile = path.resolve(rollbackOutPath || defaultRollback);
      fs.mkdirSync(path.dirname(rollbackFile), { recursive: true });
      fs.writeFileSync(
        rollbackFile,
        JSON.stringify(
          {
            createdAt: new Date().toISOString(),
            changesCount: rollbackChanges.length,
            changes: rollbackChanges,
          },
          null,
          2
        )
      );

      await sequelize.transaction(async (tx) => {
        for (const [key, Model] of modelMap) {
          for (const item of plan[key]) {
            if (!item.changed) continue;
            await Model.update(
              {
                gatewayMode: item.proposed.gatewayMode,
                isTestRecord: item.proposed.isTestRecord,
              },
              {
                where: { id: item.id },
                transaction: tx,
                individualHooks: true,
                allowMetadataOverride: true,
              }
            );
          }
        }
      });
    }

    const appliedResult = {
      ...report,
      appliedUpdates: rollbackChanges.length,
      rollbackFile,
    };

    if (reportPath) {
      fs.mkdirSync(path.dirname(path.resolve(reportPath)), { recursive: true });
      fs.writeFileSync(path.resolve(reportPath), JSON.stringify(appliedResult, null, 2));
    }

    log(JSON.stringify(appliedResult, null, 2));
    return appliedResult;
  }

  throw new Error(`Unsupported mode: ${mode}`);
}

if (require.main === module) {
  const isApply = process.argv.includes('--apply');
  const rollbackInPath = getArg('rollback');
  const confirm = process.argv.includes('--confirm');
  const reportPath = getArg('report');
  const rollbackOutPath = getArg('rollback-out');

  const mode = rollbackInPath ? 'rollback' : isApply ? 'apply' : 'dry-run';

  runClassificationTool({
    mode,
    confirm,
    reportPath,
    rollbackOutPath,
    rollbackInPath,
  })
    .then(async () => {
      await sequelize.close();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[Classify] Error:', err.message);
      try {
        await sequelize.close();
      } catch (_) {}
      process.exit(1);
    });
}

module.exports = {
  maskEmail,
  buildClassificationPlan,
  summarizePlan,
  runClassificationTool,
};
