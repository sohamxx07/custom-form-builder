/**
 * CloudForms Approved Confirmed Synthetic Data Cleanup Runner
 *
 * Strictly executes deletions ONLY for records classified as "Confirmed Synthetic/Test"
 * (and approved candidate delete actions) in the latest dry-run audit report.
 * Preserves all Genuine / Preserve, Unknown / Manual Review, authentic Test Mode payments,
 * and keeps backend/uploads/ 100% untouched.
 *
 * Usage:
 *   node backend/scripts/execute-cleanup-from-audit.js --confirm [--audit-report=path] [--sqlite-path=path]
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const sqlite3 = require(path.join(ROOT, 'backend/node_modules/sqlite3'));

const ALL_TABLES = [
  'users',
  'plans',
  'user_usages',
  'forms',
  'form_fields',
  'form_responses',
  'subscriptions',
  'payments',
  'webhook_events',
];

// Strict child-to-parent foreign-key deletion order
const FK_DELETE_ORDER = [
  'form_responses',
  'form_fields',
  'forms',
  'webhook_events',
  'payments',
  'subscriptions',
  'user_usages',
  'users',
  'plans',
];

const APPROVED_DELETE_ACTIONS = new Set([
  'CANDIDATE_ARCHIVE_OR_DELETE_IF_NO_GENUINE_PAYMENTS',
  'CANDIDATE_ARCHIVE_IF_UNUSED',
  'CASCADE_WITH_SYNTHETIC_PARENT_USER',
  'CASCADE_WITH_SYNTHETIC_FORM',
  'ARCHIVE_OR_DELETE_WITH_SYNTHETIC_PARENT',
  'ARCHIVE_ONLY_IF_APPROVED_IN_CLEANUP_PLAN',
  'ARCHIVE_OR_PURGE_WITH_AUDIT_SNAPSHOT',
]);

function getArg(name) {
  const prefix = `--${name}=`;
  const match = process.argv.find((a) => a.startsWith(prefix));
  return match ? match.slice(prefix.length) : null;
}

function sqliteGet(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row)));
  });
}

function sqliteAll(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows)));
  });
}

function sqliteRun(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

function resolveLatestAuditReport() {
  const reportsDir = path.join(ROOT, 'backend/reports');
  if (!fs.existsSync(reportsDir)) {
    throw new Error('Reports directory not found: backend/reports');
  }
  const files = fs
    .readdirSync(reportsDir)
    .filter((f) => f.startsWith('data-cleanup-audit-') && f.endsWith('.json'))
    .sort();
  if (files.length === 0) {
    throw new Error('No dry-run audit report JSON found in backend/reports/');
  }
  return path.join(reportsDir, files[files.length - 1]);
}

function inspectUploadsState(uploadsDir) {
  if (!fs.existsSync(uploadsDir)) {
    return { exists: false, fileCount: 0, totalBytes: 0, files: [] };
  }
  const files = [];
  let totalBytes = 0;
  for (const entry of fs.readdirSync(uploadsDir)) {
    const fp = path.join(uploadsDir, entry);
    const st = fs.statSync(fp);
    if (st.isFile()) {
      files.push({ filename: entry, sizeBytes: st.size });
      totalBytes += st.size;
    }
  }
  return { exists: true, fileCount: files.length, totalBytes, files };
}

async function getTableCounts(db) {
  const counts = {};
  for (const tbl of ALL_TABLES) {
    const exists = await sqliteGet(
      db,
      `SELECT name FROM sqlite_master WHERE type='table' AND name=?;`,
      [tbl]
    );
    if (!exists) {
      counts[tbl] = 0;
    } else {
      const r = await sqliteGet(db, `SELECT COUNT(*) AS cnt FROM "${tbl}";`);
      counts[tbl] = Number(r?.cnt || 0);
    }
  }
  return counts;
}

async function executeCleanup({ confirm, auditReportPath, sqlitePath, writeReports = true }) {
  if (!confirm) {
    throw new Error('Explicit --confirm flag is required to execute cleanup.');
  }

  const targetDbPath = path.resolve(sqlitePath || path.join(ROOT, 'backend/database.sqlite'));
  if (!fs.existsSync(targetDbPath)) {
    throw new Error(`Target SQLite database not found: ${targetDbPath}`);
  }

  const resolvedReportPath = path.resolve(auditReportPath || resolveLatestAuditReport());
  if (!fs.existsSync(resolvedReportPath)) {
    throw new Error(`Audit report not found: ${resolvedReportPath}`);
  }

  const auditReport = JSON.parse(fs.readFileSync(resolvedReportPath, 'utf8'));
  const uploadsDir = path.join(ROOT, 'backend/uploads');
  const uploadsBefore = inspectUploadsState(uploadsDir);

  // Build candidate ID lists strictly from Confirmed Synthetic/Test items with approved delete actions
  const candidatesByTable = {};
  for (const tbl of FK_DELETE_ORDER) {
    candidatesByTable[tbl] = [];
  }

  for (const rec of auditReport.recordsEvidence || []) {
    if (
      rec.classification === 'Confirmed Synthetic/Test' &&
      APPROVED_DELETE_ACTIONS.has(rec.recommendedAction) &&
      candidatesByTable[rec.table]
    ) {
      candidatesByTable[rec.table].push(rec.id);
    }
  }

  const db = new sqlite3.Database(targetDbPath, sqlite3.OPEN_READWRITE);
  let beforeCounts = {};
  let afterCounts = {};
  const deletedPerTable = {};
  let fkViolations = [];
  let integrityCheck = 'unknown';

  try {
    await sqliteRun(db, 'PRAGMA foreign_keys = ON;');
    beforeCounts = await getTableCounts(db);

    await sqliteRun(db, 'BEGIN IMMEDIATE TRANSACTION;');
    try {
      for (const tbl of FK_DELETE_ORDER) {
        const ids = candidatesByTable[tbl] || [];
        if (ids.length === 0) {
          deletedPerTable[tbl] = 0;
          continue;
        }
        let tableDeleted = 0;
        const batchSize = 200;
        for (let i = 0; i < ids.length; i += batchSize) {
          const chunk = ids.slice(i, i + batchSize);
          const placeholders = chunk.map(() => '?').join(',');
          const res = await sqliteRun(db, `DELETE FROM "${tbl}" WHERE id IN (${placeholders});`, chunk);
          tableDeleted += Number(res.changes || 0);
        }
        deletedPerTable[tbl] = tableDeleted;
      }

      fkViolations = await sqliteAll(db, 'PRAGMA foreign_key_check;');
      if (fkViolations.length > 0) {
        throw new Error(`Foreign key check failed with ${fkViolations.length} violation(s); rolled back.`);
      }

      await sqliteRun(db, 'COMMIT;');
    } catch (txErr) {
      try {
        await sqliteRun(db, 'ROLLBACK;');
      } catch (_) {}
      throw txErr;
    }

    afterCounts = await getTableCounts(db);
    const integrityRow = await sqliteGet(db, 'PRAGMA integrity_check;');
    integrityCheck = integrityRow?.integrity_check || 'unknown';
    assert.strictEqual(integrityCheck, 'ok', `SQLite integrity_check failed: ${integrityCheck}`);
  } finally {
    await new Promise((resolve) => db.close(resolve));
  }

  const uploadsAfter = inspectUploadsState(uploadsDir);
  assert.strictEqual(uploadsAfter.fileCount, uploadsBefore.fileCount, 'Uploads file count must not change');
  assert.strictEqual(uploadsAfter.totalBytes, uploadsBefore.totalBytes, 'Uploads byte size must not change');

  const preservedPerTable = { ...afterCounts };
  const totalDeleted = Object.values(deletedPerTable).reduce((a, b) => a + b, 0);
  const totalPreserved = Object.values(preservedPerTable).reduce((a, b) => a + b, 0);

  const executionSummary = {
    executedAtUtc: new Date().toISOString(),
    sourceAuditReport: path.relative(ROOT, resolvedReportPath).replace(/\\/g, '/'),
    backupVerified: auditReport.primaryTarget?.verifiedBackupSnapshot || 'unknown',
    targetDatabase: targetDbPath === path.join(ROOT, 'backend/database.sqlite') ? 'backend/database.sqlite' : path.basename(targetDbPath),
    beforeCounts,
    deletedPerTable,
    preservedPerTable,
    afterCounts,
    totalDeleted,
    totalPreserved,
    foreignKeyViolations: fkViolations.length,
    integrityCheck,
    uploadsPreserved: {
      intact: true,
      fileCount: uploadsAfter.fileCount,
      totalBytes: uploadsAfter.totalBytes,
    },
  };

  if (writeReports) {
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    const reportsDir = path.join(ROOT, 'backend/reports');
    fs.mkdirSync(reportsDir, { recursive: true });
    const jsonOut = path.join(reportsDir, `data-cleanup-execution-${ts}.json`);
    const mdOut = path.join(reportsDir, `data-cleanup-execution-${ts}.md`);

    fs.writeFileSync(jsonOut, JSON.stringify(executionSummary, null, 2));

    const md = [
      '# CloudForms — Cleanup Execution Report',
      '',
      `- **Executed (UTC):** ${executionSummary.executedAtUtc}`,
      `- **Backup Verified:** \`backups/${executionSummary.backupVerified}\``,
      `- **Source Audit Report:** \`${executionSummary.sourceAuditReport}\``,
      `- **Target Database:** \`${executionSummary.targetDatabase}\``,
      `- **SQLite Integrity Check:** \`${executionSummary.integrityCheck}\``,
      `- **Foreign-Key Violations:** ${executionSummary.foreignKeyViolations}`,
      `- **Uploads Intact:** Yes (${uploadsAfter.fileCount} files, ${uploadsAfter.totalBytes} bytes untouched)`,
      '',
      '## Table Counts (Before / Deleted / Preserved)',
      '',
      '| Table | Before | Deleted | Preserved (After) |',
      '| --- | ---: | ---: | ---: |',
      ...ALL_TABLES.map(
        (t) => `| \`${t}\` | ${beforeCounts[t]} | ${deletedPerTable[t] || 0} | ${afterCounts[t]} |`
      ),
      '',
      `- **Total Deleted:** ${totalDeleted}`,
      `- **Total Preserved:** ${totalPreserved}`,
    ].join('\n');

    fs.writeFileSync(mdOut, md);
    executionSummary.executionReports = {
      json: path.relative(ROOT, jsonOut).replace(/\\/g, '/'),
      markdown: path.relative(ROOT, mdOut).replace(/\\/g, '/'),
    };
  }

  console.log(JSON.stringify(executionSummary, null, 2));
  return executionSummary;
}

if (require.main === module) {
  executeCleanup({
    confirm: process.argv.includes('--confirm'),
    auditReportPath: getArg('audit-report'),
    sqlitePath: getArg('sqlite-path'),
    writeReports: !process.argv.includes('--no-report'),
  })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Cleanup execution failed:', err.message);
      process.exit(1);
    });
}

module.exports = {
  ALL_TABLES,
  FK_DELETE_ORDER,
  executeCleanup,
};
