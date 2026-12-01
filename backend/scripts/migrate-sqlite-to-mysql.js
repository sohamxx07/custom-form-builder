/**
 * Repeatable SQLite -> Managed MySQL 8 Data Migration Tool
 *
 * Defaults safely to --dry-run (reads SQLite/snapshot only and prints verified compatibility plan).
 * Pass --execute with DATABASE_URL (or MYSQL_URL / DB_HOST) configured to perform the live MySQL migration.
 * Never prints secrets, decrypted PAN/Aadhaar values, or PII, and never drops/overwrites populated MySQL tables.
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
const { isEncryptedEnvelope, decryptValue } = require(path.join(ROOT, 'backend/src/utils/crypto'));

// Ordered strict FK dependency sequence
const MIGRATION_TABLES = [
  { name: 'users', jsonCols: [], dateCols: ['createdAt', 'updatedAt'] },
  { name: 'plans', jsonCols: ['features'], dateCols: ['createdAt', 'updatedAt'] },
  { name: 'user_usages', jsonCols: [], dateCols: ['lastFormCreatedAt', 'createdAt', 'updatedAt'] },
  { name: 'forms', jsonCols: ['theme'], dateCols: ['publishedAt', 'createdAt', 'updatedAt'] },
  { name: 'form_fields', jsonCols: ['options'], dateCols: ['createdAt', 'updatedAt'] },
  { name: 'form_responses', jsonCols: ['answers'], dateCols: ['createdAt', 'updatedAt'] },
  {
    name: 'subscriptions',
    jsonCols: ['metadata'],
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
  { name: 'payments', jsonCols: [], dateCols: ['capturedAt', 'createdAt', 'updatedAt'] },
  { name: 'webhook_events', jsonCols: ['payload'], dateCols: ['createdAt', 'updatedAt'] },
];

function normalizeMysqlDate(val) {
  if (val === null || val === undefined || val === '') return null;
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) throw new Error(`Invalid Date instance`);
    return val;
  }
  let str = String(val).trim();
  // Convert Sequelize SQLite "YYYY-MM-DD HH:mm:ss.SSS +00:00" to strict ISO UTC
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)? \+00:00$/.test(str)) {
    str = str.replace(' ', 'T').replace(' +00:00', 'Z');
  }
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) {
    throw new Error(`Unparseable datetime value encountered during migration`);
  }
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

function parseArgs(argv) {
  const execute = argv.includes('--execute');
  const sourceArg = argv.find((a) => a.startsWith('--source='));
  const uploadsArg = argv.find((a) => a.startsWith('--uploads='));
  return {
    execute,
    sourcePath: sourceArg ? path.resolve(sourceArg.slice('--source='.length)) : null,
    uploadsPath: uploadsArg ? path.resolve(uploadsArg.slice('--uploads='.length)) : null,
  };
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

function createTargetMysqlSequelize() {
  const connUrl = process.env.DATABASE_URL || process.env.MYSQL_URL;
  const sslEnabled = process.env.DB_SSL !== 'false';
  if (connUrl) {
    return new Sequelize(connUrl, {
      dialect: 'mysql',
      logging: false,
      dialectOptions: sslEnabled ? { ssl: { require: true, rejectUnauthorized: false } } : {},
    });
  }
  if (process.env.DB_HOST && process.env.DB_NAME && process.env.DB_USER) {
    return new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASSWORD || '', {
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      dialect: 'mysql',
      logging: false,
      dialectOptions: process.env.DB_SSL === 'true' ? { ssl: { require: true, rejectUnauthorized: false } } : {},
    });
  }
  return null;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const defaults = resolveDefaultSource();
  const sourceDbPath = args.sourcePath || defaults.dbPath;
  const sourceUploadsDir = args.uploadsPath || defaults.uploadsDir;

  if (!fs.existsSync(sourceDbPath)) {
    throw new Error(`Source SQLite database not found: ${sourceDbPath}`);
  }

  const sdb = new sqlite3.Database(sourceDbPath, sqlite3.OPEN_READONLY);
  const loadedData = {};
  const summaryCounts = {};

  try {
    const integrity = await sqliteGet(sdb, 'PRAGMA integrity_check;');
    assert.strictEqual(integrity?.integrity_check, 'ok', 'Source SQLite integrity_check failed');

    for (const t of MIGRATION_TABLES) {
      const rows = await sqliteAll(sdb, `SELECT * FROM "${t.name}" ORDER BY id ASC;`);
      loadedData[t.name] = rows;
      summaryCounts[t.name] = rows.length;

      // Validate JSON and DATETIME fields convert cleanly prior to MySQL insert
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

    // Validate referential completeness, sensitive decryption readiness, and upload filenames
    const userIds = new Set(loadedData.users.map((u) => u.id));
    const formIds = new Set(loadedData.forms.map((f) => f.id));
    const planIds = new Set(loadedData.plans.map((p) => p.id));
    const subIds = new Set(loadedData.subscriptions.map((s) => s.id));

    for (const f of loadedData.forms) assert(userIds.has(f.userId), `Form ${f.id} references missing userId`);
    for (const ff of loadedData.form_fields) assert(formIds.has(ff.formId), `FormField ${ff.id} references missing formId`);
    for (const fr of loadedData.form_responses) assert(formIds.has(fr.formId), `FormResponse ${fr.id} references missing formId`);
    for (const uu of loadedData.user_usages) assert(userIds.has(uu.userId), `UserUsage ${uu.id} references missing userId`);
    for (const s of loadedData.subscriptions) {
      assert(userIds.has(s.userId), `Subscription ${s.id} missing userId`);
      assert(planIds.has(s.planId), `Subscription ${s.id} missing planId`);
    }
    for (const p of loadedData.payments) {
      assert(userIds.has(p.userId), `Payment ${p.id} missing userId`);
      if (p.subscriptionId !== null) assert(subIds.has(p.subscriptionId), `Payment ${p.id} missing subscriptionId`);
    }

    const panFieldIds = new Set(loadedData.form_fields.filter((f) => f.type === 'pan').map((f) => String(f.id)));
    const aadhaarFieldIds = new Set(loadedData.form_fields.filter((f) => f.type === 'aadhaar').map((f) => String(f.id)));

    let encryptedPanVerified = 0;
    let encryptedAadhaarVerified = 0;
    let uploadRefsChecked = 0;
    let uploadRefsFound = 0;

    for (const resp of loadedData.form_responses) {
      const answers = typeof resp.answers === 'string' ? JSON.parse(resp.answers) : resp.answers || {};
      for (const [fid, val] of Object.entries(answers)) {
        if (val === null || val === undefined || val === '') continue;
        if (panFieldIds.has(fid) && isEncryptedEnvelope(val)) {
          const dec = decryptValue(val);
          assert(typeof dec === 'string' && dec.length > 0);
          encryptedPanVerified++;
        }
        if (aadhaarFieldIds.has(fid) && isEncryptedEnvelope(val)) {
          const dec = decryptValue(val);
          assert(typeof dec === 'string' && dec.length > 0);
          encryptedAadhaarVerified++;
        }
        const url = typeof val === 'object' && val.url ? val.url : typeof val === 'string' && val.startsWith('/uploads/') ? val : null;
        if (url && url.startsWith('/uploads/')) {
          uploadRefsChecked++;
          if (fs.existsSync(path.join(sourceUploadsDir, path.basename(url)))) {
            uploadRefsFound++;
          }
        }
      }
    }

    if (!args.execute) {
      console.log('=== SQLite -> MySQL Migration Dry-Run PASSED ===');
      console.log(
        JSON.stringify(
          {
            mode: 'DRY_RUN',
            sourceSnapshot: defaults.snapshotName,
            integrityCheck: integrity.integrity_check,
            dependencyOrder: MIGRATION_TABLES.map((t) => t.name),
            tableCounts: summaryCounts,
            sensitiveEnvelopesVerified: { pan: encryptedPanVerified, aadhaar: encryptedAadhaarVerified },
            uploadReferences: { checked: uploadRefsChecked, present: uploadRefsFound },
            mysqlTargetConfigured: Boolean(process.env.DATABASE_URL || process.env.MYSQL_URL || process.env.DB_HOST),
          },
          null,
          2
        )
      );
      return;
    }

    // Live MySQL Execution Mode (--execute)
    const mysqlSeq = createTargetMysqlSequelize();
    if (!mysqlSeq) {
      throw new Error('Cannot execute MySQL migration: DATABASE_URL / MYSQL_URL / DB_HOST not configured.');
    }

    await mysqlSeq.authenticate();
    // Point model registry to target MySQL cleanly without touching global config/db cache elsewhere
    const dbConfigPath = require.resolve(path.join(ROOT, 'backend/src/config/db'));
    require.cache[dbConfigPath] = { id: dbConfigPath, filename: dbConfigPath, loaded: true, exports: mysqlSeq };
    const models = require(path.join(ROOT, 'backend/src/models'));
    await mysqlSeq.sync();

    // Safety guard: refuse to overwrite non-empty production user/form/response tables
    for (const checkTable of ['users', 'forms', 'form_fields', 'form_responses', 'subscriptions', 'payments', 'webhook_events', 'user_usages']) {
      const [[existing]] = await mysqlSeq.query(`SELECT COUNT(*) AS cnt FROM \`${checkTable}\`;`);
      if (Number(existing.cnt) > 0) {
        throw new Error(`Refusing migration: target MySQL table "${checkTable}" is non-empty (${existing.cnt} rows).`);
      }
    }

    const tx = await mysqlSeq.transaction();
    try {
      await mysqlSeq.query('SET FOREIGN_KEY_CHECKS = 0;', { transaction: tx });
      // Clear default seeded plans if empty database was just synced so preserved plan IDs insert cleanly
      await mysqlSeq.query('DELETE FROM `plans`;', { transaction: tx });

      for (const t of MIGRATION_TABLES) {
        const rows = loadedData[t.name];
        if (!rows || rows.length === 0) continue;

        const cols = Object.keys(rows[0]);
        const colSql = cols.map((c) => `\`${c}\``).join(', ');
        const placeholders = cols.map(() => '?').join(', ');
        const insertSql = `INSERT INTO \`${t.name}\` (${colSql}) VALUES (${placeholders})`;

        let maxId = 0;
        for (const row of rows) {
          if (typeof row.id === 'number' && row.id > maxId) maxId = row.id;
          const values = cols.map((c) => {
            const v = row[c];
            if (v === undefined) return null;
            if (t.dateCols.includes(c)) {
              return normalizeMysqlDate(v);
            }
            if (t.jsonCols.includes(c) && v !== null && typeof v !== 'string') {
              return JSON.stringify(v);
            }
            return v;
          });
          await mysqlSeq.query(insertSql, { replacements: values, transaction: tx });
        }

        await mysqlSeq.query(`ALTER TABLE \`${t.name}\` AUTO_INCREMENT = ${maxId + 1};`, { transaction: tx });
      }

      await mysqlSeq.query('SET FOREIGN_KEY_CHECKS = 1;', { transaction: tx });
      await tx.commit();
    } catch (err) {
      await tx.rollback();
      throw err;
    }

    // Post-migration verification
    const targetCounts = {};
    for (const t of MIGRATION_TABLES) {
      const [[row]] = await mysqlSeq.query(`SELECT COUNT(*) AS cnt FROM \`${t.name}\`;`);
      assert.strictEqual(Number(row.cnt), summaryCounts[t.name], `MySQL row count mismatch on ${t.name}`);
      targetCounts[t.name] = Number(row.cnt);
    }

    // Sample decryption verification from live MySQL rows
    const migratedResponses = await models.FormResponse.findAll({ attributes: ['id', 'answers'], raw: true });
    let mysqlPanDecrypted = 0;
    for (const mr of migratedResponses) {
      const ans = typeof mr.answers === 'string' ? JSON.parse(mr.answers) : mr.answers || {};
      for (const [fid, val] of Object.entries(ans)) {
        if (panFieldIds.has(fid) && isEncryptedEnvelope(val)) {
          const dec = decryptValue(val);
          assert(typeof dec === 'string' && dec.length > 0);
          mysqlPanDecrypted++;
        }
      }
    }

    console.log('=== SQLite -> MySQL Live Migration VERIFIED ===');
    console.log(JSON.stringify({ targetCounts, mysqlPanDecrypted }, null, 2));
    await mysqlSeq.close();
  } finally {
    await new Promise((resolve) => sdb.close(resolve));
  }
}

main().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
