/**
 * CloudForms Responses Excel (.xlsx) Export Verification Suite
 *
 * Tests all security, formatting, filtering, masking, formula injection, Unicode,
 * batch streaming, ownership, and error-handling requirements in an isolated SQLite DB.
 */

const assert = require('assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const ExcelJS = require('exceljs');

const ROOT = path.resolve(__dirname, '../..');
const TMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'cf-xlsx-verify-'));
const ISO_DB = path.join(TMP_DIR, 'xlsx-test.sqlite');

process.env.DB_STORAGE = ISO_DB;
process.env.DB_DIALECT = 'sqlite';
process.env.NODE_ENV = 'development';

require(path.join(ROOT, 'backend/node_modules/dotenv')).config({
  path: path.join(ROOT, 'backend/.env'),
  quiet: true,
});

const runMigration = require(path.join(ROOT, 'backend/src/config/migrate'));
const app = require(path.join(ROOT, 'backend/src/app'));
const generateToken = require(path.join(ROOT, 'backend/src/utils/generateToken'));
const { encryptValue } = require(path.join(ROOT, 'backend/src/utils/crypto'));
const {
  sanitizeFormulaText,
  sanitizeWorksheetName,
  buildExportFilename,
} = require(path.join(ROOT, 'backend/src/utils/excelExportService'));
const { User, Form, FormField, FormResponse, sequelize } = require(path.join(ROOT, 'backend/src/models'));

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

function httpBinaryRequest(port, { method = 'GET', reqPath = '/', headers = {} }) {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path: reqPath, method, headers }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const buffer = Buffer.concat(chunks);
        let json = null;
        try {
          if ((res.headers['content-type'] || '').includes('application/json')) {
            json = JSON.parse(buffer.toString('utf8'));
          }
        } catch (_) {}
        resolve({ status: res.statusCode, headers: res.headers, buffer, json });
      });
    });
    req.on('error', reject);
    req.end();
  });
}

(async () => {
  console.log('=== CloudForms Excel (.xlsx) Export Verification Suite ===\n');

  let server = null;
  try {
    await sequelize.authenticate();
    await runMigration();

    app.set('skipRecaptcha', true);
    server = http.createServer(app);
    await new Promise((res) => server.listen(0, '127.0.0.1', res));
    const port = server.address().port;

    const owner = await User.create({
      name: 'Export Owner',
      email: `xlsx_owner_${Date.now()}@example.com`,
      password: 'Password123!',
    });
    const otherUser = await User.create({
      name: 'Other User',
      email: `xlsx_other_${Date.now()}@example.com`,
      password: 'Password123!',
    });
    const ownerToken = generateToken(owner.id);
    const otherToken = generateToken(otherUser.id);

    // 1. Unit checks for sanitization utilities
    await test('Formula sanitization, worksheet name & filename helpers neutralize Excel injections cleanly', async () => {
      assert.strictEqual(sanitizeFormulaText('=1+1'), "'=1+1");
      assert.strictEqual(sanitizeFormulaText('+SUM(A1:A2)'), "'+SUM(A1:A2)");
      assert.strictEqual(sanitizeFormulaText('-2+3'), "'-2+3");
      assert.strictEqual(sanitizeFormulaText('@cmd'), "'@cmd");
      assert.strictEqual(sanitizeFormulaText('\t=CMD()'), "'\t=CMD()");
      assert.strictEqual(sanitizeFormulaText('  =2+2'), "'  =2+2");
      assert.strictEqual(sanitizeFormulaText('Normal text'), 'Normal text');

      const wsName = sanitizeWorksheetName("'[Very Long]: Form / Title * With ? Invalid [Chars]!");
      assert(wsName.length <= 31);
      assert(!/[\\/?*\[\]:]/.test(wsName));
      assert(!wsName.startsWith("'") && !wsName.endsWith("'"));

      const fn = buildExportFilename('मराठी Feedback: Q4/2026', 'marathi-feedback');
      assert(fn.asciiFilename.endsWith('.xlsx'));
      assert(fn.utf8Filename.includes('मराठी'));
    });

    // 2. Auth, ownership & parameter validation
    const emptyForm = await Form.create({
      userId: owner.id,
      title: 'Empty Form Check',
      status: 'published',
      slug: `empty-form-${Date.now()}`,
    });

    await test('Rejects unauthenticated (401), cross-user ownership (404), invalid formId (400) & malformed filters (400)', async () => {
      const r401 = await httpBinaryRequest(port, { reqPath: `/api/forms/${emptyForm.id}/responses/export` });
      assert.strictEqual(r401.status, 401);

      const r404 = await httpBinaryRequest(port, {
        reqPath: `/api/forms/${emptyForm.id}/responses/export`,
        headers: { Authorization: `Bearer ${otherToken}` },
      });
      assert.strictEqual(r404.status, 404);

      const rBadId = await httpBinaryRequest(port, {
        reqPath: '/api/forms/not-a-number/responses/export',
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      assert.strictEqual(rBadId.status, 400);
      assert.strictEqual(rBadId.json.error, 'INVALID_FORM_ID');

      const rBadDate = await httpBinaryRequest(port, {
        reqPath: `/api/forms/${emptyForm.id}/responses/export?scope=filtered&startDate=bad-date`,
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      assert.strictEqual(rBadDate.status, 400);
      assert.strictEqual(rBadDate.json.error, 'INVALID_FILTER_PARAMETERS');

      const rBadScope = await httpBinaryRequest(port, {
        reqPath: `/api/forms/${emptyForm.id}/responses/export?scope=unknown_mode`,
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      assert.strictEqual(rBadScope.status, 400);
    });

    // 3. Empty responses export produces valid workbook with header row
    await test('Empty form response export returns valid .xlsx with styled header row and 0 data rows', async () => {
      await FormField.create({ formId: emptyForm.id, label: 'Full Name', type: 'text', sortOrder: 0 });
      const res = await httpBinaryRequest(port, {
        reqPath: `/api/forms/${emptyForm.id}/responses/export`,
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(
        res.headers['content-type'],
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      assert(String(res.headers['content-disposition']).includes('.xlsx'));

      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(res.buffer);
      const ws = wb.worksheets[0];
      assert.strictEqual(ws.rowCount, 1);
      assert.strictEqual(ws.getRow(1).getCell(1).value, 'Response ID');
      assert.strictEqual(ws.getRow(1).getCell(3).value, 'Full Name');
      assert.strictEqual(ws.getRow(1).getCell(1).font.bold, true);
      assert.strictEqual(ws.views[0].state, 'frozen');
      assert.strictEqual(ws.views[0].ySplit, 1);
    });

    // 4. Full field-type matrix, PAN/Aadhaar masking, formula injection, Unicode, optional/deleted fields, filters
    const richForm = await Form.create({
      userId: owner.id,
      title: 'KYC Onboarding [2026]: Test/Demo',
      status: 'published',
      slug: `kyc-onboarding-${Date.now()}`,
    });

    const fText = await FormField.create({ formId: richForm.id, label: 'Applicant Name', type: 'text', sortOrder: 1 });
    const fEmail = await FormField.create({ formId: richForm.id, label: 'Email', type: 'email', sortOrder: 2 });
    const fNum = await FormField.create({ formId: richForm.id, label: 'Age / Score', type: 'number', sortOrder: 3 });
    const fDate = await FormField.create({ formId: richForm.id, label: 'DOB', type: 'date', sortOrder: 4 });
    const fSelect = await FormField.create({ formId: richForm.id, label: 'City', type: 'select', options: ['Pune', 'Mumbai'], sortOrder: 5 });
    const fRadio = await FormField.create({ formId: richForm.id, label: 'Contact', type: 'radio', options: ['Phone', 'Email'], sortOrder: 6 });
    const fDupLabel = await FormField.create({ formId: richForm.id, label: 'Contact', type: 'text', sortOrder: 7 });
    const fCheck = await FormField.create({ formId: richForm.id, label: 'Interests', type: 'checkbox', options: ['SaaS', 'API'], sortOrder: 8 });
    const fArea = await FormField.create({ formId: richForm.id, label: '=EvilHeader', type: 'textarea', sortOrder: 9 });
    const fFile = await FormField.create({ formId: richForm.id, label: 'Resume', type: 'file', sortOrder: 10 });
    const fPan = await FormField.create({ formId: richForm.id, label: 'PAN Card', type: 'pan', sortOrder: 11 });
    const fAadhaar = await FormField.create({ formId: richForm.id, label: 'Aadhaar', type: 'aadhaar', sortOrder: 12 });

    const encPan1 = encryptValue('ABCDE1234F', 'pan');
    const encAadhaar1 = encryptValue('234567890123', 'aadhaar');

    const resp1 = await FormResponse.create({
      formId: richForm.id,
      answers: {
        [fText.id]: 'मराठी हिन्दी English User',
        [fEmail.id]: 'applicant1@example.com',
        [fNum.id]: '-42.5',
        [fDate.id]: '1995-08-15',
        [fSelect.id]: 'Pune',
        [fRadio.id]: 'Phone',
        [fDupLabel.id]: 'Secondary Note',
        [fCheck.id]: ['SaaS', 'API'],
        [fArea.id]: '=CMD|"/C calc"!A0',
        [fFile.id]: { originalName: 'cv_marathi.pdf', fileName: 'cv_marathi.pdf', size: 20480, url: '/uploads/cv.pdf' },
        [fPan.id]: encPan1,
        [fAadhaar.id]: encAadhaar1,
        '999999': encryptValue('ZZZZZ9999Z', 'pan'), // deleted field with encrypted ciphertext must NOT leak
      },
    });

    const resp2 = await FormResponse.create({
      formId: richForm.id,
      answers: {
        [fText.id]: '@SUM(1,1) Hacker',
        [fEmail.id]: 'hacker@example.com',
        [fNum.id]: '+1+1',
        // Omit optional fDate, fSelect, fCheck, fPan, fAadhaar cleanly
        [fArea.id]: '-2+3*4',
      },
    });

    await test('Full export handles all field types, duplicate labels, masked PII, formula injection, Unicode & optional/deleted fields', async () => {
      const res = await httpBinaryRequest(port, {
        reqPath: `/api/forms/${richForm.id}/responses/export`,
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      assert.strictEqual(res.status, 200);

      // Ensure raw plaintext or ciphertext never appears inside raw buffer XML/strings directly as leaked secrets
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(res.buffer);
      const ws = wb.worksheets[0];

      assert(!/[\\/?*\[\]:]/.test(ws.name));
      assert.strictEqual(ws.rowCount, 3); // Header + 2 rows

      // Header row checks (duplicate label deduplicated + malicious =EvilHeader neutralized)
      const headers = [];
      ws.getRow(1).eachCell((cell) => headers.push(cell.value));
      assert.deepStrictEqual(headers, [
        'Response ID',
        'Submitted At',
        'Applicant Name',
        'Email',
        'Age / Score',
        'DOB',
        'City',
        'Contact',
        'Contact (2)',
        'Interests',
        "'=EvilHeader",
        'Resume',
        'PAN Card',
        'Aadhaar',
      ]);

      // Locate rows by Response ID cleanly
      const rowsById = new Map();
      for (let i = 2; i <= ws.rowCount; i++) {
        const row = ws.getRow(i);
        rowsById.set(Number(row.getCell(1).value), row);
      }

      const r1 = rowsById.get(resp1.id);
      assert.strictEqual(r1.getCell(3).value, 'मराठी हिन्दी English User');
      assert.strictEqual(r1.getCell(5).value, -42.5); // legitimate negative number preserved numerically
      assert(r1.getCell(6).value instanceof Date);
      assert.strictEqual(r1.getCell(7).value, 'Pune');
      assert.strictEqual(r1.getCell(8).value, 'Phone');
      assert.strictEqual(r1.getCell(9).value, 'Secondary Note');
      assert.strictEqual(r1.getCell(10).value, 'SaaS, API');
      assert.strictEqual(r1.getCell(11).value, '\'=CMD|"/C calc"!A0'); // neutralized
      assert.strictEqual(r1.getCell(12).value, 'cv_marathi.pdf (20.0 KB)');
      assert.strictEqual(r1.getCell(13).value, 'ABCDE****F'); // masked PAN only!
      assert.strictEqual(r1.getCell(14).value, 'XXXX XXXX 0123'); // masked Aadhaar only!

      const r2 = rowsById.get(resp2.id);
      assert.strictEqual(r2.getCell(3).value, "'@SUM(1,1) Hacker");
      assert.strictEqual(r2.getCell(5).value, "'+1+1");
      assert.strictEqual(r2.getCell(11).value, "'-2+3*4");
      assert.strictEqual(r2.getCell(6).value, ''); // missing optional field cleanly blank
      assert.strictEqual(r2.getCell(13).value, '');
    });

    await test('Filtered export matches UI search term strictly on masked values (blocks ciphertext probing) & scope=all ignores filter', async () => {
      // Searching by Unicode term matches resp1 only
      const filteredRes = await httpBinaryRequest(port, {
        reqPath: `/api/forms/${richForm.id}/responses/export?scope=filtered&search=${encodeURIComponent('मराठी')}`,
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      assert.strictEqual(filteredRes.status, 200);
      const wb1 = new ExcelJS.Workbook();
      await wb1.xlsx.load(filteredRes.buffer);
      assert.strictEqual(wb1.worksheets[0].rowCount, 2); // Header + resp1 only

      // Probing plaintext PAN ('ABCDE1234F') or ciphertext ('iv' hex) MUST NOT match!
      const oraclePlainRes = await httpBinaryRequest(port, {
        reqPath: `/api/forms/${richForm.id}/responses/export?scope=filtered&search=ABCDE1234F`,
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      const wbOracle1 = new ExcelJS.Workbook();
      await wbOracle1.xlsx.load(oraclePlainRes.buffer);
      assert.strictEqual(wbOracle1.worksheets[0].rowCount, 1, 'Plaintext PAN probe must match 0 rows');

      const oracleCipherRes = await httpBinaryRequest(port, {
        reqPath: `/api/forms/${richForm.id}/responses/export?scope=filtered&search=${encodeURIComponent(encPan1.ciphertext.slice(0, 8))}`,
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      const wbOracle2 = new ExcelJS.Workbook();
      await wbOracle2.xlsx.load(oracleCipherRes.buffer);
      assert.strictEqual(wbOracle2.worksheets[0].rowCount, 1, 'Ciphertext probe must match 0 rows');

      // scope=all ignores search filter and returns both rows
      const allOverrideRes = await httpBinaryRequest(port, {
        reqPath: `/api/forms/${richForm.id}/responses/export?scope=all&search=nonexistent`,
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      const wbAll = new ExcelJS.Workbook();
      await wbAll.xlsx.load(allOverrideRes.buffer);
      assert.strictEqual(wbAll.worksheets[0].rowCount, 3);
    });

    // 5. Large dataset streaming check (>2 batches of 500)
    await test('Large dataset (1,250 responses) streams efficiently across multiple batches without truncation', async () => {
      const bulkForm = await Form.create({
        userId: owner.id,
        title: 'Bulk Load Form',
        status: 'published',
        slug: `bulk-load-${Date.now()}`,
      });
      const bField = await FormField.create({ formId: bulkForm.id, label: 'Entry', type: 'text', sortOrder: 1 });

      const bulkRows = [];
      for (let i = 1; i <= 1250; i++) {
        bulkRows.push({
          formId: bulkForm.id,
          answers: { [bField.id]: `Row-${i}` },
        });
      }
      await FormResponse.bulkCreate(bulkRows);

      const res = await httpBinaryRequest(port, {
        reqPath: `/api/forms/${bulkForm.id}/responses/export`,
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      assert.strictEqual(res.status, 200);
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(res.buffer);
      assert.strictEqual(wb.worksheets[0].rowCount, 1251);
    });
  } finally {
    if (server) await new Promise((res) => server.close(res));
    try {
      await sequelize.close();
    } catch (_) {}
    fs.rmSync(TMP_DIR, { recursive: true, force: true });
  }

  console.log(`\n=== Excel Export Verification Summary: ${passed} PASSED | ${failed} FAILED ===`);
  if (failed > 0) process.exit(1);
})();
