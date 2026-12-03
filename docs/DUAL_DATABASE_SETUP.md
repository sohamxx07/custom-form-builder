# CloudForms Dual-Database Setup Guide (SQLite + MySQL)

This guide documents CloudForms' centralized database architecture:
- **Local Development (`NODE_ENV=development`):** SQLite (`DB_DIALECT=sqlite`)
- **Production (`NODE_ENV=production`):** Managed MySQL 8 (`DB_DIALECT=mysql`, SSL enabled)

Production **never** falls back to SQLite when MySQL credentials are missing or invalid.

---

## 1. Environment Selection Rules & Precedence

Database configuration is centrally resolved and validated by [dbConfig.js](file:///d:/custom-form-builder/backend/src/config/dbConfig.js) and instantiated once in [db.js](file:///d:/custom-form-builder/backend/src/config/db.js).

1. **Supported dialects:** `sqlite`, `mysql` (any other `DB_DIALECT` fails startup immediately).
2. **`NODE_ENV=production`:**
   - Strictly enforces `mysql`.
   - Explicitly setting `DB_DIALECT=sqlite` causes immediate startup failure.
   - Missing or incomplete MySQL credentials (`DATABASE_URL` / `MYSQL_URL` or `DB_HOST` + `DB_NAME` + `DB_USER` + `DB_PASSWORD`) fail startup safely with credentials redacted.
   - SQLite fallback is permanently disabled.
3. **Non-production (`NODE_ENV=development` or `test`):**
   - If `DB_DIALECT` is set (`sqlite` or `mysql`), that dialect is enforced strictly (no fallback if `DB_DIALECT=mysql` has missing credentials).
   - If `DB_DIALECT` is omitted: uses `mysql` if MySQL environment variables are present, otherwise uses `sqlite` (`DB_STORAGE`).

---

## 2. Environment Variables

### Local Development (SQLite — Default)
```env
NODE_ENV=development
DB_DIALECT=sqlite
DB_STORAGE=./database.sqlite
```

### Local XAMPP MySQL Test Configuration (Isolated `cloudforms_test` Only)
Never write real database passwords into tracked files. Export variables in your shell session when running MySQL integration verification against an isolated test database:

```powershell
# PowerShell (isolated XAMPP MySQL test session)
$env:NODE_ENV="test"
$env:DB_DIALECT="mysql"
$env:TEST_MYSQL_HOST="127.0.0.1"
$env:TEST_MYSQL_PORT="3306"
$env:TEST_MYSQL_NAME="cloudforms_test"
$env:TEST_MYSQL_USER="<your-local-mysql-user>"
$env:TEST_MYSQL_PASSWORD="<your-local-mysql-password>"
$env:TEST_MYSQL_SSL="false"
```

> Both [verify-mysql-runtime.js](file:///d:/custom-form-builder/backend/scripts/verify-mysql-runtime.js) and [verify-dual-database.js](file:///d:/custom-form-builder/backend/scripts/verify-dual-database.js) enforce a strict safety guard confirming `SELECT DATABASE() === 'cloudforms_test'` before running schema or CRUD tests.

### Production (Managed MySQL 8)

**Option A — Full Connection URL (Recommended on Render / Railway / Aiven / RDS):**
```env
NODE_ENV=production
DB_DIALECT=mysql
DATABASE_URL=mysql://<DB_USER>:<DB_PASSWORD>@<DB_HOST>:3306/<DB_NAME>
DB_SSL=true
# Optional strict CA verification when your managed provider supplies a CA bundle:
# DB_SSL_REJECT_UNAUTHORIZED=true
# DB_SSL_CA=/etc/ssl/certs/ca-certificates.crt
```

**Option B — Individual Parameters:**
```env
NODE_ENV=production
DB_DIALECT=mysql
DB_HOST=your-managed-mysql-host.example.com
DB_PORT=3306
DB_NAME=cloudforms_prod
DB_USER=cloudforms_app
DB_PASSWORD=<strong-password>
DB_SSL=true
```

### Startup & Migration Controls
- `RUN_MIGRATIONS=true` (default): Runs idempotent schema checks, `sequelize.sync()`, and plan/usage baseline initialization (`initSaaSFoundation`) after `sequelize.authenticate()` succeeds cleanly.
- Set `RUN_MIGRATIONS=false` if you run schema initialization separately during CI/CD deploys.
- Check health readiness at `GET /api/health`, which verifies live DB authentication and returns safe status metadata (`{ database: { status: "connected", dialect } }`) without exposing credentials.

---

## 3. SSL Configuration Notes

- When `NODE_ENV=production` or using `DATABASE_URL` / `MYSQL_URL`, SSL defaults to **enabled** unless `DB_SSL=false` is explicitly set.
- When `DB_SSL_CA` is provided (file path or PEM string), `rejectUnauthorized` defaults to `true`. Without a custom CA certificate, set `DB_SSL_REJECT_UNAUTHORIZED=false` only if required by your cloud host.

---

## 4. Schema Migration Procedure

Schema initialization & upgrade checks live in [migrate.js](file:///d:/custom-form-builder/backend/src/config/migrate.js):
- Both SQLite (`PRAGMA table_info`, `sqlite_master`) and MySQL (`INFORMATION_SCHEMA.TABLES`, `INFORMATION_SCHEMA.COLUMNS`, `INFORMATION_SCHEMA.STATISTICS`) inspect existing schema idempotently before adding columns or indexes.
- `FormResponse.answers`, `Form.theme`, `FormField.options`, `Plan.features`, `Subscription.metadata`, and `WebhookEvent.payload` use `DataTypes.JSON` without invalid MySQL `DEFAULT` clauses and normalize parsed objects across both drivers.

Run standalone schema initialization against your target environment:
```bash
node backend/src/config/migrate.js
```

---

## 5. SQLite-to-MySQL Data Migration Procedure

Tool: [migrate-sqlite-to-mysql.js](file:///d:/custom-form-builder/backend/scripts/migrate-sqlite-to-mysql.js)

### Policy Rules
- Default policy is `--policy=non-test`, migrating `plans` plus verified `live` records (`gatewayMode = 'live' AND isTestRecord = false`) along with their child forms/fields/responses/usage rows.
- Synthetic test fixtures (`gatewayMode = 'synthetic'`) are **never** migrated automatically.
- Deferred manual-review records (`gatewayMode = 'unknown'` / `NULL`) remain excluded unless explicitly opted in with `--include-unknown` alongside `--policy=approved-all` after operator review.
- Encrypted PAN/Aadhaar values in `form_responses.answers` are structurally verified as AES-256-GCM envelopes and copied **verbatim without decrypting**.

### Commands
```bash
# 1. Default read-only dry-run (verifies SQLite integrity, dates, JSON, FKs, ciphertexts)
node backend/scripts/migrate-sqlite-to-mysql.js --source=./backend/database.sqlite --policy=non-test

# 2. Dry-run including approved test records and manually reviewed unknown accounts
node backend/scripts/migrate-sqlite-to-mysql.js --source=./backups/snapshot-.../database-....sqlite --policy=approved-all --include-unknown --report=./migration-plan.json

# 3. Execute live migration against an initialized target MySQL 8 database
node backend/scripts/migrate-sqlite-to-mysql.js --execute --source=./path/to/verified.sqlite --policy=non-test

# 4. Safe resume after partial interruption (skips existing IDs)
node backend/scripts/migrate-sqlite-to-mysql.js --execute --source=./path/to/verified.sqlite --policy=non-test --skip-existing
```

---

## 6. Backup, Recovery & Dual-Database Integration Testing

- SQLite snapshot & checksum tool: `node backend/scripts/backup-sqlite.js`
- Isolated recovery drill: `node backend/scripts/verify-backup-recovery.js`
- Isolated MySQL runtime integration suite (requires `TEST_MYSQL_*` pointing strictly to `cloudforms_test`):
  ```bash
  node backend/scripts/verify-mysql-runtime.js
  ```
- Combined Dual-Database verification suite (runs SQLite tests + static MySQL DDL + child MySQL runtime tests when `TEST_MYSQL_*` is set):
  ```bash
  node backend/scripts/verify-dual-database.js
  ```

---

## 7. Production Deployment Checklist

- [ ] Provision Managed MySQL 8 database with automated daily snapshots and point-in-time recovery.
- [ ] Set `NODE_ENV=production`, `DB_DIALECT=mysql`, `DATABASE_URL` (or `DB_HOST`/`DB_PORT`/`DB_NAME`/`DB_USER`/`DB_PASSWORD`), and `DB_SSL=true` in backend hosting secrets.
- [ ] Verify `SENSITIVE_DATA_ENCRYPTION_KEY`, `JWT_SECRET`, `RAZORPAY_KEY` (`rzp_live_*`), `RAZORPAY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `GOOGLE_CLIENT_ID`, and `RECAPTCHA_SECRET_KEY` are configured cleanly.
- [ ] Run isolated MySQL integration verification (`TEST_MYSQL_URL=... node backend/scripts/verify-dual-database.js`).
- [ ] Verify `/api/health` returns `200 OK` with `"database": { "status": "connected", "dialect": "mysql" }`.
- [ ] Provision initial Super Admin via `node backend/scripts/provision-superadmin.js --email=... --password=...` (or `--promote`).

---

## 8. Security & Troubleshooting Precautions

- **Never** set `DB_DIALECT=sqlite` in production or rely on ephemeral container disk for user data.
- **Never** log `DATABASE_URL`, `DB_PASSWORD`, `SENSITIVE_DATA_ENCRYPTION_KEY`, or decrypted PAN/Aadhaar values (`DB_LOGGING` stays `false` by default).
- If `Configuration Error: Production requires MySQL configuration` appears on boot, verify env var names match Render/cloud provider secrets before restarting.
- If `ETIMEDOUT` or `HANDSHAKE_SSL` errors occur connecting to Managed MySQL, verify VPC/IP allowlists and `DB_SSL=true` / `DB_SSL_CA` configuration.
- **XAMPP / MariaDB JSON Columns:** MariaDB 10.4 stores `JSON` columns as `LONGTEXT` with `json_valid()` constraints and may return raw JSON strings over `mysql2`; all CloudForms JSON attributes (`Form.theme`, `FormField.options`, `FormResponse.answers`, `Plan.features`, `Subscription.metadata`, `WebhookEvent.payload`) include defensive `get()` JSON parsers so behavior stays identical across SQLite, MariaDB, and MySQL 8.
- **`ONLY_FULL_GROUP_BY`:** All CloudForms `GROUP BY` aggregate queries (`getModelClassificationCounts`, `FormController.getAllForms`, `WebhookController`) group explicitly by non-aggregated columns and remain compatible with strict MySQL 8 SQL modes.
