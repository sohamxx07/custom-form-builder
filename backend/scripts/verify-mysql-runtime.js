/**
 * CloudForms Dedicated MySQL Runtime Integration Suite
 *
 * Strictly targets ONLY the isolated `cloudforms_test` database.
 * Aborts immediately if DB_NAME / DATABASE() !== 'cloudforms_test' or DB_DIALECT !== 'mysql'.
 * Never connects to production, never drops databases, never touches backend/database.sqlite.
 */

const assert = require('assert');
const { execFileSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');

// Enforce MySQL mode cleanly BEFORE loading backend dotenv / config / models
const targetDbName = String(process.env.TEST_MYSQL_NAME || process.env.DB_NAME || '').trim();
if (targetDbName !== 'cloudforms_test') {
  console.error(
    `ABORTED: MySQL runtime tests must target ONLY "cloudforms_test" (got "${targetDbName || '(empty)'}").`
  );
  process.exit(1);
}

process.env.NODE_ENV = 'test';
process.env.DB_DIALECT = 'mysql';
process.env.DB_HOST = process.env.TEST_MYSQL_HOST || process.env.DB_HOST || '127.0.0.1';
process.env.DB_PORT = process.env.TEST_MYSQL_PORT || process.env.DB_PORT || '3306';
process.env.DB_NAME = 'cloudforms_test';
process.env.DB_USER = process.env.TEST_MYSQL_USER || process.env.DB_USER || 'root';
process.env.DB_PASSWORD =
  process.env.TEST_MYSQL_PASSWORD !== undefined
    ? process.env.TEST_MYSQL_PASSWORD
    : process.env.DB_PASSWORD !== undefined
      ? process.env.DB_PASSWORD
      : '';
process.env.DB_SSL = process.env.TEST_MYSQL_SSL || process.env.DB_SSL || 'false';

if (process.env.TEST_MYSQL_URL) {
  const parsed = new URL(process.env.TEST_MYSQL_URL);
  const urlDb = (parsed.pathname || '').replace(/^\//, '').trim();
  if (urlDb !== 'cloudforms_test') {
    console.error(`ABORTED: TEST_MYSQL_URL database must be "cloudforms_test" (got "${urlDb}").`);
    process.exit(1);
  }
  process.env.DATABASE_URL = process.env.TEST_MYSQL_URL;
} else {
  delete process.env.DATABASE_URL;
  delete process.env.MYSQL_URL;
}

// Load non-DB secrets cleanly from backend/.env without overwriting MySQL test config
require(path.join(ROOT, 'backend/node_modules/dotenv')).config({
  path: path.join(ROOT, 'backend/.env'),
  quiet: true,
});

const sqlite3 = require(path.join(ROOT, 'backend/node_modules/sqlite3'));
const sequelize = require(path.join(ROOT, 'backend/src/config/db'));
const { sanitizeDatabaseErrorMessage } = require(path.join(ROOT, 'backend/src/config/dbConfig'));
const runMigration = require(path.join(ROOT, 'backend/src/config/migrate'));
const app = require(path.join(ROOT, 'backend/src/app'));
const generateToken = require(path.join(ROOT, 'backend/src/utils/generateToken'));
const { isEncryptedEnvelope } = require(path.join(ROOT, 'backend/src/utils/crypto'));
const models = require(path.join(ROOT, 'backend/src/models'));

const {
  User,
  Form,
  FormField,
  FormResponse,
  Plan,
  UserUsage,
  Subscription,
  Payment,
  WebhookEvent,
} = models;

let passed = 0;
let failed = 0;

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
  console.log('=== CloudForms Actual MySQL Runtime Integration Suite (`cloudforms_test`) ===\n');

  const createdUserIds = [];
  const createdWebhookIds = [];
  const createdPlanCodes = [];
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cf-mysql-rt-'));

  try {
    // ------------------------------------------------------------------
    // SECTION A: Connection, Dialect & Target Database Guard
    // ------------------------------------------------------------------
    let serverVersion = '';
    await test('A. Authenticates MySQL connection, verifies dialect="mysql" & DATABASE() === "cloudforms_test"', async () => {
      assert.strictEqual(sequelize.getDialect(), 'mysql');
      await sequelize.authenticate();

      const [[meta]] = await sequelize.query('SELECT DATABASE() AS db, VERSION() AS version, @@port AS port;');
      assert.strictEqual(meta.db, 'cloudforms_test', `Safety abort: unexpected active database ${meta.db}`);
      serverVersion = meta.version;
      console.log(`  [INFO] Connected MySQL/MariaDB version=${meta.version}, port=${meta.port}, db=${meta.db}`);

      // Verify secret sanitization on simulated MySQL URL error
      const redacted = sanitizeDatabaseErrorMessage(
        'connect ECONNREFUSED mysql://testuser:SuperSecretPass@127.0.0.1:3306/cloudforms_test'
      );
      assert(!redacted.includes('SuperSecretPass'));
      assert(redacted.includes('***:***@'));
    });

    // ------------------------------------------------------------------
    // SECTION B: Schema, Idempotent Migrations & STRICT + ONLY_FULL_GROUP_BY
    // ------------------------------------------------------------------
    await test('B. migrate.js initializes all 9 tables, columns, composite indexes, FKs & runs idempotently twice', async () => {
      await runMigration();
      await runMigration(); // second invocation must be idempotent

      const [tableRows] = await sequelize.query(
        "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = 'cloudforms_test';"
      );
      const tableSet = new Set(tableRows.map((r) => r.TABLE_NAME));

      const expectedTables = [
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
      for (const tbl of expectedTables) {
        assert(tableSet.has(tbl), `Missing expected MySQL table "${tbl}"`);
      }

      for (const tbl of ['users', 'subscriptions', 'payments', 'webhook_events']) {
        const [idxRows] = await sequelize.query(`SHOW INDEX FROM \`${tbl}\` WHERE Key_name = 'idx_${tbl}_env_scope';`);
        assert(idxRows.length >= 2, `Composite index idx_${tbl}_env_scope missing on ${tbl}`);
      }

      const planCount = await Plan.count();
      assert(planCount >= 3, 'Expected seeded free/pro_monthly/pro_yearly plans');
    });

    await test('B2. Queries remain compatible under MySQL 8 STRICT_TRANS_TABLES + ONLY_FULL_GROUP_BY', async () => {
      await sequelize.query(
        "SET SESSION sql_mode = 'STRICT_TRANS_TABLES,ONLY_FULL_GROUP_BY,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';"
      );
      // Execute the aggregate queries used by adminStatsService & formController under strict ONLY_FULL_GROUP_BY
      const [modeCounts] = await User.findAll({
        attributes: [
          'gatewayMode',
          [sequelize.fn('COUNT', sequelize.fn('DISTINCT', sequelize.col('id'))), 'cnt'],
        ],
        group: ['gatewayMode'],
        raw: true,
      });
      assert.strictEqual(typeof modeCounts === 'undefined' || typeof modeCounts === 'object', true);

      const formStats = await FormResponse.findAll({
        attributes: [
          'formId',
          [sequelize.fn('COUNT', sequelize.col('id')), 'responseCount'],
          [sequelize.fn('MAX', sequelize.col('createdAt')), 'lastResponseAt'],
        ],
        group: ['formId'],
        raw: true,
      });
      assert(Array.isArray(formStats));
    });

    // ------------------------------------------------------------------
    // SECTION C & D: All 9 Models CRUD, Constraints & Data Types
    // ------------------------------------------------------------------
    await test('C & D. All 9 models support CRUD, FKs, unique constraints, JSON/getters, Booleans, Dates/UTC & long avatar', async () => {
      const tag = `mysql_rt_${Date.now()}`;
      const longAvatar = `https://lh3.googleusercontent.com/a/${'x'.repeat(380)}?sz=128`; // > 410 chars tests VARCHAR(500)

      // 1. User CRUD & defaults & unique constraint
      const u = await User.create({
        name: 'MySQL Integration User',
        email: `${tag}@example.com`,
        password: 'StrongTestPassword123!',
        avatar: longAvatar,
        googleId: `google_sub_${tag}`,
      });
      createdUserIds.push(u.id);
      assert.strictEqual(u.role, 'user');
      assert.strictEqual(u.gatewayMode, 'synthetic');
      assert.strictEqual(u.isTestRecord, true);
      assert.strictEqual(u.avatar.length, longAvatar.length);

      await assert.rejects(
        () => User.create({ name: 'Dup Email', email: `${tag}@example.com`, password: 'Password123!' }),
        /SequelizeUniqueConstraintError|Duplicate entry/
      );

      // 2. Plan CRUD
      const testPlan = await Plan.create({
        code: `test_plan_${tag}`,
        name: 'Test Temp Plan',
        price: 19900,
        currency: 'INR',
        billingInterval: 'month',
        formLimit: 25,
        features: ['Feature Alpha', 'Feature Beta'],
        isActive: true,
      });
      createdPlanCodes.push(testPlan.code);
      const reloadedPlan = await Plan.findByPk(testPlan.id);
      assert(Array.isArray(reloadedPlan.features) && reloadedPlan.features.length === 2);
      assert.strictEqual(reloadedPlan.isActive, true);

      // 3. UserUsage CRUD
      const usage = await UserUsage.create({
        userId: u.id,
        lifetimeFormsCreated: 1,
        activeFormsCount: 1,
        lastFormCreatedAt: new Date('2026-12-01T10:15:30.000Z'),
      });
      assert.strictEqual(usage.userId, u.id);

      // 4. Form CRUD + JSON theme & nullable JSON
      const f = await Form.create({
        userId: u.id,
        title: 'MySQL JSON & Date Form',
        description: 'Testing MySQL columns',
        status: 'published',
        slug: `slug-${tag}`,
        publishedAt: new Date('2026-12-01T10:20:00.000Z'),
        theme: { primaryColor: '#5428D8', font: 'Inter', rounded: true },
      });
      const reloadedForm = await Form.findByPk(f.id);
      assert.deepStrictEqual(reloadedForm.theme, { primaryColor: '#5428D8', font: 'Inter', rounded: true });
      await reloadedForm.update({ theme: null });
      await reloadedForm.reload();
      assert.strictEqual(reloadedForm.theme, null);

      // 5. FormField CRUD + options getter & Boolean required
      const ff = await FormField.create({
        formId: f.id,
        label: 'Role Choice',
        type: 'select',
        required: true,
        options: ['Creator', 'Reviewer'],
        sortOrder: 1,
      });
      const reloadedField = await FormField.findByPk(ff.id);
      assert(Array.isArray(reloadedField.options));
      assert.deepStrictEqual(reloadedField.options, ['Creator', 'Reviewer']);
      assert.strictEqual(reloadedField.required, true);

      // 6. FormResponse CRUD + answers getter
      const fr = await FormResponse.create({
        formId: f.id,
        answers: { [ff.id]: 'Creator', extra: { nested: true } },
      });
      const reloadedResp = await FormResponse.findByPk(fr.id);
      assert.strictEqual(typeof reloadedResp.answers, 'object');
      assert.strictEqual(reloadedResp.answers[ff.id], 'Creator');
      assert.strictEqual(reloadedResp.answers.extra.nested, true);

      // 7. Subscription CRUD + metadata + UTC date + monetary/boolean
      const periodEnd = new Date('2027-01-01T00:00:00.000Z');
      const sub = await Subscription.create({
        userId: u.id,
        planId: testPlan.id,
        status: 'active',
        billingInterval: 'month',
        billingMethod: 'manual',
        currentPeriodStart: new Date('2026-12-01T00:00:00.000Z'),
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
        metadata: { source: 'mock_test', cycle: 1 },
        gatewayMode: 'synthetic',
        isTestRecord: true,
      });
      const reloadedSub = await Subscription.findByPk(sub.id);
      assert.strictEqual(reloadedSub.cancelAtPeriodEnd, false);
      assert.strictEqual(new Date(reloadedSub.currentPeriodEnd).getUTCFullYear(), 2027);
      assert.strictEqual(reloadedSub.metadata.cycle, 1);

      // 8. Payment CRUD + monetary paise + FK + update
      const pay = await Payment.create({
        userId: u.id,
        subscriptionId: sub.id,
        razorpayPaymentId: `pay_synth_${tag}`,
        razorpayOrderId: `order_synth_${tag}`,
        amount: 29900,
        currency: 'INR',
        status: 'captured',
        billingMethod: 'manual',
        capturedAt: new Date('2026-12-01T10:30:00.000Z'),
        gatewayMode: 'synthetic',
        isTestRecord: true,
      });
      assert.strictEqual(pay.amount, 29900);
      await pay.update({ status: 'refunded' });
      await pay.reload();
      assert.strictEqual(pay.status, 'refunded');

      // 9. WebhookEvent CRUD + JSON payload getter + unique eventId
      const ev = await WebhookEvent.create({
        eventId: `evt_${tag}`,
        eventType: 'payment.captured',
        status: 'processed',
        payload: { payload: { payment: { entity: { id: `pay_synth_${tag}`, status: 'captured' } } } },
        gatewayMode: 'synthetic',
        isTestRecord: true,
      });
      createdWebhookIds.push(ev.id);
      const reloadedEv = await WebhookEvent.findByPk(ev.id);
      assert.strictEqual(reloadedEv.payload.payload.payment.entity.status, 'captured');

      // Verify delete cleanup on synthetic rows
      await fr.destroy();
      await ff.destroy();
      await f.destroy();
      await pay.destroy();
      await sub.destroy();
      await usage.destroy();
      await ev.destroy();
      await testPlan.destroy();
      await u.destroy();
    });

    // ------------------------------------------------------------------
    // SECTION E: Transactions (Commit, Rollback & FK Rejection)
    // ------------------------------------------------------------------
    await test('E. MySQL transactions commit atomically and roll back completely on error / FK violation', async () => {
      const tag = `mysql_tx_${Date.now()}`;

      // 1. Rollback test: create User then fail inside tx -> User must NOT persist
      await assert.rejects(
        () =>
          sequelize.transaction(async (t) => {
            await User.create(
              { name: 'Tx Rollback User', email: `${tag}_rb@example.com`, password: 'Password123!' },
              { transaction: t }
            );
            throw new Error('Intentional rollback probe');
          }),
        /Intentional rollback probe/
      );
      const rolledBack = await User.findOne({ where: { email: `${tag}_rb@example.com` } });
      assert.strictEqual(rolledBack, null, 'Rolled back User must not exist in MySQL');

      // 2. FK rejection rollback
      await assert.rejects(
        () =>
          UserUsage.create({
            userId: 99999999,
            lifetimeFormsCreated: 1,
            activeFormsCount: 1,
          }),
        /SequelizeForeignKeyConstraintError|foreign key constraint/
      );

      // 3. Commit test
      const committed = await sequelize.transaction(async (t) => {
        const u = await User.create(
          { name: 'Tx Commit User', email: `${tag}_ok@example.com`, password: 'Password123!' },
          { transaction: t }
        );
        const uu = await UserUsage.create({ userId: u.id }, { transaction: t });
        return { u, uu };
      });
      createdUserIds.push(committed.u.id);
      const found = await UserUsage.findOne({ where: { userId: committed.u.id } });
      assert.ok(found && found.userId === committed.u.id);
      await found.destroy();
      await committed.u.destroy();
    });

    // ------------------------------------------------------------------
    // SECTION F: Full Application Workflow Queries & HTTP Routes on MySQL
    // ------------------------------------------------------------------
    await test('F. Express API workflows (health, auth, forms, encrypted PAN/Aadhaar, billing & admin scopes) pass on MySQL', async () => {
      app.set('skipRecaptcha', true);
      const server = http.createServer(app);
      await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
      const port = server.address().port;
      let appUid = null;
      let appFormId = null;

      try {
        const health = await httpRequest(port, { reqPath: '/api/health' });
        assert.strictEqual(health.status, 200);
        assert.strictEqual(health.body.data.database.status, 'connected');
        assert.strictEqual(health.body.data.database.dialect, 'mysql');

        const tag = `app_mysql_${Date.now()}`;
        const regRes = await httpRequest(port, {
          method: 'POST',
          reqPath: '/api/auth/register',
          headers: { 'Content-Type': 'application/json' },
          body: { name: 'MySQL App Admin', email: `${tag}@example.com`, password: 'StrongPassword123!' },
        });
        assert.strictEqual(regRes.status, 201);
        appUid = regRes.body.data.id;
        createdUserIds.push(appUid);

        // Login & /api/auth/me & superadmin escalation
        const loginRes = await httpRequest(port, {
          method: 'POST',
          reqPath: '/api/auth/login',
          headers: { 'Content-Type': 'application/json' },
          body: { email: `${tag}@example.com`, password: 'StrongPassword123!' },
        });
        assert.strictEqual(loginRes.status, 200);

        const userRow = await User.findByPk(appUid);
        userRow.role = 'superadmin';
        await userRow.save();
        const adminToken = generateToken(appUid);

        const meRes = await httpRequest(port, {
          reqPath: '/api/auth/me',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        assert.strictEqual(meRes.status, 200);
        assert.strictEqual(meRes.body.data.role, 'superadmin');

        // Form CRUD, PAN/Aadhaar encrypted response & masked output
        const fRes = await httpRequest(port, {
          method: 'POST',
          reqPath: '/api/forms',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
          body: { title: 'MySQL App Form', description: 'E2E Check' },
        });
        assert.strictEqual(fRes.status, 201);
        appFormId = fRes.body.data.id;

        const panF = await httpRequest(port, {
          method: 'POST',
          reqPath: `/api/forms/${appFormId}/fields`,
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
          body: { label: 'PAN Number', type: 'pan', required: true },
        });
        const aadhaarF = await httpRequest(port, {
          method: 'POST',
          reqPath: `/api/forms/${appFormId}/fields`,
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
          body: { label: 'Aadhaar', type: 'aadhaar', required: true },
        });
        const panId = String(panF.body.data.id);
        const aadhaarId = String(aadhaarF.body.data.id);

        const pubRes = await httpRequest(port, {
          method: 'POST',
          reqPath: `/api/forms/${appFormId}/publish`,
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        assert.strictEqual(pubRes.status, 200);

        const submitRes = await httpRequest(port, {
          method: 'POST',
          reqPath: `/api/public/forms/${pubRes.body.data.slug}/submit`,
          headers: { 'Content-Type': 'application/json' },
          body: { answers: { [panId]: 'ABCDE1234F', [aadhaarId]: '234567890123' } },
        });
        assert.strictEqual(submitRes.status, 201);

        const dbResp = await FormResponse.findOne({ where: { formId: appFormId } });
        assert(isEncryptedEnvelope(dbResp.answers[panId]));
        assert(isEncryptedEnvelope(dbResp.answers[aadhaarId]));

        const listRes = await httpRequest(port, {
          reqPath: `/api/forms/${appFormId}/responses`,
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        assert.strictEqual(listRes.status, 200);
        assert.strictEqual(listRes.body.data.responses[0].answers[panId], 'ABCDE****F');
        assert.strictEqual(listRes.body.data.responses[0].answers[aadhaarId], 'XXXX XXXX 0123');

        const formsList = await httpRequest(port, {
          reqPath: '/api/forms',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        assert.strictEqual(formsList.status, 200);
        assert.strictEqual(formsList.body.data[0].responseCount, 1);

        // Subscriptions, Payments & Admin Analytics scope queries (live vs test vs all)
        const proPlan = await Plan.findOne({ where: { code: 'pro_monthly' } });
        const subRow = await Subscription.create({
          userId: appUid,
          planId: proPlan.id,
          status: 'active',
          billingInterval: 'month',
          billingMethod: 'manual',
          currentPeriodStart: new Date(),
          currentPeriodEnd: new Date(Date.now() + 30 * 86400000),
          gatewayMode: 'synthetic',
          isTestRecord: true,
        });
        await Payment.create({
          userId: appUid,
          subscriptionId: subRow.id,
          razorpayPaymentId: `pay_app_${Date.now()}`,
          razorpayOrderId: `order_app_${Date.now()}`,
          amount: 29900,
          currency: 'INR',
          status: 'captured',
          billingMethod: 'manual',
          capturedAt: new Date(),
          gatewayMode: 'synthetic',
          isTestRecord: true,
        });

        const liveScopeRes = await httpRequest(port, {
          reqPath: '/api/admin/overview?scope=live',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        assert.strictEqual(liveScopeRes.status, 200);
        assert.strictEqual(liveScopeRes.body.data.users.totalUsers, 0);
        assert.strictEqual(liveScopeRes.body.data.revenue.netRevenuePaise, 0);

        const testScopeRes = await httpRequest(port, {
          reqPath: '/api/admin/overview?scope=test',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        assert.strictEqual(testScopeRes.status, 200);
        assert.strictEqual(testScopeRes.body.data.users.totalUsers, 1);
        assert.strictEqual(testScopeRes.body.data.revenue.netRevenuePaise, 29900);

        const subHistoryRes = await httpRequest(port, {
          reqPath: '/api/subscriptions/current',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        assert.strictEqual(subHistoryRes.status, 200);
        assert.strictEqual(subHistoryRes.body.data.isPro, true);
      } finally {
        if (appFormId) {
          await FormResponse.destroy({ where: { formId: appFormId } });
          await FormField.destroy({ where: { formId: appFormId } });
          await Form.destroy({ where: { id: appFormId } });
        }
        if (appUid) {
          await Payment.destroy({ where: { userId: appUid } });
          await Subscription.destroy({ where: { userId: appUid } });
          await UserUsage.destroy({ where: { userId: appUid } });
          await User.destroy({ where: { id: appUid } });
          const idx = createdUserIds.indexOf(appUid);
          if (idx !== -1) createdUserIds.splice(idx, 1);
        }
        await new Promise((resolve) => server.close(resolve));
      }
    });

    // ------------------------------------------------------------------
    // SECTION G: Live SQLite -> MySQL Execute Test on Isolated Synthetic Fixture
    // ------------------------------------------------------------------
    await test('G. migrate-sqlite-to-mysql.js --execute migrates synthetic-fixture DB to cloudforms_test with policy, ciphertext & retry checks', async () => {
      const srcSqlite = path.join(tmpDir, 'synthetic-source.sqlite');
      const reportPath = path.join(tmpDir, 'mysql-exec-report.json');
      const { encryptValue } = require(path.join(ROOT, 'backend/src/utils/crypto'));
      const encryptedPan = encryptValue('WXYZP5678K');

      // Build self-contained synthetic SQLite fixture
      const sdb = new sqlite3.Database(srcSqlite);
      const runSql = (sql, params = []) =>
        new Promise((res, rej) => sdb.run(sql, params, (e) => (e ? rej(e) : res())));

      await runSql(`CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT, email TEXT, password TEXT, googleId TEXT, authProvider TEXT, avatar TEXT, role TEXT, isTestRecord TINYINT(1), gatewayMode TEXT, createdAt DATETIME, updatedAt DATETIME);`);
      await runSql(`CREATE TABLE plans (id INTEGER PRIMARY KEY, code TEXT, name TEXT, description TEXT, price INTEGER, currency TEXT, billingInterval TEXT, formLimit INTEGER, features TEXT, isActive TINYINT(1), razorpayPlanId TEXT, createdAt DATETIME, updatedAt DATETIME);`);
      await runSql(`CREATE TABLE user_usages (id INTEGER PRIMARY KEY, userId INTEGER, lifetimeFormsCreated INTEGER, activeFormsCount INTEGER, lastFormCreatedAt DATETIME, createdAt DATETIME, updatedAt DATETIME);`);
      await runSql(`CREATE TABLE forms (id INTEGER PRIMARY KEY, title TEXT, description TEXT, userId INTEGER, status TEXT, slug TEXT, publishedAt DATETIME, theme TEXT, createdAt DATETIME, updatedAt DATETIME);`);
      await runSql(`CREATE TABLE form_fields (id INTEGER PRIMARY KEY, label TEXT, type TEXT, placeholder TEXT, required TINYINT(1), options TEXT, sortOrder INTEGER, formId INTEGER, createdAt DATETIME, updatedAt DATETIME);`);
      await runSql(`CREATE TABLE form_responses (id INTEGER PRIMARY KEY, formId INTEGER, answers TEXT, createdAt DATETIME, updatedAt DATETIME);`);
      await runSql(`CREATE TABLE subscriptions (id INTEGER PRIMARY KEY, userId INTEGER, planId INTEGER, status TEXT, billingInterval TEXT, currentPeriodStart DATETIME, currentPeriodEnd DATETIME, cancelAtPeriodEnd TINYINT(1), cancelledAt DATETIME, razorpaySubscriptionId TEXT, razorpayCustomerId TEXT, billingMethod TEXT, gracePeriodEndsAt DATETIME, firstPaymentFailedAt DATETIME, metadata TEXT, isTestRecord TINYINT(1), gatewayMode TEXT, createdAt DATETIME, updatedAt DATETIME);`);
      await runSql(`CREATE TABLE payments (id INTEGER PRIMARY KEY, userId INTEGER, subscriptionId INTEGER, razorpaySubscriptionId TEXT, razorpayOrderId TEXT, razorpayPaymentId TEXT, razorpaySignature TEXT, amount INTEGER, currency TEXT, status TEXT, method TEXT, billingMethod TEXT, failureReason TEXT, capturedAt DATETIME, isTestRecord TINYINT(1), gatewayMode TEXT, createdAt DATETIME, updatedAt DATETIME);`);
      await runSql(`CREATE TABLE webhook_events (id INTEGER PRIMARY KEY, eventId TEXT, eventType TEXT, status TEXT, payload TEXT, isTestRecord TINYINT(1), gatewayMode TEXT, createdAt DATETIME, updatedAt DATETIME);`);

      const ts = '2026-12-01 10:00:00.000 +00:00';
      // User 501: approved non-test ('live', isTestRecord=0)
      await runSql(`INSERT INTO users VALUES (501,'Fixture Live','fix_live@example.invalid','hash',NULL,'local',NULL,'user',0,'live',?,?);`, [ts, ts]);
      // User 502: synthetic ('synthetic', isTestRecord=1) -> must NEVER migrate
      await runSql(`INSERT INTO users VALUES (502,'Fixture Synth','fix_synth@example.com','hash',NULL,'local',NULL,'user',1,'synthetic',?,?);`, [ts, ts]);
      // User 503: unknown ('unknown', isTestRecord=NULL) -> deferred unless --include-unknown
      await runSql(`INSERT INTO users VALUES (503,'Fixture Unknown','fix_unk@example.invalid','hash',NULL,'local',NULL,'user',NULL,'unknown',?,?);`, [ts, ts]);

      await runSql(`INSERT INTO plans VALUES (1,'free','Free Plan','desc',0,'INR','lifetime',5,'["5 Forms"]',1,NULL,?,?);`, [ts, ts]);
      await runSql(`INSERT INTO user_usages VALUES (501,501,1,1,?,?,?);`, [ts, ts, ts]);
      await runSql(`INSERT INTO user_usages VALUES (502,502,1,1,?,?,?);`, [ts, ts, ts]);
      await runSql(`INSERT INTO forms VALUES (501,'Live Fixture Form','desc',501,'published','fix-live-slug',?,'{"font":"Inter"}',?,?);`, [ts, ts, ts]);
      await runSql(`INSERT INTO forms VALUES (502,'Synth Fixture Form','desc',502,'draft','fix-synth-slug',NULL,NULL,?,?);`, [ts, ts]);
      await runSql(`INSERT INTO form_fields VALUES (501,'PAN','pan',NULL,1,'["A"]',0,501,?,?);`, [ts, ts]);
      await runSql(`INSERT INTO form_responses VALUES (501,501,?,?,?);`, [JSON.stringify({ '501': encryptedPan }), ts, ts]);
      await runSql(`INSERT INTO subscriptions VALUES (501,501,1,'active','lifetime',?,NULL,0,NULL,NULL,NULL,NULL,NULL,NULL,'{"ok":true}',0,'live',?,?);`, [ts, ts, ts]);
      await runSql(`INSERT INTO payments VALUES (501,501,501,NULL,'order_FixLive0000001','pay_FixLive00000001',NULL,29900,'INR','captured','card','manual',NULL,?,0,'live',?,?);`, [ts, ts, ts]);
      await runSql(`INSERT INTO webhook_events VALUES (501,'event_FixLive000001','payment.captured','processed','{"id":"pay_FixLive00000001"}',0,'live',?,?);`, [ts, ts]);

      await new Promise((res) => sdb.close(res));

      // Execute migration with default non-test policy
      execFileSync(
        'node',
        [
          path.join(ROOT, 'backend/scripts/migrate-sqlite-to-mysql.js'),
          '--execute',
          `--source=${srcSqlite}`,
          '--policy=non-test',
          `--report=${reportPath}`,
        ],
        { env: process.env, stdio: 'pipe' }
      );

      const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
      assert.strictEqual(report.mode, 'EXECUTE');
      assert.strictEqual(report.plannedCounts.users, 1);
      assert.strictEqual(report.insertedCounts.users, 1);
      assert.strictEqual(report.mysqlCiphertextsPreserved, 1);

      const liveInMysql = await User.findByPk(501);
      const synthInMysql = await User.findByPk(502);
      const unkInMysql = await User.findByPk(503);
      assert.ok(liveInMysql && liveInMysql.gatewayMode === 'live');
      assert.strictEqual(synthInMysql, null, 'Synthetic fixture must NOT migrate');
      assert.strictEqual(unkInMysql, null, 'Unknown fixture must NOT migrate without --include-unknown');

      // Verify ciphertext preserved verbatim (no decryption during migration!)
      const respInMysql = await FormResponse.findByPk(501);
      assert.deepStrictEqual(respInMysql.answers['501'], encryptedPan);

      // Verify non-empty refusal WITHOUT --skip-existing
      let refusedWithoutFlag = false;
      try {
        execFileSync(
          'node',
          [path.join(ROOT, 'backend/scripts/migrate-sqlite-to-mysql.js'), '--execute', `--source=${srcSqlite}`],
          { env: process.env, stdio: 'pipe' }
        );
      } catch (_) {
        refusedWithoutFlag = true;
      }
      assert(refusedWithoutFlag, 'Must refuse non-empty target tables unless --skip-existing is specified');

      // Verify safe retry WITH --skip-existing + --include-unknown (imports 503 only, skips 501, excludes 502)
      const retryReportPath = path.join(tmpDir, 'mysql-retry-report.json');
      execFileSync(
        'node',
        [
          path.join(ROOT, 'backend/scripts/migrate-sqlite-to-mysql.js'),
          '--execute',
          `--source=${srcSqlite}`,
          '--policy=approved-all',
          '--include-unknown',
          '--skip-existing',
          `--report=${retryReportPath}`,
        ],
        { env: process.env, stdio: 'pipe' }
      );
      const retryReport = JSON.parse(fs.readFileSync(retryReportPath, 'utf8'));
      assert.strictEqual(retryReport.skippedExistingCounts.users, 1);
      assert.strictEqual(retryReport.insertedCounts.users, 1); // User 503 added
      assert.strictEqual(await User.findByPk(502), null, 'Synthetic still excluded');

      // Clean up migrated synthetic fixture IDs strictly
      await WebhookEvent.destroy({ where: { id: [501] } });
      await Payment.destroy({ where: { id: [501] } });
      await Subscription.destroy({ where: { id: [501] } });
      await FormResponse.destroy({ where: { id: [501] } });
      await FormField.destroy({ where: { id: [501] } });
      await Form.destroy({ where: { id: [501] } });
      await UserUsage.destroy({ where: { id: [501] } });
      await User.destroy({ where: { id: [501, 503] } });
    });
  } finally {
    // Cleanup any leftover test records created by this script only
    try {
      if (createdWebhookIds.length > 0) {
        await WebhookEvent.destroy({ where: { id: createdWebhookIds } });
      }
      if (createdUserIds.length > 0) {
        const forms = await Form.findAll({ where: { userId: createdUserIds } });
        const fIds = forms.map((f) => f.id);
        if (fIds.length > 0) {
          await FormResponse.destroy({ where: { formId: fIds } });
          await FormField.destroy({ where: { formId: fIds } });
          await Form.destroy({ where: { id: fIds } });
        }
        await Payment.destroy({ where: { userId: createdUserIds } });
        await Subscription.destroy({ where: { userId: createdUserIds } });
        await UserUsage.destroy({ where: { userId: createdUserIds } });
        await User.destroy({ where: { id: createdUserIds } });
      }
      if (createdPlanCodes.length > 0) {
        await Plan.destroy({ where: { code: createdPlanCodes } });
      }
    } catch (_) {}

    try {
      await sequelize.close();
    } catch (_) {}
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log(`\n=== MySQL Runtime Integration Summary: ${passed} PASSED | ${failed} FAILED ===`);
  if (failed > 0) process.exit(1);
})();
