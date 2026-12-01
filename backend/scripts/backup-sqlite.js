const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
require(path.join(ROOT, 'backend/node_modules/dotenv')).config({
  path: path.join(ROOT, 'backend/.env'),
  quiet: true,
});
const sqlite3 = require(path.join(ROOT, 'backend/node_modules/sqlite3'));

const TABLE_NAMES = [
  'users',
  'forms',
  'form_fields',
  'form_responses',
  'subscriptions',
  'payments',
  'webhook_events',
  'user_usages',
  'plans',
];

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

function sqliteRun(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

function formatUtcTimestamp(date = new Date()) {
  const pad = (n, len = 2) => String(n).padStart(len, '0');
  return [
    date.getUTCFullYear(),
    pad(date.getUTCMonth() + 1),
    pad(date.getUTCDate()),
    'T',
    pad(date.getUTCHours()),
    pad(date.getUTCMinutes()),
    pad(date.getUTCSeconds()),
    pad(date.getUTCMilliseconds(), 3),
    'Z',
  ].join('');
}

async function createBackup() {
  const sourceDbPath = process.env.DB_STORAGE
    ? path.resolve(ROOT, 'backend', process.env.DB_STORAGE)
    : path.join(ROOT, 'backend/database.sqlite');
  const sourceUploadsDir = process.env.UPLOADS_DIR
    ? path.resolve(process.env.UPLOADS_DIR)
    : path.join(ROOT, 'backend/uploads');

  if (!fs.existsSync(sourceDbPath)) {
    throw new Error(`Source SQLite database not found at ${sourceDbPath}`);
  }

  const backupsRoot = path.join(ROOT, 'backups');
  fs.mkdirSync(backupsRoot, { recursive: true });

  const stamp = formatUtcTimestamp();
  const backupDir = path.join(backupsRoot, `snapshot-${stamp}`);
  if (fs.existsSync(backupDir)) {
    throw new Error(`Refusing to overwrite existing backup directory: ${backupDir}`);
  }
  fs.mkdirSync(backupDir, { recursive: false });

  const backupDbPath = path.join(backupDir, `database-${stamp}.sqlite`);
  const backupUploadsDir = path.join(backupDir, 'uploads');
  fs.mkdirSync(backupUploadsDir, { recursive: true });

  // Use SQLite native VACUUM INTO for a consistent atomic snapshot without mutating the source
  const sourceDb = new sqlite3.Database(sourceDbPath, sqlite3.OPEN_READONLY);
  const counts = {};
  try {
    const escapedDest = backupDbPath.replace(/'/g, "''");
    await sqliteRun(sourceDb, `VACUUM INTO '${escapedDest}';`);
    for (const table of TABLE_NAMES) {
      const row = await sqliteGet(sourceDb, `SELECT COUNT(*) AS cnt FROM "${table}";`);
      counts[table] = row?.cnt ?? 0;
    }
  } finally {
    await new Promise((resolve) => sourceDb.close(resolve));
  }

  // Verify the newly created backup file with PRAGMA integrity_check
  const verifyDb = new sqlite3.Database(backupDbPath, sqlite3.OPEN_READONLY);
  let integrityResult = 'failed';
  try {
    const res = await sqliteGet(verifyDb, 'PRAGMA integrity_check;');
    integrityResult = res?.integrity_check || 'unknown';
    if (integrityResult !== 'ok') {
      throw new Error(`Backup SQLite integrity_check failed: ${integrityResult}`);
    }
  } finally {
    await new Promise((resolve) => verifyDb.close(resolve));
  }

  const dbSha256 = await sha256File(backupDbPath);
  const dbSizeBytes = fs.statSync(backupDbPath).size;

  // Back up uploaded files preserving filenames
  const uploadedFiles = [];
  let totalUploadBytes = 0;
  if (fs.existsSync(sourceUploadsDir)) {
    for (const entry of fs.readdirSync(sourceUploadsDir)) {
      const srcFile = path.join(sourceUploadsDir, entry);
      const stat = fs.statSync(srcFile);
      if (!stat.isFile()) continue;
      const destFile = path.join(backupUploadsDir, entry);
      fs.copyFileSync(srcFile, destFile, fs.constants.COPYFILE_EXCL);
      const fileHash = await sha256File(destFile);
      uploadedFiles.push({
        filename: entry,
        sizeBytes: stat.size,
        sha256: fileHash,
      });
      totalUploadBytes += stat.size;
    }
  }

  const manifest = {
    createdAtUtc: new Date().toISOString(),
    snapshotName: `snapshot-${stamp}`,
    database: {
      filename: path.basename(backupDbPath),
      sizeBytes: dbSizeBytes,
      sha256: dbSha256,
      integrityCheck: integrityResult,
      tableCounts: counts,
    },
    uploads: {
      fileCount: uploadedFiles.length,
      totalBytes: totalUploadBytes,
      files: uploadedFiles,
    },
  };

  const manifestPath = path.join(backupDir, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), { flag: 'wx' });

  console.log('Backup created and verified successfully:');
  console.log(JSON.stringify(manifest, null, 2));
}

createBackup().catch((err) => {
  console.error('Backup failed:', err.message);
  process.exit(1);
});
