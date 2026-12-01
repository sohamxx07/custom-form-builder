const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
require(path.join(ROOT, 'backend/node_modules/dotenv')).config({
  path: path.join(ROOT, 'backend/.env'),
  quiet: true,
});
const sqlite3 = require(path.join(ROOT, 'backend/node_modules/sqlite3'));
const { isEncryptedEnvelope, decryptValue } = require(path.join(ROOT, 'backend/src/utils/crypto'));

function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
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

function sqliteAll(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

async function verifyIsolatedRecovery(targetSnapshotDir) {
  const backupsRoot = path.join(ROOT, 'backups');
  let snapshotDir = targetSnapshotDir ? path.resolve(targetSnapshotDir) : null;

  if (!snapshotDir) {
    if (!fs.existsSync(backupsRoot)) {
      throw new Error('backups/ directory does not exist. Run backup-sqlite.js first.');
    }
    const candidates = fs
      .readdirSync(backupsRoot)
      .filter((name) => name.startsWith('snapshot-'))
      .sort()
      .reverse();
    if (candidates.length === 0) {
      throw new Error('No snapshot-* backup found inside backups/.');
    }
    snapshotDir = path.join(backupsRoot, candidates[0]);
  }

  const manifestPath = path.join(snapshotDir, 'manifest.json');
  assert(fs.existsSync(manifestPath), `manifest.json missing in ${snapshotDir}`);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  const backupDbPath = path.join(snapshotDir, manifest.database.filename);
  assert(fs.existsSync(backupDbPath), `Backup DB missing: ${backupDbPath}`);

  // Copy backup to an isolated temporary sandbox (NEVER touching live/dev DB)
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cloudforms-recovery-'));
  const restoredDbPath = path.join(tempRoot, 'restored.sqlite');
  const restoredUploadsDir = path.join(tempRoot, 'uploads');
  fs.mkdirSync(restoredUploadsDir, { recursive: true });

  try {
    fs.copyFileSync(backupDbPath, restoredDbPath);
    const backupUploadsDir = path.join(snapshotDir, 'uploads');
    if (fs.existsSync(backupUploadsDir)) {
      for (const f of fs.readdirSync(backupUploadsDir)) {
        const src = path.join(backupUploadsDir, f);
        if (fs.statSync(src).isFile()) {
          fs.copyFileSync(src, path.join(restoredUploadsDir, f));
        }
      }
    }

    // 1. Verify SHA-256 checksums of restored SQLite & uploads
    const restoredDbHash = await sha256File(restoredDbPath);
    assert.strictEqual(restoredDbHash, manifest.database.sha256, 'Restored DB SHA-256 mismatch');

    for (const fileMeta of manifest.uploads.files) {
      const fPath = path.join(restoredUploadsDir, fileMeta.filename);
      assert(fs.existsSync(fPath), `Missing restored upload file: ${fileMeta.filename}`);
      const actualHash = await sha256File(fPath);
      assert.strictEqual(actualHash, fileMeta.sha256, `SHA-256 mismatch for ${fileMeta.filename}`);
    }

    const db = new sqlite3.Database(restoredDbPath, sqlite3.OPEN_READONLY);
    try {
      // 2. Database integrity
      const integrity = await sqliteGet(db, 'PRAGMA integrity_check;');
      assert.strictEqual(integrity?.integrity_check, 'ok', 'Restored DB failed PRAGMA integrity_check');

      // 3. Exact record counts against manifest
      const tableCounts = {};
      for (const [table, expectedCount] of Object.entries(manifest.database.tableCounts)) {
        const row = await sqliteGet(db, `SELECT COUNT(*) AS cnt FROM "${table}";`);
        assert.strictEqual(row.cnt, expectedCount, `Count mismatch for table ${table}`);
        tableCounts[table] = row.cnt;
      }

      // 4. Referential relationship checks (non-mutating SQL checks)
      const orphanForms = await sqliteGet(db, 'SELECT COUNT(*) AS cnt FROM forms f LEFT JOIN users u ON f.userId = u.id WHERE u.id IS NULL;');
      const orphanFields = await sqliteGet(db, 'SELECT COUNT(*) AS cnt FROM form_fields ff LEFT JOIN forms f ON ff.formId = f.id WHERE f.id IS NULL;');
      const orphanResponses = await sqliteGet(db, 'SELECT COUNT(*) AS cnt FROM form_responses fr LEFT JOIN forms f ON fr.formId = f.id WHERE f.id IS NULL;');
      const orphanUsages = await sqliteGet(db, 'SELECT COUNT(*) AS cnt FROM user_usages uu LEFT JOIN users u ON uu.userId = u.id WHERE u.id IS NULL;');
      const orphanSubs = await sqliteGet(db, 'SELECT COUNT(*) AS cnt FROM subscriptions s LEFT JOIN users u ON s.userId = u.id LEFT JOIN plans p ON s.planId = p.id WHERE u.id IS NULL OR p.id IS NULL;');
      const orphanPayments = await sqliteGet(db, 'SELECT COUNT(*) AS cnt FROM payments p LEFT JOIN users u ON p.userId = u.id LEFT JOIN subscriptions s ON p.subscriptionId = s.id WHERE u.id IS NULL OR (p.subscriptionId IS NOT NULL AND s.id IS NULL);');

      assert.strictEqual(orphanForms.cnt, 0, 'Orphaned forms found');
      assert.strictEqual(orphanFields.cnt, 0, 'Orphaned form_fields found');
      assert.strictEqual(orphanResponses.cnt, 0, 'Orphaned form_responses found');
      assert.strictEqual(orphanUsages.cnt, 0, 'Orphaned user_usages found');
      assert.strictEqual(orphanSubs.cnt, 0, 'Orphaned subscriptions found');
      assert.strictEqual(orphanPayments.cnt, 0, 'Orphaned payments found');

      // 5. Encrypted PAN/Aadhaar decryption verification & Upload file reference checks
      const panFields = await sqliteAll(db, "SELECT id FROM form_fields WHERE type = 'pan';");
      const aadhaarFields = await sqliteAll(db, "SELECT id FROM form_fields WHERE type = 'aadhaar';");
      const panIds = new Set(panFields.map((r) => String(r.id)));
      const aadhaarIds = new Set(aadhaarFields.map((r) => String(r.id)));

      const responses = await sqliteAll(db, 'SELECT id, answers FROM form_responses;');
      let panEncryptedVerified = 0;
      let panLegacyPlaintext = 0;
      let aadhaarEncryptedVerified = 0;
      let aadhaarLegacyPlaintext = 0;
      let uploadRefsTotal = 0;
      let uploadRefsRestored = 0;

      for (const row of responses) {
        const answers = typeof row.answers === 'string' ? JSON.parse(row.answers) : row.answers || {};
        for (const [fid, val] of Object.entries(answers)) {
          if (val === undefined || val === null || val === '') continue;

          if (panIds.has(fid)) {
            if (isEncryptedEnvelope(val)) {
              const dec = decryptValue(val);
              assert(typeof dec === 'string' && dec.length > 0, `Empty PAN decryption on response ${row.id}`);
              panEncryptedVerified++;
            } else {
              panLegacyPlaintext++;
            }
          } else if (aadhaarIds.has(fid)) {
            if (isEncryptedEnvelope(val)) {
              const dec = decryptValue(val);
              assert(typeof dec === 'string' && dec.length > 0, `Empty Aadhaar decryption on response ${row.id}`);
              aadhaarEncryptedVerified++;
            } else {
              aadhaarLegacyPlaintext++;
            }
          }

          const url =
            typeof val === 'object' && val.url
              ? val.url
              : typeof val === 'string' && val.startsWith('/uploads/')
              ? val
              : null;
          if (url && url.startsWith('/uploads/')) {
            uploadRefsTotal++;
            const restoredFile = path.join(restoredUploadsDir, path.basename(url));
            if (fs.existsSync(restoredFile)) {
              uploadRefsRestored++;
            }
          }
        }
      }

      assert.strictEqual(uploadRefsRestored, uploadRefsTotal, 'Some upload DB references missing from restored uploads/');

      console.log('=== Isolated Recovery Verification PASSED ===');
      console.log(
        JSON.stringify(
          {
            snapshotTested: manifest.snapshotName,
            isolatedSandbox: tempRoot,
            integrityCheck: integrity.integrity_check,
            tableCounts,
            referentialIntegrity: {
              orphanForms: orphanForms.cnt,
              orphanFields: orphanFields.cnt,
              orphanResponses: orphanResponses.cnt,
              orphanUsages: orphanUsages.cnt,
              orphanSubs: orphanSubs.cnt,
              orphanPayments: orphanPayments.cnt,
            },
            sensitiveDecryption: {
              panEncryptedVerified,
              panLegacyPlaintext,
              aadhaarEncryptedVerified,
              aadhaarLegacyPlaintext,
            },
            uploadReferences: {
              totalReferencedInResponses: uploadRefsTotal,
              foundInRestoredUploads: uploadRefsRestored,
            },
          },
          null,
          2
        )
      );
    } finally {
      await new Promise((resolve) => db.close(resolve));
    }
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}

verifyIsolatedRecovery(process.argv[2]).catch((err) => {
  console.error('Isolated recovery verification FAILED:', err.message);
  process.exit(1);
});
