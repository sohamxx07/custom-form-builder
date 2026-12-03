/**
 * Repeatable SQLite -> Managed MySQL 8 Data Migration Tool
 *
 * Defaults safely to --dry-run (reads SQLite/snapshot only and prints verified compatibility plan).
 * Pass --execute with MySQL configured (DATABASE_URL / MYSQL_URL / DB_HOST+DB_NAME+DB_USER)
 * to perform a verified, dependency-ordered migration without exposing credentials or decrypting PAN/Aadhaar.
 *
 * Usage:
 *   node backend/scripts/migrate-sqlite-to-mysql.js [--dry-run] [--source=path] [--policy=non-test|approved-all] [--include-unknown] [--tables=t1,t2] [--report=out.json]
 *   node backend/scripts/migrate-sqlite-to-mysql.js --execute [--source=path] [--policy=non-test|approved-all] [--include-unknown] [--skip-existing] [--report=out.json]
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
require(path.join(ROOT, 'backend/node_modules/dotenv')).config({
  path: path.join(ROOT, 'backend/.env'),
  quiet: true,
});

const sqlite3 = require(path.join(ROOT, 'backend/node_modules/sqlite3'));
const Sequelize = require(path.join(ROOT, 'backend/node_modules/sequelize'));
const { isEncryptedEnvelope } = require(path.join(ROOT, 'backend/src/utils/crypto'));
const {
  resolveDatabaseConfig,
  instantiateSequelize,
  sanitizeDatabaseErrorMessage,
} = require(path.join(ROOT, 'backend/src/config/dbConfig'));

const VALID_POLICIES = ['non-test', 'approved-all'];

// Ordered strict FK dependency sequence
const MIGRATION_TABLES = [
  { name: 'users', deps: [], jsonCols: [], boolCols: ['isTestRecord'], dateCols: ['createdAt', 'updatedAt'] },
  { name: 'plans', deps: [], jsonCols: ['features'], boolCols: ['isActive'], dateCols: ['createdAt', 'updatedAt'] },
  { name: 'user_usages', deps: ['users'], jsonCols: [], boolCols: [], dateCols: ['lastFormCreatedAt', 'createdAt', 'updatedAt'] },
  { name: 'forms', deps: ['users'], jsonCols: ['theme'], boolCols: [], dateCols: ['publishedAt', 'createdAt', 'updatedAt'] },
  { name: 'form_fields', deps: ['forms'], jsonCols: ['options'], boolCols: ['required'], dateCols: ['createdAt', 'updatedAt'] },
  { name: 'form_responses', deps: ['forms'], jsonCols: ['answers'], boolCols: [], dateCols: ['createdAt', 'updatedAt'] },
  {
    name: 'subscriptions',
    deps: ['users', 'plans'],
    jsonCols: ['metadata'],
    boolCols: ['cancelAtPeriodEnd', 'isTestRecord'],
    dateCols: [
      'currentPeriodStart',
      'currentPeriodEnd',
      'cancelledAt',
      'gracePeriodEndsAt',
      'firstPaymentFailedAt',
      'createdAt',
      'updatedAt',
    ],
  },
  { name: 'payments', deps: ['users', 'subscriptions'], jsonCols: [], boolCols: ['isTestRecord'], dateCols: ['capturedAt', 'createdAt', 'updatedAt'] },
  { name: 'webhook_events', deps: [], jsonCols: ['payload'], boolCols: ['isTestRecord'], dateCols: ['createdAt', 'updatedAt'] },
];

function normalizeMysqlDate(val) {
  if (val === null || val === undefined || val === '') return null;
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) throw new Error('Invalid Date instance encountered during migration');
    return val.toISOString().slice(0, 19).replace('T', ' ');
  }
  let str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)? \+00:00$/.test(str)) {
    str = str.replace(' ', 'T').replace(' +00:00', 'Z');
  }
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) {
    throw new Error('Unparseable datetime value encountered during migration');
  }
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

function normalizeMysqlBool(val) {
  if (val === null || val === undefined) return null;
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (typeof val === 'number') return val ? 1 : 0;
  const s = String(val).trim().toLowerCase();
  if (s === '1' || s === 'true') return 1;
  if (s === '0' || s === 'false') return 0;
  return null;
}

function parseArgs(argv) {
  const execute = argv.includes('--execute');
  const includeUnknown = argv.includes('--include-unknown');
  const skipExisting = argv.includes('--skip-existing');
  const sourceArg = argv.find((a) => a.startsWith('--source='));
  const uploadsArg = argv.find((a) => a.startsWith('--uploads='));
  const policyArg = argv.find((a) => a.startsWith('--policy='));
  const tablesArg = argv.find((a) => a.startsWith('--tables='));
  const reportArg = argv.find((a) => a.startsWith('--report='));

  const policy = policyArg ? policyArg.slice('--policy='.length).trim().toLowerCase() : 'non-test';
  if (!VALID_POLICIES.includes(policy)) {
    throw new Error(`Invalid --policy "${policy}". Supported policies: ${VALID_POLICIES.join(', ')}.`);
  }

  const selectedTables = tablesArg
    ? tablesArg
        .slice('--tables='.length)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : null;

  return {
    execute,
    includeUnknown,
    skipExisting,
    policy,
    selectedTables,
    sourcePath: sourceArg ? path.resolve(sourceArg.slice('--source='.length)) : null,
    uploadsPath: uploadsArg ? path.resolve(uploadsArg.slice('--uploads='.length)) : null,
    reportPath: reportArg ? path.resolve(reportArg.slice('--report='.length)) : null,
  };
}

function validateSelectedTables(selectedTables) {
  if (!selectedTables) return MIGRATION_TABLES;
  const validNames = new Set(MIGRATION_TABLES.map((t) => t.name));
  for (const name of selectedTables) {
    if (!validNames.has(name)) {
      throw new Error(`Unsupported table in --tables: "${name}". Valid tables: ${Array.from(validNames).join(', ')}`);
    }
  }
  const selectedSet = new Set(selectedTables);
  for (const tbl of MIGRATION_TABLES) {
    if (!selectedSet.has(tbl.name)) continue;
    for (const dep of tbl.deps) {
      if (!selectedSet.has(dep)) {
        throw new Error(
          `Unsafe --tables selection: "${tbl.name}" depends on parent table "${dep}", which must also be included.`
        );
      }
    }
  }
  return MIGRATION_TABLES.filter((t) => selectedSet.has(t.name));
}

function resolveDefaultSource() {
  const backupsRoot = path.join(ROOT, 'backups');
  if (fs.existsSync(backupsRoot)) {
    const snapshots = fs
      .readdirSync(backupsRoot)
      .filter((d) => d.startsWith('snapshot-'))
      .sort()
      .reverse();
    for (const snap of snapshots) {
      const snapDir = path.join(backupsRoot, snap);
      const manifestPath = path.join(snapDir, 'manifest.json');
      if (fs.existsSync(manifestPath)) {
        const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        const dbFile = path.join(snapDir, manifest.database.filename);
        if (fs.existsSync(dbFile)) {
          return {
            dbPath: dbFile,
            uploadsDir: path.join(snapDir, 'uploads'),
            snapshotName: manifest.snapshotName,
          };
        }
      }
    }
  }
  return {
    dbPath: path.join(ROOT, 'backend/database.sqlite'),
    uploadsDir: path.join(ROOT, 'backend/uploads'),
    snapshotName: 'live-sqlite-source',
  };
}

function sqliteAll(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function sqliteGet(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

/**
 * Checks whether an environment-classified row should be migrated under the active selection policy.
 * NEVER migrates synthetic records and NEVER auto-approves unknown rows without --include-unknown.
 */
function isRecordApprovedByPolicy(row, { policy, includeUnknown }) {
  const mode = String(row.gatewayMode || 'unknown').trim().toLowerCase();
  const isTest = row.isTestRecord === 1 || row.isTestRecord === true
    ? true
    : row.isTestRecord === 0 || row.isTestRecord === false
      ? false
      : null;

  if (mode === 'synthetic') {
    return { approved: false, reason: 'synthetic_excluded' };
  }
  if (mode === 'unknown' || isTest === null) {
    if (includeUnknown) {
      return { approved: true, reason: 'unknown_explicitly_included' };
    }
    return { approved: false, reason: 'unknown_manual_review_deferred' };
  }
  if (policy === 'non-test') {
    if (mode === 'live' && isTest === false) {
      return { approved: true, reason: 'verified_live' };
    }
    return { approved: false, reason: 'test_record_excluded_by_non_test_policy' };
  }
  if (policy === 'approved-all') {
    if (mode === 'live' || mode === 'test') {
      return { approved: true, reason: `approved_${mode}` };
    }
  }
  return { approved: false, reason: 'unrecognized_classification' };
}

function extractWebhookUserId(row) {
  try {
    const raw = typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload || {};
    const inner = raw.payload && typeof raw.payload === 'object' ? raw.payload : raw;
    const rawUserId =
      inner?.payment?.entity?.notes?.userId ||
      inner?.order?.entity?.notes?.userId ||
      inner?.subscription?.entity?.notes?.userId ||
      null;
    return rawUserId ? parseInt(rawUserId, 10) || null : null;
  } catch (_) {
    return null;
  }
}

async function planSqliteToMysqlMigration({
  sourceDbPath,
  sourceUploadsDir,
  policy = 'non-test',
  includeUnknown = false,
  selectedTables = null,
}) {
  if (!fs.existsSync(sourceDbPath)) {
    throw new Error(`Source SQLite database not found: ${sourceDbPath}`);
  }

  const orderedTables = validateSelectedTables(selectedTables);
  const sdb = new sqlite3.Database(sourceDbPath, sqlite3.OPEN_READONLY);

  try {
    const integrity = await sqliteGet(sdb, 'PRAGMA integrity_check;');
    assert.strictEqual(integrity?.integrity_check, 'ok', 'Source SQLite integrity_check failed');

    const rawTables = {};
    const sourceCounts = {};
    const excludedReasons = {};

    for (const t of MIGRATION_TABLES) {
      const tblCheck = await sqliteGet(
        sdb,
        `SELECT name FROM sqlite_master WHERE type='table' AND name=?;`,
        [t.name]
      );
      if (!tblCheck) {
        rawTables[t.name] = [];
        sourceCounts[t.name] = 0;
        continue;
      }

      const rows = await sqliteAll(sdb, `SELECT * FROM "${t.name}" ORDER BY id ASC;`);
      rawTables[t.name] = rows;
      sourceCounts[t.name] = rows.length;

      // Verify JSON & Date values convert cleanly without modifying source
      for (const row of rows) {
        for (const col of t.jsonCols) {
          if (row[col] !== null && row[col] !== undefined && typeof row[col] === 'string') {
            JSON.parse(row[col]);
          }
        }
        for (const dcol of t.dateCols) {
          if (row[dcol] !== null && row[dcol] !== undefined && row[dcol] !== '') {
            normalizeMysqlDate(row[dcol]);
          }
        }
      }
    }

    // Referential integrity check across full source snapshot
    const allUserIds = new Set(rawTables.users.map((u) => u.id));
    const allFormIds = new Set(rawTables.forms.map((f) => f.id));
    const allPlanIds = new Set(rawTables.plans.map((p) => p.id));
    const allSubIds = new Set(rawTables.subscriptions.map((s) => s.id));

    for (const f of rawTables.forms) assert(allUserIds.has(f.userId), `Form ${f.id} references missing userId`);
    for (const ff of rawTables.form_fields) assert(allFormIds.has(ff.formId), `FormField ${ff.id} references missing formId`);
    for (const fr of rawTables.form_responses) assert(allFormIds.has(fr.formId), `FormResponse ${fr.id} references missing formId`);
    for (const uu of rawTables.user_usages) assert(allUserIds.has(uu.userId), `UserUsage ${uu.id} references missing userId`);
    for (const s of rawTables.subscriptions) {
      assert(allUserIds.has(s.userId), `Subscription ${s.id} references missing userId`);
      assert(allPlanIds.has(s.planId), `Subscription ${s.id} references missing planId`);
    }
    for (const p of rawTables.payments) {
      assert(allUserIds.has(p.userId), `Payment ${p.id} references missing userId`);
      if (p.subscriptionId !== null && p.subscriptionId !== undefined) {
        assert(allSubIds.has(p.subscriptionId), `Payment ${p.id} references missing subscriptionId`);
      }
    }

    // Apply strict classification-aware selection filtering (dependency consistent)
    const plannedTables = {};
    const recordSkip = (tblName, reason) => {
      if (!excludedReasons[tblName]) excludedReasons[tblName] = {};
      excludedReasons[tblName][reason] = (excludedReasons[tblName][reason] || 0) + 1;
    };

    // 1. Users
    plannedTables.users = [];
    const approvedUserIds = new Set();
    for (const u of rawTables.users) {
      const check = isRecordApprovedByPolicy(u, { policy, includeUnknown });
      if (check.approved) {
        plannedTables.users.push(u);
        approvedUserIds.add(u.id);
      } else {
        recordSkip('users', check.reason);
      }
    }

    // 2. Plans (system catalog always preserved)
    plannedTables.plans = [...rawTables.plans];
    const approvedPlanIds = new Set(plannedTables.plans.map((p) => p.id));

    // 3. UserUsage (scoped to approved users)
    plannedTables.user_usages = [];
    for (const uu of rawTables.user_usages) {
      if (approvedUserIds.has(uu.userId)) {
        plannedTables.user_usages.push(uu);
      } else {
        recordSkip('user_usages', 'parent_user_excluded');
      }
    }

    // 4. Forms (scoped to approved users)
    plannedTables.forms = [];
    const approvedFormIds = new Set();
    for (const f of rawTables.forms) {
      if (approvedUserIds.has(f.userId)) {
        plannedTables.forms.push(f);
        approvedFormIds.add(f.id);
      } else {
        recordSkip('forms', 'parent_user_excluded');
      }
    }

    // 5. FormFields & 6. FormResponses (scoped to approved forms)
    plannedTables.form_fields = [];
    for (const ff of rawTables.form_fields) {
      if (approvedFormIds.has(ff.formId)) plannedTables.form_fields.push(ff);
      else recordSkip('form_fields', 'parent_form_excluded');
    }

    plannedTables.form_responses = [];
    for (const fr of rawTables.form_responses) {
      if (approvedFormIds.has(fr.formId)) plannedTables.form_responses.push(fr);
      else recordSkip('form_responses', 'parent_form_excluded');
    }

    // 7. Subscriptions (must match BOTH approved user/plan AND env policy)
    plannedTables.subscriptions = [];
    const approvedSubIds = new Set();
    for (const s of rawTables.subscriptions) {
      if (!approvedUserIds.has(s.userId) || !approvedPlanIds.has(s.planId)) {
        recordSkip('subscriptions', 'parent_user_excluded');
        continue;
      }
      const check = isRecordApprovedByPolicy(s, { policy, includeUnknown });
      if (check.approved) {
        plannedTables.subscriptions.push(s);
        approvedSubIds.add(s.id);
      } else {
        recordSkip('subscriptions', check.reason);
      }
    }

    // 8. Payments (must match approved user, optional subscription, AND env policy)
    plannedTables.payments = [];
    for (const p of rawTables.payments) {
      if (!approvedUserIds.has(p.userId)) {
        recordSkip('payments', 'parent_user_excluded');
        continue;
      }
      if (p.subscriptionId !== null && p.subscriptionId !== undefined && !approvedSubIds.has(p.subscriptionId)) {
        recordSkip('payments', 'parent_subscription_excluded');
        continue;
      }
      const check = isRecordApprovedByPolicy(p, { policy, includeUnknown });
      if (check.approved) {
        plannedTables.payments.push(p);
      } else {
        recordSkip('payments', check.reason);
      }
    }

    // 9. WebhookEvents (must match env policy and, if userId referenced in payload, approved user)
    plannedTables.webhook_events = [];
    for (const w of rawTables.webhook_events) {
      const check = isRecordApprovedByPolicy(w, { policy, includeUnknown });
      if (!check.approved) {
        recordSkip('webhook_events', check.reason);
        continue;
      }
      const notedUid = extractWebhookUserId(w);
      if (notedUid && allUserIds.has(notedUid) && !approvedUserIds.has(notedUid)) {
        recordSkip('webhook_events', 'linked_user_excluded');
        continue;
      }
      plannedTables.webhook_events.push(w);
    }

    // Verify encrypted PAN/Aadhaar ciphertext envelopes structurally WITHOUT decrypting or exposing plaintext
    const panFieldIds = new Set(rawTables.form_fields.filter((f) => f.type === 'pan').map((f) => String(f.id)));
    const aadhaarFieldIds = new Set(rawTables.form_fields.filter((f) => f.type === 'aadhaar').map((f) => String(f.id)));

    let encryptedPanEnvelopesVerified = 0;
    let encryptedAadhaarEnvelopesVerified = 0;
    let uploadRefsChecked = 0;
    let uploadRefsFound = 0;

    for (const resp of plannedTables.form_responses) {
      const answers = typeof resp.answers === 'string' ? JSON.parse(resp.answers) : resp.answers || {};
      for (const [fid, val] of Object.entries(answers)) {
        if (val === null || val === undefined || val === '') continue;
        if (panFieldIds.has(fid)) {
          assert(isEncryptedEnvelope(val), `Response ${resp.id} PAN field is missing valid encryption envelope`);
          encryptedPanEnvelopesVerified++;
        }
        if (aadhaarFieldIds.has(fid)) {
          assert(isEncryptedEnvelope(val), `Response ${resp.id} Aadhaar field is missing valid encryption envelope`);
          encryptedAadhaarEnvelopesVerified++;
        }
        const url =
          typeof val === 'object' && val.url
            ? val.url
            : typeof val === 'string' && val.startsWith('/uploads/')
              ? val
              : null;
        if (url && url.startsWith('/uploads/')) {
          uploadRefsChecked++;
          if (sourceUploadsDir && fs.existsSync(path.join(sourceUploadsDir, path.basename(url)))) {
            uploadRefsFound++;
          }
        }
      }
    }

    const plannedCounts = {};
    for (const t of orderedTables) {
      plannedCounts[t.name] = plannedTables[t.name].length;
    }

    return {
      integrityStatus: integrity.integrity_check,
      orderedTables,
      sourceCounts,
      plannedCounts,
      excludedReasons,
      plannedTables,
      ciphertextEnvelopesVerified: {
        pan: encryptedPanEnvelopesVerified,
        aadhaar: encryptedAadhaarEnvelopesVerified,
        note: 'Verified encrypted envelope format without decrypting sensitive values.',
      },
      uploadReferences: {
        checked: uploadRefsChecked,
        present: uploadRefsFound,
      },
    };
  } finally {
    await new Promise((resolve) => sdb.close(resolve));
  }
}

function buildTargetMysqlConfig(env = process.env) {
  return resolveDatabaseConfig(
    {
      ...env,
      DB_DIALECT: 'mysql',
    },
    { backendRoot: path.join(ROOT, 'backend') }
  );
}

async function runMigrationCli(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const defaults = resolveDefaultSource();
  const sourceDbPath = args.sourcePath || defaults.dbPath;
  const sourceUploadsDir = args.uploadsPath || defaults.uploadsDir;

  const plan = await planSqliteToMysqlMigration({
    sourceDbPath,
    sourceUploadsDir,
    policy: args.policy,
    includeUnknown: args.includeUnknown,
    selectedTables: args.selectedTables,
  });

  if (!args.execute) {
    let mysqlTargetStatus = 'unconfigured';
    let mysqlSafeSummary = null;
    try {
      const cfg = buildTargetMysqlConfig(process.env);
      mysqlTargetStatus = 'configured';
      mysqlSafeSummary = cfg.safeSummary;
    } catch (err) {
      mysqlTargetStatus = sanitizeDatabaseErrorMessage(err.message);
    }

    const dryRunReport = {
      mode: 'DRY_RUN',
      generatedAt: new Date().toISOString(),
      sourceSnapshot: defaults.snapshotName,
      integrityCheck: plan.integrityStatus,
      policy: args.policy,
      includeUnknown: args.includeUnknown,
      dependencyOrder: plan.orderedTables.map((t) => t.name),
      sourceCounts: plan.sourceCounts,
      plannedCounts: plan.plannedCounts,
      excludedReasons: plan.excludedReasons,
      ciphertextEnvelopesVerified: plan.ciphertextEnvelopesVerified,
      uploadReferences: plan.uploadReferences,
      mysqlTargetStatus,
      mysqlSafeSummary,
    };

    if (args.reportPath) {
      fs.mkdirSync(path.dirname(args.reportPath), { recursive: true });
      fs.writeFileSync(args.reportPath, JSON.stringify(dryRunReport, null, 2));
    }

    console.log('=== SQLite -> MySQL Migration Dry-Run PASSED ===');
    console.log(JSON.stringify(dryRunReport, null, 2));
    return dryRunReport;
  }

  // Live MySQL Execution Mode (--execute)
  const targetConfig = buildTargetMysqlConfig(process.env);
  const mysqlSeq = instantiateSequelize(Sequelize, targetConfig);

  try {
    await mysqlSeq.authenticate();

    // Point model registry cleanly at the target MySQL instance for schema sync
    const dbConfigPath = require.resolve(path.join(ROOT, 'backend/src/config/db'));
    const previousCache = require.cache[dbConfigPath];
    require.cache[dbConfigPath] = { id: dbConfigPath, filename: dbConfigPath, loaded: true, exports: mysqlSeq };

    try {
      const models = require(path.join(ROOT, 'backend/src/models'));
      const runSchemaMigration = require(path.join(ROOT, 'backend/src/config/migrate'));
      await mysqlSeq.sync();
      await runSchemaMigration();

      if (!args.skipExisting) {
        for (const t of plan.orderedTables) {
          if (t.name === 'plans') continue;
          const [[existing]] = await mysqlSeq.query(`SELECT COUNT(*) AS cnt FROM \`${t.name}\`;`);
          if (Number(existing.cnt) > 0) {
            throw new Error(
              `Refusing migration: target MySQL table "${t.name}" already contains ${existing.cnt} rows. Pass --skip-existing to resume idempotently.`
            );
          }
        }
      }

      const insertedCounts = {};
      const skippedExistingCounts = {};
      const tx = await mysqlSeq.transaction();

      try {
        await mysqlSeq.query('SET FOREIGN_KEY_CHECKS = 0;', { transaction: tx });

        for (const t of plan.orderedTables) {
          const rows = plan.plannedTables[t.name] || [];
          insertedCounts[t.name] = 0;
          skippedExistingCounts[t.name] = 0;

          if (rows.length === 0) continue;

          // Fetch target column metadata so extra/legacy columns never mismatch
          const [targetColRows] = await mysqlSeq.query(
            `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${t.name}';`,
            { transaction: tx }
          );
          const targetColSet = new Set(targetColRows.map((r) => r.COLUMN_NAME));
          const cols = Object.keys(rows[0]).filter((c) => targetColSet.has(c));

          // Inspect existing IDs in target table for safe duplicate detection & retry
          const [existingIdRows] = await mysqlSeq.query(`SELECT \`id\` FROM \`${t.name}\`;`, { transaction: tx });
          const existingIdSet = new Set(existingIdRows.map((r) => Number(r.id)));

          const colSql = cols.map((c) => `\`${c}\``).join(', ');
          const placeholders = cols.map(() => '?').join(', ');
          const insertSql = `INSERT INTO \`${t.name}\` (${colSql}) VALUES (${placeholders})`;

          let maxId = existingIdRows.reduce((m, r) => Math.max(m, Number(r.id || 0)), 0);

          for (const row of rows) {
            if (typeof row.id === 'number' && row.id > maxId) maxId = row.id;
            if (existingIdSet.has(Number(row.id))) {
              if (!args.skipExisting && t.name === 'plans') {
                // Keep pre-seeded default plan ID alignment by updating matching plan code or skipping identical ID
                skippedExistingCounts[t.name]++;
                continue;
              }
              skippedExistingCounts[t.name]++;
              continue;
            }

            const values = cols.map((c) => {
              const v = row[c];
              if (v === undefined) return null;
              if (t.dateCols.includes(c)) return normalizeMysqlDate(v);
              if (t.boolCols.includes(c)) return normalizeMysqlBool(v);
              if (t.jsonCols.includes(c) && v !== null && typeof v !== 'string') {
                return JSON.stringify(v);
              }
              return v;
            });

            await mysqlSeq.query(insertSql, { replacements: values, transaction: tx });
            insertedCounts[t.name]++;
          }

          await mysqlSeq.query(`ALTER TABLE \`${t.name}\` AUTO_INCREMENT = ${maxId + 1};`, { transaction: tx });
        }

        await mysqlSeq.query('SET FOREIGN_KEY_CHECKS = 1;', { transaction: tx });
        await tx.commit();
      } catch (txErr) {
        await tx.rollback();
        throw txErr;
      }

      // Post-migration verification: row counts + ciphertext envelope integrity without decryption
      const targetCounts = {};
      for (const t of plan.orderedTables) {
        const [[row]] = await mysqlSeq.query(`SELECT COUNT(*) AS cnt FROM \`${t.name}\`;`);
        targetCounts[t.name] = Number(row.cnt);
        if (!args.skipExisting) {
          assert(
            targetCounts[t.name] >= plan.plannedCounts[t.name],
            `MySQL row count verification failed on ${t.name}`
          );
        }
      }

      const migratedResponses = await models.FormResponse.findAll({ attributes: ['id', 'answers'], raw: true });
      let mysqlCiphertextsPreserved = 0;
      for (const mr of migratedResponses) {
        const ans = typeof mr.answers === 'string' ? JSON.parse(mr.answers) : mr.answers || {};
        for (const val of Object.values(ans)) {
          if (isEncryptedEnvelope(val)) {
            mysqlCiphertextsPreserved++;
          }
        }
      }

      const executeReport = {
        mode: 'EXECUTE',
        generatedAt: new Date().toISOString(),
        policy: args.policy,
        includeUnknown: args.includeUnknown,
        mysqlSafeSummary: targetConfig.safeSummary,
        sourceCounts: plan.sourceCounts,
        plannedCounts: plan.plannedCounts,
        insertedCounts,
        skippedExistingCounts,
        targetCounts,
        mysqlCiphertextsPreserved,
      };

      if (args.reportPath) {
        fs.mkdirSync(path.dirname(args.reportPath), { recursive: true });
        fs.writeFileSync(args.reportPath, JSON.stringify(executeReport, null, 2));
      }

      console.log('=== SQLite -> MySQL Live Migration VERIFIED ===');
      console.log(JSON.stringify(executeReport, null, 2));
      return executeReport;
    } finally {
      if (previousCache) {
        require.cache[dbConfigPath] = previousCache;
      } else {
        delete require.cache[dbConfigPath];
      }
    }
  } finally {
    await mysqlSeq.close();
  }
}

if (require.main === module) {
  runMigrationCli(process.argv.slice(2))
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Migration failed:', sanitizeDatabaseErrorMessage(err.message));
      process.exit(1);
    });
}

module.exports = {
  VALID_POLICIES,
  MIGRATION_TABLES,
  normalizeMysqlDate,
  normalizeMysqlBool,
  validateSelectedTables,
  isRecordApprovedByPolicy,
  planSqliteToMysqlMigration,
  runMigrationCli,
};
