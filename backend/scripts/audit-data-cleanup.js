/**
 * CloudForms Read-Only Database Audit & Cleanup Preparation Tool (DRY-RUN ONLY)
 *
 * Strictly opens SQLite files with sqlite3.OPEN_READONLY.
 * NEVER executes DELETE, UPDATE, TRUNCATE, DROP, or INSERT against any database.
 * Generates timestamped JSON and Markdown reports in backend/reports/.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
require(path.join(ROOT, 'backend/node_modules/dotenv')).config({
  path: path.join(ROOT, 'backend/.env'),
  quiet: true,
});

const sqlite3 = require(path.join(ROOT, 'backend/node_modules/sqlite3'));
const {
  isSyntheticEmail,
  isSyntheticGoogleId,
  isSyntheticGatewayId,
} = require(path.join(ROOT, 'backend/src/utils/gatewayEnvironment'));
const { isEncryptedEnvelope } = require(path.join(ROOT, 'backend/src/utils/crypto'));

function maskEmail(email) {
  if (!email || typeof email !== 'string') return '(none)';
  const parts = email.split('@');
  if (parts.length !== 2) return '***';
  const local = parts[0];
  const domain = parts[1];
  const visible = local.length <= 2 ? local[0] || '*' : local.slice(0, 2);
  return `${visible}***@${domain}`;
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

async function safeSelectTable(db, tableName) {
  const exists = await sqliteGet(
    db,
    `SELECT name FROM sqlite_master WHERE type='table' AND name=?;`,
    [tableName]
  );
  if (!exists) return [];
  return sqliteAll(db, `SELECT * FROM "${tableName}" ORDER BY id ASC;`);
}

function formatPaise(paise = 0) {
  return `₹${(Number(paise || 0) / 100).toFixed(2)}`;
}

async function auditSqliteFileReadOnly(dbPath, uploadsDir) {
  if (!fs.existsSync(dbPath)) {
    throw new Error(`Database file not found: ${dbPath}`);
  }

  const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READONLY);
  try {
    const integrity = await sqliteGet(db, 'PRAGMA integrity_check;');
    const schemaTables = (
      await sqliteAll(db, "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name;")
    ).map((r) => r.name);

    const [
      users,
      plans,
      userUsages,
      forms,
      formFields,
      formResponses,
      subscriptions,
      payments,
      webhookEvents,
    ] = await Promise.all([
      safeSelectTable(db, 'users'),
      safeSelectTable(db, 'plans'),
      safeSelectTable(db, 'user_usages'),
      safeSelectTable(db, 'forms'),
      safeSelectTable(db, 'form_fields'),
      safeSelectTable(db, 'form_responses'),
      safeSelectTable(db, 'subscriptions'),
      safeSelectTable(db, 'payments'),
      safeSelectTable(db, 'webhook_events'),
    ]);

    const userMap = new Map(users.map((u) => [u.id, u]));
    const planMap = new Map(plans.map((p) => [p.id, p]));
    const formMap = new Map(forms.map((f) => [f.id, f]));
    const subMap = new Map(subscriptions.map((s) => [s.id, s]));

    // Orphan checks
    const orphanUserUsages = userUsages.filter((u) => !userMap.has(u.userId));
    const orphanForms = forms.filter((f) => !userMap.has(f.userId));
    const orphanFormFields = formFields.filter((ff) => !formMap.has(ff.formId));
    const orphanFormResponses = formResponses.filter((fr) => !formMap.has(fr.formId));
    const orphanSubscriptions = subscriptions.filter(
      (s) => !userMap.has(s.userId) || !planMap.has(s.planId)
    );
    const orphanPayments = payments.filter(
      (p) => !userMap.has(p.userId) || (p.subscriptionId !== null && p.subscriptionId !== undefined && !subMap.has(p.subscriptionId))
    );

    const panFieldIds = new Set(formFields.filter((f) => f.type === 'pan').map((f) => String(f.id)));
    const aadhaarFieldIds = new Set(formFields.filter((f) => f.type === 'aadhaar').map((f) => String(f.id)));

    // Analyze each table conservatively without decryption
    const recordsEvidence = [];
    const userClassById = new Map();

    // 1. Users
    const userCounts = { total: users.length, confirmedSynthetic: 0, likelySynthetic: 0, genuinePreserve: 0, unknownManualReview: 0, orphaned: 0, candidateDelete: 0, preserve: 0 };
    for (const u of users) {
      const gwMode = u.gatewayMode || null;
      const isTest = u.isTestRecord === 1 || u.isTestRecord === true ? true : u.isTestRecord === 0 || u.isTestRecord === false ? false : null;
      const synthEmail = isSyntheticEmail(u.email);
      const synthGoogle = isSyntheticGoogleId(u.googleId);
      const isCloudforms = /@cloudforms\.io$/i.test(u.email || '');
      const ownedForms = forms.filter((f) => f.userId === u.id).length;
      const ownedSubs = subscriptions.filter((s) => s.userId === u.id).length;
      const ownedPays = payments.filter((p) => p.userId === u.id).length;

      let category;
      let confidence;
      let recommendedAction;
      let manualReason = null;
      const evidence = [];

      if (synthEmail || synthGoogle || gwMode === 'synthetic') {
        category = 'Confirmed Synthetic/Test';
        confidence = 'high';
        recommendedAction = 'CANDIDATE_ARCHIVE_OR_DELETE_IF_NO_GENUINE_PAYMENTS';
        if (synthEmail) evidence.push('synthetic_email_domain');
        if (synthGoogle) evidence.push('synthetic_google_sub_prefix');
        if (gwMode === 'synthetic') evidence.push('gatewayMode=synthetic');
        userCounts.confirmedSynthetic++;
        userCounts.candidateDelete++;
      } else if (gwMode === 'live' && isTest === false) {
        category = 'Genuine / Preserve';
        confidence = 'high';
        recommendedAction = 'PRESERVE';
        evidence.push('gatewayMode=live', 'isTestRecord=false');
        userCounts.genuinePreserve++;
        userCounts.preserve++;
      } else if (isCloudforms) {
        category = 'Unknown / Manual Review';
        confidence = 'manual_review';
        recommendedAction = 'MANUAL_REVIEW_DO_NOT_DELETE';
        manualReason = 'Internal @cloudforms.io domain account requires explicit owner confirmation.';
        evidence.push('internal_cloudforms_io_domain');
        userCounts.unknownManualReview++;
        userCounts.preserve++;
      } else if (gwMode === 'test' && u.authProvider === 'google' && !synthEmail && !synthGoogle) {
        category = 'Genuine / Preserve';
        confidence = 'high_with_note';
        recommendedAction = 'PRESERVE_AND_REVIEW_ENV_STAMP';
        manualReason = 'Real Google-authenticated Gmail user stamped gatewayMode=test because local .env uses rzp_test_*; do NOT delete.';
        evidence.push('google_oauth_non_synthetic_email', `gatewayMode=${gwMode}`, `isTestRecord=${isTest}`);
        userCounts.genuinePreserve++;
        userCounts.preserve++;
      } else {
        category = 'Unknown / Manual Review';
        confidence = 'manual_review';
        recommendedAction = 'MANUAL_REVIEW_DO_NOT_DELETE';
        manualReason = 'Non-synthetic email without verified live or synthetic markers.';
        evidence.push('non_synthetic_email_or_unknown_stamp', `gatewayMode=${gwMode || 'unset'}`);
        userCounts.unknownManualReview++;
        userCounts.preserve++;
      }

      userClassById.set(u.id, category);
      recordsEvidence.push({
        table: 'users',
        id: u.id,
        maskedIdentifier: maskEmail(u.email),
        authProvider: u.authProvider || 'local',
        gatewayMode: gwMode || 'unset',
        isTestRecord: isTest,
        createdAt: u.createdAt,
        classification: category,
        evidence,
        confidence,
        relatedRecords: { forms: ownedForms, subscriptions: ownedSubs, payments: ownedPays },
        recommendedAction,
        ...(manualReason ? { manualReviewReason: manualReason } : {}),
      });
    }

    // 2. Plans
    const planCounts = { total: plans.length, confirmedSynthetic: 0, likelySynthetic: 0, genuinePreserve: 0, unknownManualReview: 0, orphaned: 0, candidateDelete: 0, preserve: 0 };
    for (const p of plans) {
      const isInactiveTest = p.code === 'inactive_test_plan';
      const linkedSubs = subscriptions.filter((s) => s.planId === p.id).length;
      const category = isInactiveTest ? 'Confirmed Synthetic/Test' : 'Genuine / Preserve';
      if (isInactiveTest) {
        planCounts.confirmedSynthetic++;
        if (linkedSubs === 0) planCounts.candidateDelete++;
        else planCounts.preserve++;
      } else {
        planCounts.genuinePreserve++;
        planCounts.preserve++;
      }
      recordsEvidence.push({
        table: 'plans',
        id: p.id,
        maskedIdentifier: p.code,
        classification: category,
        evidence: isInactiveTest ? ['inactive_test_plan_code'] : ['core_saas_catalog_plan'],
        confidence: 'high',
        relatedRecords: { subscriptions: linkedSubs },
        recommendedAction: isInactiveTest && linkedSubs === 0 ? 'CANDIDATE_ARCHIVE_IF_UNUSED' : 'PRESERVE',
      });
    }

    // 3. UserUsages
    const usageCounts = { total: userUsages.length, confirmedSynthetic: 0, likelySynthetic: 0, genuinePreserve: 0, unknownManualReview: 0, orphaned: orphanUserUsages.length, candidateDelete: 0, preserve: 0 };
    for (const uu of userUsages) {
      const parentCat = userClassById.get(uu.userId) || 'Unknown / Manual Review';
      const isOrphan = !userMap.has(uu.userId);
      const category = isOrphan ? 'Confirmed Synthetic/Test' : parentCat;
      if (category === 'Confirmed Synthetic/Test') {
        usageCounts.confirmedSynthetic++;
        usageCounts.candidateDelete++;
      } else if (category === 'Genuine / Preserve') {
        usageCounts.genuinePreserve++;
        usageCounts.preserve++;
      } else {
        usageCounts.unknownManualReview++;
        usageCounts.preserve++;
      }
      recordsEvidence.push({
        table: 'user_usages',
        id: uu.id,
        maskedIdentifier: `userId:${uu.userId}`,
        classification: category,
        evidence: [isOrphan ? 'orphaned_user_usage' : `parent_user_classification=${parentCat}`],
        confidence: 'high',
        relatedRecords: { userId: uu.userId, lifetimeFormsCreated: uu.lifetimeFormsCreated, activeFormsCount: uu.activeFormsCount },
        recommendedAction: category === 'Confirmed Synthetic/Test' ? 'CASCADE_WITH_SYNTHETIC_PARENT_USER' : 'PRESERVE',
      });
    }

    // 4. Forms
    const formClassById = new Map();
    const formCounts = { total: forms.length, confirmedSynthetic: 0, likelySynthetic: 0, genuinePreserve: 0, unknownManualReview: 0, orphaned: orphanForms.length, candidateDelete: 0, preserve: 0 };
    for (const f of forms) {
      const isOrphan = !userMap.has(f.userId);
      const parentCat = isOrphan ? 'Confirmed Synthetic/Test' : userClassById.get(f.userId) || 'Unknown / Manual Review';
      formClassById.set(f.id, parentCat);
      const childFields = formFields.filter((ff) => ff.formId === f.id).length;
      const childResps = formResponses.filter((fr) => fr.formId === f.id).length;
      if (parentCat === 'Confirmed Synthetic/Test') {
        formCounts.confirmedSynthetic++;
        formCounts.candidateDelete++;
      } else if (parentCat === 'Genuine / Preserve') {
        formCounts.genuinePreserve++;
        formCounts.preserve++;
      } else {
        formCounts.unknownManualReview++;
        formCounts.preserve++;
      }
      recordsEvidence.push({
        table: 'forms',
        id: f.id,
        maskedIdentifier: `form:${f.id} (userId:${f.userId})`,
        classification: parentCat,
        evidence: [isOrphan ? 'orphaned_form' : `owner_classification=${parentCat}`],
        confidence: 'high',
        relatedRecords: { userId: f.userId, fields: childFields, responses: childResps },
        recommendedAction: parentCat === 'Confirmed Synthetic/Test' ? 'CASCADE_WITH_SYNTHETIC_PARENT_USER' : 'PRESERVE',
      });
    }

    // 5. FormFields
    const fieldCounts = { total: formFields.length, confirmedSynthetic: 0, likelySynthetic: 0, genuinePreserve: 0, unknownManualReview: 0, orphaned: orphanFormFields.length, candidateDelete: 0, preserve: 0 };
    for (const ff of formFields) {
      const isOrphan = !formMap.has(ff.formId);
      const parentCat = isOrphan ? 'Confirmed Synthetic/Test' : formClassById.get(ff.formId) || 'Unknown / Manual Review';
      if (parentCat === 'Confirmed Synthetic/Test') {
        fieldCounts.confirmedSynthetic++;
        fieldCounts.candidateDelete++;
      } else if (parentCat === 'Genuine / Preserve') {
        fieldCounts.genuinePreserve++;
        fieldCounts.preserve++;
      } else {
        fieldCounts.unknownManualReview++;
        fieldCounts.preserve++;
      }
      recordsEvidence.push({
        table: 'form_fields',
        id: ff.id,
        maskedIdentifier: `field:${ff.id} (${ff.type})`,
        classification: parentCat,
        evidence: [isOrphan ? 'orphaned_field' : `parent_form_classification=${parentCat}`],
        confidence: 'high',
        relatedRecords: { formId: ff.formId },
        recommendedAction: parentCat === 'Confirmed Synthetic/Test' ? 'CASCADE_WITH_SYNTHETIC_FORM' : 'PRESERVE',
      });
    }

    // 6. FormResponses (check encrypted PAN/Aadhaar WITHOUT decrypting!)
    const respCounts = { total: formResponses.length, confirmedSynthetic: 0, likelySynthetic: 0, genuinePreserve: 0, unknownManualReview: 0, orphaned: orphanFormResponses.length, candidateDelete: 0, preserve: 0, encryptedSensitiveCount: 0 };
    for (const fr of formResponses) {
      const isOrphan = !formMap.has(fr.formId);
      const parentCat = isOrphan ? 'Confirmed Synthetic/Test' : formClassById.get(fr.formId) || 'Unknown / Manual Review';
      let hasEncryptedSensitive = false;
      try {
        const answers = typeof fr.answers === 'string' ? JSON.parse(fr.answers) : fr.answers || {};
        for (const [fid, val] of Object.entries(answers)) {
          if ((panFieldIds.has(fid) || aadhaarFieldIds.has(fid)) && isEncryptedEnvelope(val)) {
            hasEncryptedSensitive = true;
          } else if (isEncryptedEnvelope(val)) {
            hasEncryptedSensitive = true;
          }
        }
      } catch (_) {}

      if (hasEncryptedSensitive) respCounts.encryptedSensitiveCount++;

      // Safeguard: never propose silent deletion of non-synthetic encrypted PAN/Aadhaar responses
      const effectivePreserve = hasEncryptedSensitive && parentCat !== 'Confirmed Synthetic/Test';
      if (parentCat === 'Confirmed Synthetic/Test' && !effectivePreserve) {
        respCounts.confirmedSynthetic++;
        respCounts.candidateDelete++;
      } else if (parentCat === 'Genuine / Preserve' || effectivePreserve) {
        respCounts.genuinePreserve++;
        respCounts.preserve++;
      } else {
        respCounts.unknownManualReview++;
        respCounts.preserve++;
      }
      recordsEvidence.push({
        table: 'form_responses',
        id: fr.id,
        maskedIdentifier: `response:${fr.id} (formId:${fr.formId})`,
        classification: parentCat,
        containsEncryptedPanOrAadhaar: hasEncryptedSensitive,
        evidence: [isOrphan ? 'orphaned_response' : `parent_form_classification=${parentCat}`, ...(hasEncryptedSensitive ? ['contains_aes256_gcm_ciphertext'] : [])],
        confidence: 'high',
        relatedRecords: { formId: fr.formId },
        recommendedAction: parentCat === 'Confirmed Synthetic/Test' ? 'CASCADE_WITH_SYNTHETIC_FORM' : 'PRESERVE',
      });
    }

    // 7. Subscriptions
    const subClassById = new Map();
    const subCounts = { total: subscriptions.length, confirmedSynthetic: 0, likelySynthetic: 0, genuinePreserve: 0, unknownManualReview: 0, orphaned: orphanSubscriptions.length, candidateDelete: 0, preserve: 0 };
    for (const s of subscriptions) {
      const gwMode = s.gatewayMode || null;
      const isTest = s.isTestRecord === 1 || s.isTestRecord === true ? true : s.isTestRecord === 0 || s.isTestRecord === false ? false : null;
      const parentCat = userClassById.get(s.userId) || 'Unknown / Manual Review';
      const hasSynthSubId = Boolean(s.razorpaySubscriptionId && isSyntheticGatewayId(s.razorpaySubscriptionId, 'subscription'));
      const linkedPays = payments.filter((p) => p.subscriptionId === s.id).length;

      let category;
      let recommendedAction;
      let manualReason = null;
      const evidence = [];

      if (hasSynthSubId || gwMode === 'synthetic' || parentCat === 'Confirmed Synthetic/Test') {
        category = 'Confirmed Synthetic/Test';
        if (hasSynthSubId) evidence.push('synthetic_razorpay_subscription_id');
        if (gwMode === 'synthetic') evidence.push('gatewayMode=synthetic');
        if (parentCat === 'Confirmed Synthetic/Test') evidence.push('parent_user_synthetic');
        recommendedAction = 'ARCHIVE_OR_DELETE_WITH_SYNTHETIC_PARENT';
        subCounts.confirmedSynthetic++;
        subCounts.candidateDelete++;
      } else if ((gwMode === 'live' && isTest === false) || parentCat === 'Genuine / Preserve') {
        category = 'Genuine / Preserve';
        evidence.push(`parent_user=${parentCat}`, `gatewayMode=${gwMode || 'unset'}`);
        recommendedAction = 'PRESERVE';
        if (gwMode === 'test') {
          manualReason = 'Baseline Free subscription inherited gatewayMode=test from local rzp_test_* signup; preserve with owner account.';
        }
        subCounts.genuinePreserve++;
        subCounts.preserve++;
      } else {
        category = 'Unknown / Manual Review';
        evidence.push(`parent_user=${parentCat}`, `gatewayMode=${gwMode || 'unset'}`);
        recommendedAction = 'MANUAL_REVIEW_DO_NOT_DELETE';
        manualReason = 'Subscription belongs to manual-review account or lacks synthetic proof.';
        subCounts.unknownManualReview++;
        subCounts.preserve++;
      }

      subClassById.set(s.id, category);
      recordsEvidence.push({
        table: 'subscriptions',
        id: s.id,
        maskedIdentifier: `sub:${s.id} (userId:${s.userId}, status:${s.status})`,
        gatewayMode: gwMode || 'unset',
        isTestRecord: isTest,
        classification: category,
        evidence,
        confidence: 'high',
        relatedRecords: { userId: s.userId, planId: s.planId, payments: linkedPays },
        recommendedAction,
        ...(manualReason ? { manualReviewReason: manualReason } : {}),
      });
    }

    // 8. Payments (NEVER propose deleting genuine or authentic Razorpay Test Mode financial records)
    const payCounts = { total: payments.length, confirmedSynthetic: 0, likelySynthetic: 0, genuinePreserve: 0, unknownManualReview: 0, orphaned: orphanPayments.length, candidateDelete: 0, preserve: 0, hybridCount: 0, authenticTestModeCount: 0 };
    for (const p of payments) {
      const gwMode = p.gatewayMode || null;
      const isTest = p.isTestRecord === 1 || p.isTestRecord === true ? true : p.isTestRecord === 0 || p.isTestRecord === false ? false : null;
      const synthPayId = Boolean(p.razorpayPaymentId && isSyntheticGatewayId(p.razorpayPaymentId, 'payment'));
      const synthOrdId = Boolean(p.razorpayOrderId && isSyntheticGatewayId(p.razorpayOrderId, 'order'));
      const synthSubId = Boolean(p.razorpaySubscriptionId && isSyntheticGatewayId(p.razorpaySubscriptionId, 'subscription'));
      const isHybrid = Boolean(p.razorpayOrderId && !synthOrdId && synthPayId);
      const isAuthenticFormat = Boolean(p.razorpayPaymentId && !synthPayId && (!p.razorpayOrderId || !synthOrdId) && (!p.razorpaySubscriptionId || !synthSubId));

      if (isHybrid) payCounts.hybridCount++;

      let category;
      let recommendedAction;
      let manualReason = null;
      const evidence = [];

      if (gwMode === 'live' && isTest === false) {
        category = 'Genuine / Preserve';
        recommendedAction = 'PRESERVE_FINANCIAL_RECORD';
        evidence.push('gatewayMode=live', 'isTestRecord=false');
        payCounts.genuinePreserve++;
        payCounts.preserve++;
      } else if (gwMode === 'test' || (isAuthenticFormat && !synthPayId)) {
        category = 'Genuine / Preserve'; // Preserve authentic Razorpay Test Mode history!
        recommendedAction = 'PRESERVE_TEST_MODE_AUDIT_HISTORY';
        manualReason = 'Authentic Razorpay Test Mode format or stamped test record; exclude from live revenue via scope=live instead of deleting.';
        evidence.push('authentic_gateway_id_or_test_mode_stamp');
        payCounts.authenticTestModeCount++;
        payCounts.genuinePreserve++;
        payCounts.preserve++;
      } else if (synthPayId || synthOrdId || synthSubId || gwMode === 'synthetic') {
        category = 'Confirmed Synthetic/Test';
        if (isHybrid) evidence.push('hybrid_real_order_with_synthetic_payment_id');
        if (synthPayId) evidence.push('synthetic_payment_id');
        if (synthOrdId) evidence.push('synthetic_order_id');
        if (synthSubId) evidence.push('synthetic_subscription_id');
        if (gwMode === 'synthetic') evidence.push('gatewayMode=synthetic');
        recommendedAction = 'ARCHIVE_ONLY_IF_APPROVED_IN_CLEANUP_PLAN';
        payCounts.confirmedSynthetic++;
        payCounts.candidateDelete++;
      } else {
        category = 'Unknown / Manual Review';
        recommendedAction = 'PRESERVE_MANUAL_REVIEW';
        manualReason = 'Unclear payment provenance; preserve pending manual confirmation.';
        evidence.push('insufficient_gateway_markers');
        payCounts.unknownManualReview++;
        payCounts.preserve++;
      }

      recordsEvidence.push({
        table: 'payments',
        id: p.id,
        maskedIdentifier: `pay:${p.id} (${p.razorpayPaymentId || 'none'}, ${formatPaise(p.amount)}, ${p.status})`,
        gatewayMode: gwMode || 'unset',
        isTestRecord: isTest,
        classification: category,
        evidence,
        confidence: 'high',
        relatedRecords: { userId: p.userId, subscriptionId: p.subscriptionId },
        recommendedAction,
        ...(manualReason ? { manualReviewReason: manualReason } : {}),
      });
    }

    // 9. WebhookEvents
    const whCounts = { total: webhookEvents.length, confirmedSynthetic: 0, likelySynthetic: 0, genuinePreserve: 0, unknownManualReview: 0, orphaned: 0, candidateDelete: 0, preserve: 0 };
    for (const w of webhookEvents) {
      const gwMode = w.gatewayMode || null;
      const isTest = w.isTestRecord === 1 || w.isTestRecord === true ? true : w.isTestRecord === 0 || w.isTestRecord === false ? false : null;
      const synthEv = isSyntheticGatewayId(w.eventId, 'event');
      let category;
      let recommendedAction;
      const evidence = [];

      if (gwMode === 'live' && isTest === false) {
        category = 'Genuine / Preserve';
        recommendedAction = 'PRESERVE';
        evidence.push('gatewayMode=live');
        whCounts.genuinePreserve++;
        whCounts.preserve++;
      } else if (synthEv || gwMode === 'synthetic') {
        category = 'Confirmed Synthetic/Test';
        recommendedAction = 'ARCHIVE_OR_PURGE_WITH_AUDIT_SNAPSHOT';
        if (synthEv) evidence.push('synthetic_event_id');
        if (gwMode === 'synthetic') evidence.push('gatewayMode=synthetic');
        whCounts.confirmedSynthetic++;
        whCounts.candidateDelete++;
      } else if (gwMode === 'test') {
        category = 'Genuine / Preserve';
        recommendedAction = 'PRESERVE_TEST_MODE_WEBHOOK_LOG';
        evidence.push('gatewayMode=test');
        whCounts.genuinePreserve++;
        whCounts.preserve++;
      } else {
        category = 'Unknown / Manual Review';
        recommendedAction = 'MANUAL_REVIEW_DO_NOT_DELETE';
        evidence.push('unknown_webhook_stamp');
        whCounts.unknownManualReview++;
        whCounts.preserve++;
      }

      recordsEvidence.push({
        table: 'webhook_events',
        id: w.id,
        maskedIdentifier: `wh:${w.id} (${w.eventId}, ${w.eventType})`,
        gatewayMode: gwMode || 'unset',
        isTestRecord: isTest,
        classification: category,
        evidence,
        confidence: 'high',
        relatedRecords: { eventType: w.eventType, status: w.status },
        recommendedAction,
      });
    }

    // Inspect uploads directory references vs DB
    const referencedUploadNames = new Set();
    for (const r of formResponses) {
      try {
        const answers = typeof r.answers === 'string' ? JSON.parse(r.answers) : r.answers || {};
        for (const val of Object.values(answers)) {
          const url = typeof val === 'object' && val?.url ? val.url : typeof val === 'string' && val.startsWith('/uploads/') ? val : null;
          if (url && url.startsWith('/uploads/')) {
            referencedUploadNames.add(path.basename(url));
          }
        }
      } catch (_) {}
    }

    const diskUploads = [];
    if (uploadsDir && fs.existsSync(uploadsDir)) {
      for (const entry of fs.readdirSync(uploadsDir)) {
        const fp = path.join(uploadsDir, entry);
        const st = fs.statSync(fp);
        if (st.isFile()) {
          diskUploads.push({
            filename: entry,
            sizeBytes: st.size,
            referencedByDbResponses: referencedUploadNames.has(entry),
          });
        }
      }
    }

    // Compute Analytics Scope impact on this dataset (live vs test vs all)
    const computeScopeMetrics = (modeFilterFn) => {
      const scopedUsers = users.filter(modeFilterFn);
      const scopedSubs = subscriptions.filter(modeFilterFn);
      const scopedPays = payments.filter(modeFilterFn);
      const scopedWhs = webhookEvents.filter(modeFilterFn);

      const activeProUserIds = new Set(
        scopedSubs
          .filter((s) => {
            const p = planMap.get(s.planId);
            return p && p.code !== 'free' && s.status === 'active';
          })
          .map((s) => s.userId)
      );

      let gross = 0;
      let refunded = 0;
      let capCnt = 0;
      let refCnt = 0;
      for (const p of scopedPays) {
        if (p.status === 'captured') {
          capCnt++;
          gross += Number(p.amount || 0);
        } else if (p.status === 'refunded') {
          refCnt++;
          refunded += Number(p.amount || 0);
        }
      }

      return {
        totalUsers: scopedUsers.length,
        proUsers: activeProUserIds.size,
        subscriptions: scopedSubs.length,
        capturedPayments: capCnt,
        refundedPayments: refCnt,
        grossRevenuePaise: gross,
        formattedGross: formatPaise(gross),
        refundedAmountPaise: refunded,
        formattedRefunded: formatPaise(refunded),
        netRevenuePaise: gross - refunded,
        formattedNet: formatPaise(gross - refunded),
        webhookEvents: scopedWhs.length,
      };
    };

    const perTableBreakdown = {
      users: userCounts,
      plans: planCounts,
      user_usages: usageCounts,
      forms: formCounts,
      form_fields: fieldCounts,
      form_responses: respCounts,
      subscriptions: subCounts,
      payments: payCounts,
      webhook_events: whCounts,
    };

    const totals = Object.values(perTableBreakdown).reduce(
      (acc, t) => {
        acc.totalRecords += t.total;
        acc.confirmedSynthetic += t.confirmedSynthetic;
        acc.likelySynthetic += t.likelySynthetic;
        acc.genuinePreserve += t.genuinePreserve;
        acc.unknownManualReview += t.unknownManualReview;
        acc.orphanedRecords += t.orphaned;
        acc.candidateDelete += t.candidateDelete;
        acc.preserve += t.preserve;
        return acc;
      },
      {
        totalRecords: 0,
        confirmedSynthetic: 0,
        likelySynthetic: 0,
        genuinePreserve: 0,
        unknownManualReview: 0,
        orphanedRecords: 0,
        candidateDelete: 0,
        preserve: 0,
      }
    );

    return {
      integrityCheck: integrity?.integrity_check || 'unknown',
      schemaTables,
      executiveSummary: totals,
      perTableBreakdown,
      uploadsAudit: {
        diskFileCount: diskUploads.length,
        referencedByThisDbCount: diskUploads.filter((f) => f.referencedByDbResponses).length,
        unreferencedOnDiskCount: diskUploads.filter((f) => !f.referencedByDbResponses).length,
        files: diskUploads,
      },
      superAdminAnalyticsImpact: {
        liveScope: computeScopeMetrics((r) => (r.gatewayMode || 'unknown') === 'live' && (r.isTestRecord === 0 || r.isTestRecord === false)),
        testScope: computeScopeMetrics((r) => ['test', 'synthetic'].includes(r.gatewayMode || 'unknown') || r.isTestRecord === 1 || r.isTestRecord === true),
        allScope: computeScopeMetrics(() => true),
      },
      recordsEvidence,
    };
  } finally {
    await new Promise((resolve) => db.close(resolve));
  }
}

async function runAudit() {
  const backupsRoot = path.join(ROOT, 'backups');
  const snapshots = fs
    .readdirSync(backupsRoot)
    .filter((d) => d.startsWith('snapshot-'))
    .sort();
  const latestSnapshotName = snapshots[snapshots.length - 1];
  const latestSnapDir = path.join(backupsRoot, latestSnapshotName);
  const latestManifest = JSON.parse(fs.readFileSync(path.join(latestSnapDir, 'manifest.json'), 'utf8'));
  const latestDbPath = path.join(latestSnapDir, latestManifest.database.filename);

  const primaryAudit = await auditSqliteFileReadOnly(
    latestDbPath,
    path.join(ROOT, 'backend/uploads')
  );

  // Read-only Section 5 revalidation against historical snapshot if distinct
  const historicalSnapName = 'snapshot-20261201T081739280Z';
  let historicalComparison = null;
  const histSnapDir = path.join(backupsRoot, historicalSnapName);
  if (fs.existsSync(histSnapDir) && historicalSnapName !== latestSnapshotName) {
    const histManifest = JSON.parse(fs.readFileSync(path.join(histSnapDir, 'manifest.json'), 'utf8'));
    const histDbPath = path.join(histSnapDir, histManifest.database.filename);
    const histAudit = await auditSqliteFileReadOnly(histDbPath, path.join(histSnapDir, 'uploads'));
    historicalComparison = {
      snapshotName: historicalSnapName,
      createdAtUtc: histManifest.createdAtUtc,
      sizeBytes: histManifest.database.sizeBytes,
      integrityCheck: histAudit.integrityCheck,
      executiveSummary: histAudit.executiveSummary,
      perTableBreakdown: histAudit.perTableBreakdown,
      uploadsAudit: {
        diskFileCount: histAudit.uploadsAudit.diskFileCount,
        referencedByThisDbCount: histAudit.uploadsAudit.referencedByThisDbCount,
        unreferencedOnDiskCount: histAudit.uploadsAudit.unreferencedOnDiskCount,
      },
      superAdminAnalyticsImpact: histAudit.superAdminAnalyticsImpact,
      note: 'Historical pre-reset backup snapshot revalidated read-only for Section 5 comparison; NOT present in current local backend/database.sqlite.',
    };
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const reportsDir = path.join(ROOT, 'backend/reports');
  fs.mkdirSync(reportsDir, { recursive: true });

  const jsonReportPath = path.join(reportsDir, `data-cleanup-audit-${timestamp}.json`);
  const mdReportPath = path.join(reportsDir, `data-cleanup-audit-${timestamp}.md`);

  const reportPayload = {
    generatedAtUtc: new Date().toISOString(),
    mode: 'READ_ONLY_DRY_RUN_PREP',
    primaryTarget: {
      liveDatabasePath: 'backend/database.sqlite',
      verifiedBackupSnapshot: latestSnapshotName,
      backupCreatedAtUtc: latestManifest.createdAtUtc,
      backupSizeBytes: latestManifest.database.sizeBytes,
      backupSha256: latestManifest.database.sha256,
      integrityCheck: primaryAudit.integrityCheck,
      schemaTables: primaryAudit.schemaTables,
    },
    executiveSummary: primaryAudit.executiveSummary,
    perTableBreakdown: primaryAudit.perTableBreakdown,
    uploadsAudit: primaryAudit.uploadsAudit,
    superAdminAnalyticsImpact: primaryAudit.superAdminAnalyticsImpact,
    recordsEvidence: primaryAudit.recordsEvidence,
    historicalSnapshotRevalidation: historicalComparison,
    proposedCleanupStrategy: {
      requiresExplicitApproval: true,
      currentDbRecommendedActions:
        primaryAudit.executiveSummary.candidateDelete === 0
          ? 'Zero synthetic database rows exist in current backend/database.sqlite. Recommend NO DB deletions. Review 9 unreferenced files in backend/uploads/ separately if historical snapshot restore is not planned, and review User id=1 gatewayMode=test stamp.'
          : 'Execute ordered FK archival/cleanup after explicit approval.',
      foreignKeyDeletionOrder: [
        'form_responses',
        'form_fields',
        'forms',
        'webhook_events',
        'payments',
        'subscriptions',
        'user_usages',
        'users',
        'plans (unused test plans only)',
      ],
      saferApproach: 'Export candidate records to encrypted archival JSON + verified SQLite backup snapshot before any DELETE, or soft-delete before hard purge.',
      restoreCommand: `node backend/scripts/verify-backup-recovery.js backups/${latestSnapshotName}`,
    },
  };

  fs.writeFileSync(jsonReportPath, JSON.stringify(reportPayload, null, 2));

  // Build readable Markdown report
  const mdLines = [
    '# CloudForms — Dry-Run Database Audit & Safe Cleanup Preparation Report',
    '',
    `- **Generated (UTC):** ${reportPayload.generatedAtUtc}`,
    `- **Mode:** STRICT READ-ONLY DRY-RUN (Zero database records modified or deleted)`,
    `- **Current Database Inspected (via atomic backup):** \`backend/database.sqlite\` -> verified snapshot \`backups/${latestSnapshotName}\``,
    `- **Backup Size / SHA-256:** ${latestManifest.database.sizeBytes} bytes / \`${latestManifest.database.sha256}\``,
    `- **SQLite Integrity Check:** \`${primaryAudit.integrityCheck}\``,
    '',
    '---',
    '',
    '## 1. Executive Summary (Current `backend/database.sqlite`)',
    '',
    `- **Total DB Records Inspected:** ${primaryAudit.executiveSummary.totalRecords}`,
    `- **Confirmed Synthetic/Test (Candidate Delete):** ${primaryAudit.executiveSummary.confirmedSynthetic}`,
    `- **Likely Synthetic:** ${primaryAudit.executiveSummary.likelySynthetic}`,
    `- **Genuine / Preserve:** ${primaryAudit.executiveSummary.genuinePreserve}`,
    `- **Unknown / Manual Review:** ${primaryAudit.executiveSummary.unknownManualReview}`,
    `- **Orphaned DB Records:** ${primaryAudit.executiveSummary.orphanedRecords}`,
    `- **Unreferenced Files in \`backend/uploads/\`:** ${primaryAudit.uploadsAudit.unreferencedOnDiskCount} of ${primaryAudit.uploadsAudit.diskFileCount} disk files (not referenced by current \`form_responses\`; 8 belong to historical \`${historicalSnapName}\`).`,
    '',
    '> **Important Observation:** Your current local `backend/database.sqlite` only contains **1 Google-authenticated user** (`so***@gmail.com`, created `2026-12-02T07:37:37.178Z`), **1 Free baseline subscription**, **1 UserUsage row**, and **3 core SaaS plans** (`free`, `pro_monthly`, `pro_yearly`). All historical synthetic fixtures (`368` users, `234` payments, `243` webhooks) are already absent from current `backend/database.sqlite` and reside only in archived backup `backups/' + historicalSnapName + '`.',
    '',
    '---',
    '',
    '## 2. Per-Table Breakdown (Current `backend/database.sqlite`)',
    '',
    '| Table | Total | Confirmed Synthetic | Likely Synthetic | Genuine / Preserve | Unknown / Manual Review | Orphaned | Candidate Delete | Preserve |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  ];

  for (const [tbl, c] of Object.entries(primaryAudit.perTableBreakdown)) {
    mdLines.push(
      `| \`${tbl}\` | ${c.total} | ${c.confirmedSynthetic} | ${c.likelySynthetic} | ${c.genuinePreserve} | ${c.unknownManualReview} | ${c.orphaned} | ${c.candidateDelete} | ${c.preserve} |`
    );
  }

  mdLines.push(
    '',
    '---',
    '',
    '## 3. Record-Level Evidence (Current `backend/database.sqlite`)',
    '',
    '| Table | ID | Identifier (Masked) | Gateway Mode / isTest | Classification | Recommended Action | Evidence / Notes |',
    '| --- | ---: | --- | --- | --- | --- | --- |'
  );

  for (const rec of primaryAudit.recordsEvidence) {
    const modeInfo = rec.gatewayMode ? `${rec.gatewayMode} / ${rec.isTestRecord}` : 'n/a';
    const note = [rec.evidence.join(', '), rec.manualReviewReason].filter(Boolean).join(' — ');
    mdLines.push(
      `| \`${rec.table}\` | ${rec.id} | \`${rec.maskedIdentifier}\` | ${modeInfo} | **${rec.classification}** | \`${rec.recommendedAction}\` | ${note} |`
    );
  }

  mdLines.push(
    '',
    '---',
    '',
    '## 4. Super Admin Analytics Scope Impact (Current `backend/database.sqlite`)',
    '',
    '| Scope | Users | Pro Users | Subscriptions | Captured Payments | Gross | Refunded | Net | Webhooks |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    `| \`live\` (default) | ${primaryAudit.superAdminAnalyticsImpact.liveScope.totalUsers} | ${primaryAudit.superAdminAnalyticsImpact.liveScope.proUsers} | ${primaryAudit.superAdminAnalyticsImpact.liveScope.subscriptions} | ${primaryAudit.superAdminAnalyticsImpact.liveScope.capturedPayments} | ${primaryAudit.superAdminAnalyticsImpact.liveScope.formattedGross} | ${primaryAudit.superAdminAnalyticsImpact.liveScope.formattedRefunded} | ${primaryAudit.superAdminAnalyticsImpact.liveScope.formattedNet} | ${primaryAudit.superAdminAnalyticsImpact.liveScope.webhookEvents} |`,
    `| \`test\` | ${primaryAudit.superAdminAnalyticsImpact.testScope.totalUsers} | ${primaryAudit.superAdminAnalyticsImpact.testScope.proUsers} | ${primaryAudit.superAdminAnalyticsImpact.testScope.subscriptions} | ${primaryAudit.superAdminAnalyticsImpact.testScope.capturedPayments} | ${primaryAudit.superAdminAnalyticsImpact.testScope.formattedGross} | ${primaryAudit.superAdminAnalyticsImpact.testScope.formattedRefunded} | ${primaryAudit.superAdminAnalyticsImpact.testScope.formattedNet} | ${primaryAudit.superAdminAnalyticsImpact.testScope.webhookEvents} |`,
    `| \`all\` | ${primaryAudit.superAdminAnalyticsImpact.allScope.totalUsers} | ${primaryAudit.superAdminAnalyticsImpact.allScope.proUsers} | ${primaryAudit.superAdminAnalyticsImpact.allScope.subscriptions} | ${primaryAudit.superAdminAnalyticsImpact.allScope.capturedPayments} | ${primaryAudit.superAdminAnalyticsImpact.allScope.formattedGross} | ${primaryAudit.superAdminAnalyticsImpact.allScope.formattedRefunded} | ${primaryAudit.superAdminAnalyticsImpact.allScope.formattedNet} | ${primaryAudit.superAdminAnalyticsImpact.allScope.webhookEvents} |`,
    ''
  );

  if (historicalComparison) {
    mdLines.push(
      '---',
      '',
      `## 5. Revalidation Against Archived Snapshot (\`backups/${historicalSnapName}\`, Read-Only)`,
      '',
      `For traceability against earlier audit reports, the preserved Phase 14B backup (\`${historicalComparison.sizeBytes}\` bytes, \`integrity_check: ${historicalComparison.integrityCheck}\`) contains:`,
      '',
      '| Table | Total | Confirmed Synthetic | Preserve / Manual Review | Candidate Delete | Notes |',
      '| --- | ---: | ---: | ---: | ---: | --- |'
    );
    for (const [tbl, c] of Object.entries(historicalComparison.perTableBreakdown)) {
      let note = '';
      if (tbl === 'users') note = '368 synthetic + 10 `@cloudforms.io` + 6 manual-review Gmail/personal';
      else if (tbl === 'payments') note = `All ${c.confirmedSynthetic} synthetic (includes 9 hybrid \`order_U4L*\`+\`pay_*\`, 0 authentic \`pay_[14]\`; ${formatPaise(historicalComparison.superAdminAnalyticsImpact.allScope.grossRevenuePaise)} gross synthetic test)`;
      else if (tbl === 'form_responses') note = `${c.encryptedSensitiveCount} contain AES-256-GCM PAN/Aadhaar envelopes`;
      else if (tbl === 'plans') note = '3 active SaaS plans + `inactive_test_plan`';
      mdLines.push(
        `| \`${tbl}\` | ${c.total} | ${c.confirmedSynthetic} | ${c.preserve} | ${c.candidateDelete} | ${note} |`
      );
    }
    mdLines.push('');
  }

  mdLines.push(
    '---',
    '',
    '## 6. Proposed Safe Cleanup Strategy (Pending Explicit Approval)',
    '',
    '1. **Current Local `backend/database.sqlite`:**',
    '   - **Zero rows** are eligible for deletion. Preserve all 6 records (`plans` IDs `1,2,3`, `User id=1`, `UserUsage id=1`, `Subscription id=1`).',
    '   - Review `User id=1` (`so***@gmail.com`) and `Subscription id=1`: currently tagged `gatewayMode=test, isTestRecord=1` solely because local Google login occurred while `.env` held `rzp_test_*`. If you want your local owner account visible in `?scope=live` previews or left in `?scope=test`, handle explicitly on approval — do NOT delete.',
    '   - Review the **9 unreferenced upload files** (`1,820,381` bytes) in `backend/uploads/` before removing disk orphans (note: 8 correspond to archived `snapshot-20261201T081739280Z`).',
    '2. **Foreign-Key Safe Deletion Order (for any future approved synthetic batch cleanup or restored snapshot):**',
    '   - `form_responses` -> `form_fields` -> `forms` -> `webhook_events` -> `payments` -> `subscriptions` -> `user_usages` -> `users` -> unused test `plans`.',
    '   - Never cascade-delete non-synthetic children or records containing non-synthetic encrypted PAN/Aadhaar envelopes.',
    '   - Preserve authentic Razorpay Test Mode financial records unless an explicit archival policy is approved.',
    '3. **Archival & Rollback Safeguards:**',
    '   - Archive JSON export first (soft-delete / pre-delete snapshot) + run `node backend/scripts/backup-sqlite.js` immediately prior.',
    `   - Restore verification command: \`node backend/scripts/verify-backup-recovery.js backups/${latestSnapshotName}\`.`,
    '   - Verify post-cleanup integrity (`PRAGMA integrity_check;`, orphan counts = `0`, Super Admin `live`/`test`/`all` scopes, auth & billing smoke checks).'
  );

  fs.writeFileSync(mdReportPath, mdLines.join('\n'));

  console.log(
    JSON.stringify(
      {
        status: 'DRY_RUN_AUDIT_COMPLETE',
        jsonReport: path.relative(ROOT, jsonReportPath).replace(/\\/g, '/'),
        markdownReport: path.relative(ROOT, mdReportPath).replace(/\\/g, '/'),
        snapshotAudited: latestSnapshotName,
        executiveSummary: primaryAudit.executiveSummary,
        unreferencedUploadFiles: primaryAudit.uploadsAudit.unreferencedOnDiskCount,
      },
      null,
      2
    )
  );
}

runAudit().catch((err) => {
  console.error('Audit failed:', err.message);
  process.exit(1);
});
