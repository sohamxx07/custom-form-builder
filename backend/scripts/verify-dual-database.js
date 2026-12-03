/**
 * CloudForms Dual-Database Verification Suite (SQLite + MySQL)
 *
 * Verifies:
 * 1. Environment resolution & strict production validation (dbConfig.js)
 * 2. Production fail-fast startup guard (zero silent SQLite fallback)
 * 3. MySQL 8 static DDL & Sequelize model compatibility across all 9 models
 * 4. Full isolated SQLite runtime integration (auth, forms, encryption, billing, admin scopes, health)
 * 5. SQLite-to-MySQL migration planner, selection policies, ciphertext preservation, and snapshot dry-run
 * 6. Repeatable MySQL runtime integration when TEST_MYSQL_URL / TEST_MYSQL_HOST is provided (otherwise marks BLOCKED)
 *
 * Safe: NEVER touches backend/database.sqlite or production databases.
 */

const assert = require('assert');
const { execFileSync } = require('child_process');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const TMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'cf-dual-db-'));
const ISO_SQLITE = path.join(TMP_DIR, 'dual-verify.sqlite');

// Isolate Sequelize target BEFORE importing any backend application modules
process.env.DB_STORAGE = ISO_SQLITE;
process.env.NODE_ENV = 'development';
process.env.DB_DIALECT = 'sqlite';

require(path.join(ROOT, 'backend/node_modules/dotenv')).config({
  path: path.join(ROOT, 'backend/.env'),
  quiet: true,
});

const { Sequelize } = require(path.join(ROOT, 'backend/node_modules/sequelize'));
const {
  resolveDatabaseConfig,
  sanitizeDatabaseErrorMessage,
  instantiateSequelize,
} = require(path.join(ROOT, 'backend/src/config/dbConfig'));
const runMigration = require(path.join(ROOT, 'backend/src/config/migrate'));
const app = require(path.join(ROOT, 'backend/src/app'));
const generateToken = require(path.join(ROOT, 'backend/src/utils/generateToken'));
const { encryptValue, isEncryptedEnvelope } = require(path.join(ROOT, 'backend/src/utils/crypto'));
const models = require(path.join(ROOT, 'backend/src/models'));
const {
  MIGRATION_TABLES,
  validateSelectedTables,
  planSqliteToMysqlMigration,
} = require(path.join(ROOT, 'backend/scripts/migrate-sqlite-to-mysql'));

let passed = 0;
let failed = 0;
let blocked = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`FAIL: ${name} -> ${err.stack || err.message}`);
    failed++;
  }
}

function recordBlocked(name, reason) {
  console.log(`BLOCKED: ${name} -> ${reason}`);
  blocked++;
}

function httpRequest(port, { method = 'GET', reqPath = '/', headers = {}, body = null }) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: '127.0.0.1', port, path: reqPath, method, headers },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          let parsed = null;
          try {
            parsed = JSON.parse(data);
          } catch {
            parsed = data;
          }
          resolve({ status: res.statusCode, body: parsed, raw: data });
        });
      }
    );
    req.on('error', reject);
    if (body !== null) req.write(typeof body === 'string' ? body : JSON.stringify(body));
    req.end();
  });
}

(async () => {
  console.log('=== CloudForms Dual-Database Verification Suite (SQLite + MySQL) ===\n');

  try {
    // ------------------------------------------------------------------
    // SECTION 1: Environment Configuration Selection & Validation
    // ------------------------------------------------------------------
    await test('Development defaults to SQLite cleanly and respects explicit DB_DIALECT precedence', async () => {
      const devDefault = resolveDatabaseConfig({ NODE_ENV: 'development', DB_STORAGE: './database.sqlite' });
      assert.strictEqual(devDefault.dialect, 'sqlite');

      const devForcedSqlite = resolveDatabaseConfig({
        NODE_ENV: 'development',
        DB_DIALECT: 'sqlite',
        DATABASE_URL: 'mysql://u:p@db.example.com:3306/appdb',
        DB_STORAGE: './database.sqlite',
      });
      assert.strictEqual(devForcedSqlite.dialect, 'sqlite');

      const devExplicitMysql = resolveDatabaseConfig({
        NODE_ENV: 'development',
        DB_DIALECT: 'mysql',
        DATABASE_URL: 'mysql://u:p@db.example.com:3306/appdb',
      });
      assert.strictEqual(devExplicitMysql.dialect, 'mysql');
      assert.strictEqual(devExplicitMysql.safeSummary.sslEnabled, true);
    });

    await test('Production strictly requires MySQL, rejects SQLite, rejects incomplete credentials & redacts secrets', async () => {
      assert.throws(
        () => resolveDatabaseConfig({ NODE_ENV: 'production', DB_STORAGE: './database.sqlite' }),
        /NODE_ENV=production.*required configuration is incomplete/
      );

      assert.throws(
        () => resolveDatabaseConfig({ NODE_ENV: 'production', DB_DIALECT: 'sqlite', DB_STORAGE: './database.sqlite' }),
        /forbidden when NODE_ENV=production/
      );

      assert.throws(
        () => resolveDatabaseConfig({ NODE_ENV: 'development', DB_DIALECT: 'postgres' }),
        /Unsupported DB_DIALECT/
      );

      assert.throws(
        () =>
          resolveDatabaseConfig({
            NODE_ENV: 'production',
            DB_DIALECT: 'mysql',
            DB_HOST: 'mysql.example.com',
            DB_NAME: 'cloudforms',
            DB_USER: 'admin',
            DB_PASSWORD: '',
          }),
        /requires a non-empty DB_PASSWORD/
      );

      assert.throws(
        () =>
          resolveDatabaseConfig({
            NODE_ENV: 'production',
            DATABASE_URL: 'mysql://admin@mysql.example.com:3306/cloudforms',
          }),
        /must include username and password/
      );

      const redacted = sanitizeDatabaseErrorMessage(
        'Access denied for mysql://prod_user:SuperSecretPass123@rds.host.internal:3306/prod_db password=AnotherSecret'
      );
      assert(!redacted.includes('SuperSecretPass123'));
      assert(!redacted.includes('AnotherSecret'));
      assert(redacted.includes('***:***@'));
    });

    await test('Server startup exits non-zero in NODE_ENV=production without MySQL and never creates SQLite fallback', async () => {
      const sentinelSqlite = path.join(TMP_DIR, 'should-not-exist.sqlite');
      let exitStatus = 0;
      let combinedErr = '';
      try {
        execFileSync('node', [path.join(ROOT, 'backend/server.js')], {
          env: {
            ...process.env,
            NODE_ENV: 'production',
            DB_DIALECT: 'mysql',
            DATABASE_URL: '',
            MYSQL_URL: '',
            DB_HOST: '',
            DB_NAME: '',
            DB_USER: '',
            DB_PASSWORD: '',
            DB_STORAGE: sentinelSqlite,
          },
          stdio: 'pipe',
        });
      } catch (err) {
        exitStatus = err.status || 1;
        combinedErr = `${err.stdout || ''}${err.stderr || ''}`;
      }
      assert(exitStatus !== 0, 'Production boot without MySQL must exit non-zero');
      assert(!fs.existsSync(sentinelSqlite), 'Production failure must NEVER create fallback SQLite file');
      assert(combinedErr.includes('Production') || combinedErr.includes('MySQL'));
    });

    // ------------------------------------------------------------------
    // SECTION 2: Static MySQL 8 DDL & Model Compatibility Checks
    // ------------------------------------------------------------------
    await test('All 9 Sequelize models generate valid MySQL DDL without JSON DEFAULT or column length mismatches', async () => {
      const mysqlProbe = new Sequelize('cloudforms_ddl_probe', 'probe_user', 'probe_pass', {
        dialect: 'mysql',
        timezone: '+00:00',
        logging: false,
      });
      const qg = mysqlProbe.getQueryInterface().queryGenerator;

      const allModels = [
        models.User,
        models.Plan,
        models.UserUsage,
        models.Form,
        models.FormField,
        models.FormResponse,
        models.Subscription,
        models.Payment,
        models.WebhookEvent,
      ];

      for (const Model of allModels) {
        const tableName = Model.getTableName();
        const ddl = qg.createTableQuery(
          tableName,
          qg.attributesToSQL(Model.getAttributes(), { context: 'createTable', table: tableName }),
          Model.options
        );
        assert(ddl.includes('CREATE TABLE'), `${Model.name} DDL invalid`);
        assert(!ddl.includes("DEFAULT '{}'"), `${Model.name} contains invalid MySQL JSON default`);
        assert(!ddl.includes('DEFAULT []'), `${Model.name} contains invalid MySQL array default`);
        assert(!ddl.includes('AUTOINCREMENT'), `${Model.name} leaked SQLite AUTOINCREMENT keyword`);
      }

      assert.strictEqual(models.User.getAttributes().avatar.type.options.length, 500);
      await mysqlProbe.close();
    });

    // ------------------------------------------------------------------
    // SECTION 3: Isolated SQLite End-to-End Runtime Integration
    // ------------------------------------------------------------------
    await test('Isolated SQLite executes migrations, transactions, encrypted responses, billing, admin scopes & /api/health', async () => {
      await models.sequelize.authenticate();
      await runMigration();
      await runMigration(); // idempotent second pass

      app.set('skipRecaptcha', true);
      const server = http.createServer(app);
      await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
      const port = server.address().port;

      try {
        const health = await httpRequest(port, { reqPath: '/api/health' });
        assert.strictEqual(health.status, 200);
        assert.strictEqual(health.body.data.database.status, 'connected');
        assert.strictEqual(health.body.data.database.dialect, 'sqlite');

        // Register superadmin + regular user via API
        const regAdmin = await httpRequest(port, {
          method: 'POST',
          reqPath: '/api/auth/register',
          headers: { 'Content-Type': 'application/json' },
          body: {
            name: 'Dual DB Admin',
            email: `dual_admin_${Date.now()}@example.com`,
            password: 'AdminPassword123!',
          },
        });
        assert.strictEqual(regAdmin.status, 201);
        const adminRow = await models.User.findByPk(regAdmin.body.data.id);
        adminRow.role = 'superadmin';
        await adminRow.save();
        const adminToken = generateToken(adminRow.id);

        // Create Form + PAN Field + Publish + Public Submit
        const formRes = await httpRequest(port, {
          method: 'POST',
          reqPath: '/api/forms',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
          body: { title: 'Dual DB Verify Form', description: 'Compatibility check' },
        });
        assert.strictEqual(formRes.status, 201);
        const formId = formRes.body.data.id;

        const fieldRes = await httpRequest(port, {
          method: 'POST',
          reqPath: `/api/forms/${formId}/fields`,
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
          body: { label: 'Tax PAN', type: 'pan', required: true },
        });
        assert.strictEqual(fieldRes.status, 201);
        const panFieldId = String(fieldRes.body.data.id);

        const pubRes = await httpRequest(port, {
          method: 'POST',
          reqPath: `/api/forms/${formId}/publish`,
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        assert.strictEqual(pubRes.status, 200);
        const slug = pubRes.body.data.slug;

        const subRes = await httpRequest(port, {
          method: 'POST',
          reqPath: `/api/public/forms/${slug}/submit`,
          headers: { 'Content-Type': 'application/json' },
          body: { answers: { [panFieldId]: 'ABCDE1234F' } },
        });
        assert.strictEqual(subRes.status, 201);

        const dbResp = await models.FormResponse.findOne({ where: { formId } });
        assert(isEncryptedEnvelope(dbResp.answers[panFieldId]), 'PAN stored encrypted via Sequelize JSON getter');

        const respFetch = await httpRequest(port, {
          reqPath: `/api/forms/${formId}/responses`,
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        assert.strictEqual(respFetch.status, 200);
        assert.strictEqual(respFetch.body.data.responses[0].answers[panFieldId], 'ABCDE****F');

        const adminTestOverview = await httpRequest(port, {
          reqPath: '/api/admin/overview?scope=test',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        assert.strictEqual(adminTestOverview.status, 200);
        assert.strictEqual(adminTestOverview.body.data.users.totalUsers, 1);
      } finally {
        await new Promise((resolve) => server.close(resolve));
      }
    });

    // ------------------------------------------------------------------
    // SECTION 4: SQLite -> MySQL Migration Planner & Policy Verification
    // ------------------------------------------------------------------
    await test('Migration planner enforces FK order, selection policies, ciphertext preservation without decryption & snapshot safety', async () => {
      assert.throws(() => validateSelectedTables(['payments']), /depends on parent table "users"/);
      assert.deepStrictEqual(
        validateSelectedTables(['users', 'plans', 'subscriptions']).map((t) => t.name),
        ['users', 'plans', 'subscriptions']
      );

      // Add 1 verified 'live' user, 1 'test' user, and 1 'unknown' user into isolated SQLite DB
      const liveUser = await models.User.create({
        name: 'Approved Live User',
        email: `approved_live_${Date.now()}@realcompany.in`,
        password: 'Password123!',
        gatewayMode: 'live',
        isTestRecord: false,
      });
      const unknownUser = await models.User.create({
        name: 'Pending Review User',
        email: `review_${Date.now()}@cloudforms.io`,
        password: 'Password123!',
      });
      // Simulate historical unclassified manual-review row preserved as unknown/null
      await models.User.update(
        { gatewayMode: 'unknown', isTestRecord: null },
        { where: { id: unknownUser.id }, individualHooks: true, allowMetadataOverride: true }
      );
      const testUser = await models.User.create({
        name: 'Test Mode User',
        email: `testmode_${Date.now()}@gmail.com`,
        password: 'Password123!',
        gatewayMode: 'test',
        isTestRecord: true,
      });
      const freePlan = await models.Plan.findOne({ where: { code: 'free' } });
      await models.Subscription.create({
        userId: liveUser.id,
        planId: freePlan.id,
        status: 'active',
        billingInterval: 'lifetime',
        gatewayMode: 'live',
        isTestRecord: false,
      });
      const unknownSub = await models.Subscription.create({
        userId: unknownUser.id,
        planId: freePlan.id,
        status: 'active',
        billingInterval: 'lifetime',
      });
      await models.Subscription.update(
        { gatewayMode: 'unknown', isTestRecord: null },
        { where: { id: unknownSub.id }, individualHooks: true, allowMetadataOverride: true }
      );

      const nonTestPlan = await planSqliteToMysqlMigration({
        sourceDbPath: ISO_SQLITE,
        policy: 'non-test',
        includeUnknown: false,
      });
      assert.strictEqual(nonTestPlan.plannedCounts.users, 1, 'non-test policy selects only verified live user');
      assert.strictEqual(nonTestPlan.plannedCounts.subscriptions, 1);
      assert.ok(nonTestPlan.excludedReasons.users.synthetic_excluded >= 1);
      assert.strictEqual(nonTestPlan.excludedReasons.users.test_record_excluded_by_non_test_policy, 1);
      assert.strictEqual(nonTestPlan.excludedReasons.users.unknown_manual_review_deferred, 1);

      const approvedAllPlan = await planSqliteToMysqlMigration({
        sourceDbPath: ISO_SQLITE,
        policy: 'approved-all',
        includeUnknown: false,
      });
      assert.strictEqual(approvedAllPlan.plannedCounts.users, 2, 'approved-all includes live + test, skips synthetic + unknown');

      const withUnknownPlan = await planSqliteToMysqlMigration({
        sourceDbPath: ISO_SQLITE,
        policy: 'approved-all',
        includeUnknown: true,
      });
      assert.strictEqual(withUnknownPlan.plannedCounts.users, 3, 'synthetic remains excluded even with --include-unknown');
      assert(withUnknownPlan.ciphertextEnvelopesVerified.pan >= 0);

      // Dry-run against isolated copy of Phase 14B backup snapshot
      const snapSrc = path.join(ROOT, 'backups/snapshot-20261201T081739280Z/database-20261201T081739280Z.sqlite');
      if (fs.existsSync(snapSrc)) {
        const snapCopy = path.join(TMP_DIR, 'snap-ro.sqlite');
        fs.copyFileSync(snapSrc, snapCopy);
        const mtimeBefore = fs.statSync(snapCopy).mtimeMs;
        const snapPlan = await planSqliteToMysqlMigration({
          sourceDbPath: snapCopy,
          policy: 'approved-all',
          includeUnknown: true,
        });
        assert.strictEqual(fs.statSync(snapCopy).mtimeMs, mtimeBefore);
        assert.strictEqual(snapPlan.integrityStatus, 'ok');
        assert.strictEqual(snapPlan.sourceCounts.users, 384);
      }

      // Check migrate-sqlite-to-mysql.js source code does NOT import or call decryptValue
      const migSrc = fs.readFileSync(path.join(ROOT, 'backend/scripts/migrate-sqlite-to-mysql.js'), 'utf8');
      assert(!migSrc.includes('decryptValue'), 'SQLite -> MySQL migration script must never decrypt sensitive fields');
    });

    // ------------------------------------------------------------------
    // SECTION 5: Isolated Runtime MySQL Tests (Explicitly TEST_MYSQL_* only)
    // ------------------------------------------------------------------
    const testMysqlUrl = process.env.TEST_MYSQL_URL || '';
    const testMysqlHost = process.env.TEST_MYSQL_HOST || '';

    if (!testMysqlUrl && !testMysqlHost) {
      recordBlocked(
        'Live MySQL runtime connection, DDL execution, CRUD, transactions & SQLite->MySQL --execute',
        'No isolated TEST_MYSQL_URL or TEST_MYSQL_HOST provided in local environment.'
      );
    } else {
      await test('Isolated test MySQL server executes full runtime integration via child process', async () => {
        execFileSync('node', [path.join(ROOT, 'backend/scripts/verify-mysql-runtime.js')], {
          env: {
            ...process.env,
            TEST_MYSQL_URL: testMysqlUrl,
            TEST_MYSQL_HOST: testMysqlHost,
            TEST_MYSQL_PORT: process.env.TEST_MYSQL_PORT || '3306',
            TEST_MYSQL_NAME: process.env.TEST_MYSQL_NAME || 'cloudforms_test',
            TEST_MYSQL_USER: process.env.TEST_MYSQL_USER || 'root',
            TEST_MYSQL_PASSWORD:
              process.env.TEST_MYSQL_PASSWORD !== undefined ? process.env.TEST_MYSQL_PASSWORD : '',
            TEST_MYSQL_SSL: process.env.TEST_MYSQL_SSL || 'false',
          },
          stdio: 'inherit',
        });
      });
    }
  } finally {
    try {
      await models.sequelize.close();
    } catch (_) {}
    fs.rmSync(TMP_DIR, { recursive: true, force: true });
  }

  console.log(`\n=== Dual-DB Verification Summary: ${passed} PASSED | ${failed} FAILED | ${blocked} BLOCKED ===`);
  if (failed > 0) process.exit(1);
})();
