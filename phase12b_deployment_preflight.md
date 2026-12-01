# CloudForms – Phase 12B: Deployment Preflight & Git Preparation

**Target Production Architecture:**
- **Frontend:** Vercel (`frontend/` root directory, React + Vite SPA)
- **Backend:** Render (`backend/` root directory, Node.js + Express persistent web service)
- **Database:** Managed MySQL 8.0 (`utf8mb4` + TLS/SSL)
- **Upload Storage:** Render Persistent Disk mounted at `UPLOADS_DIR` (`/var/data/uploads`) initially, with future S3/R2 object-storage compatibility

> [!NOTE]
> No deployments, Git commits/pushes, database mutations, or live production connections were executed during this preflight.

---

## 1. Git Repository Inspection (`VERIFIED`)

- **Repository Remote (`origin`):** `https://github.com/sohamxx07/custom-form-builder.git`
- **Current Branch:** `main` (tracking `remotes/origin/main`)
- **Staged Files:** `0` (`git diff --cached --name-only` is empty)
- **Recent Commits:**
  - `954609d` `feat: initial implementation of custom form builder with backend API and frontend UI`
  - `d80506a` `feat: add backend SaaS infrastructure and frontend form builder components`
  - `26c3ad9` `feat: add initial backend and frontend implementation for custom form builder app`
  - `e922d9b` `feat: implement backend and frontend for custom form builder with theme customization and migrations`
  - `8e76ef8` `feat: initialize backend server, database config, and frontend components`

### Working Tree Files Requiring Review & Commit (`19 Modified`, `7 Untracked`)

| Category | Status | Paths |
| :--- | :--- | :--- |
| **Git & Deployment Config** | `M` / `??` | `.gitignore`, `backend/.env.example`, `frontend/.env.example`, `frontend/vercel.json` *(untracked)* |
| **Phase 11–12 Production & MySQL Prep** | `M` | `backend/server.js`, `backend/src/app.js`, `backend/src/config/db.js` *(clean in HEAD)*, `backend/src/models/FormResponse.js`, `backend/src/middleware/uploadMiddleware.js`, `backend/src/controllers/formFieldController.js`, `backend/src/controllers/publicController.js`, `backend/src/middleware/rateLimiter.js`, `backend/src/routes/publicRoutes.js` |
| **AutoPay & Dashboard UI Fixes** | `M` | `backend/src/controllers/subscriptionController.js`, `backend/src/utils/subscriptionService.js`, `frontend/src/pages/Dashboard.jsx` |
| **Phase 14A Legal Pages, 401 & Error Masking** | `M` / `??` | `backend/src/middleware/errorMiddleware.js`, `frontend/src/api/axios.js`, `frontend/src/context/AuthContext.jsx`, `frontend/src/App.jsx`, `frontend/src/components/Footer.jsx`, `frontend/src/components/LegalDocumentLayout.jsx` *(untracked)*, `frontend/src/pages/PrivacyPolicy.jsx` *(untracked)*, `frontend/src/pages/TermsOfService.jsx` *(untracked)* |
| **Phase 14B Backup Tooling & Docs** | `??` | `backend/scripts/backup-sqlite.js`, `backend/scripts/verify-backup-recovery.js`, `phase14b_backup_and_disaster_recovery.md` |

### Git Exclusion Check (`VERIFIED`)
- Verified `.gitignore` excludes `.env`, `.env.*`, `*/.env`, `*/.env.*`, `*.sqlite`, `*.sqlite3`, `*.db`, `backend/database.sqlite`, `backups/`, `*/backups/`, `*.sql.gz`, `*.backup`, `uploads/`, `*/uploads/`, and `*.log` (while retaining `.env.example`).
- `git ls-files` confirmed **zero** `.env`, `.sqlite`, `.db`, `backups/`, `uploads/`, `.pem`, or `.key` files are tracked or staged (only `.env.example` templates are tracked).

---

## 2. Deployment Configuration Findings

| Component | Status | Verified Findings & Notes |
| :--- | :--- | :--- |
| **Vercel Build & Output Settings** | `VERIFIED` *(Config Caveat)* | [frontend/package.json](file:///d:/custom-form-builder/frontend/package.json) runs `vite build` → `dist/`. [frontend/vercel.json](file:///d:/custom-form-builder/frontend/vercel.json) configures SPA rewrite `/(.*)` → `/index.html`. **Important:** Root [vercel.json](file:///d:/custom-form-builder/vercel.json) defines a multi-service Vercel topology (`backend` + `frontend`); when deploying frontend-only to Vercel and backend to Render, **Vercel Root Directory MUST be set to `frontend`** so root `vercel.json` is bypassed. |
| **Render Start Command & Node Version** | `VERIFIED` *(Action Needed)* | [backend/package.json](file:///d:/custom-form-builder/backend/package.json) uses `"start": "node server.js"`. Neither `package.json` specifies `"engines": { "node": "..." }` yet (local runtime is `v24.21.0`). Pin `NODE_VERSION=20` or `22` (Render env var or `"engines"`) so production runtime stays predictable. |
| **CORS & Frontend API Base** | `VERIFIED` | [app.js](file:///d:/custom-form-builder/backend/src/app.js) validates comma-separated `CORS_ORIGIN` when set (`Access-Control-Allow-Credentials: true`, headers include `Authorization`, `x-recaptcha-token`, `x-razorpay-signature`, `x-razorpay-event-id`). [axios.js](file:///d:/custom-form-builder/frontend/src/api/axios.js) reads `VITE_API_URL`; `PublicForm.jsx` / `Responses.jsx` read `VITE_BACKEND_URL` for uploaded files. |
| **Google OAuth & reCAPTCHA Hosts** | `PENDING` (Console) | App code reads `VITE_GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_ID` and `VITE_RECAPTCHA_SITE_KEY` / `RECAPTCHA_SECRET_KEY`. Production custom domain(s) must be added to **Google Cloud Console Authorized JavaScript origins** and **Google reCAPTCHA v3 Admin** before live auth/submissions work. |
| **Razorpay Webhook Readiness** | `VERIFIED` (Code) / `BLOCKED` (AutoPay API) | [app.js](file:///d:/custom-form-builder/backend/src/app.js#L56-L62) preserves `req.rawBody` for HMAC-SHA256 verification on `POST /api/webhooks/razorpay`. Live webhook URL must be registered in Razorpay Dashboard. Recurring AutoPay (`/v1/plans`, `/v1/subscriptions`) remains **externally blocked (`HTTP 401`)** on `rzp_test_0ijlExrPtiV5Hx`. |
| **Persistent Upload Directory** | `VERIFIED` | [uploadMiddleware.js](file:///d:/custom-form-builder/backend/src/middleware/uploadMiddleware.js) honors `process.env.UPLOADS_DIR` (`100 MB` limit), defaulting locally to `backend/uploads` and statically served at `/uploads`. Must mount a single-instance Render Persistent Disk (`min/max = 1`) at `/var/data/uploads`. |
| **Health-Check & Graceful Shutdown** | `VERIFIED` | `GET /api/health` and `GET /health` return HTTP `200`. [server.js](file:///d:/custom-form-builder/backend/server.js) traps `SIGTERM` and `SIGINT`, closing the HTTP server and Sequelize DB pool cleanly. |

---

## 3. Required Production Environment Variables *(Names Only)*

### Vercel (Frontend — Public Build-Time Only)
- `VITE_API_URL` *(Required in production: `https://<backend-domain>/api`)*
- `VITE_BACKEND_URL` *(Required in production: `https://<backend-domain>`)*
- `VITE_GOOGLE_CLIENT_ID` *(Required)*
- `VITE_RECAPTCHA_SITE_KEY` *(Required)*

### Render (Backend — Private Runtime Secrets)
- **Runtime & Proxy:** `NODE_ENV` (`production`), `PORT` *(platform-managed)*, `TRUST_PROXY` (`1`), `CORS_ORIGIN`, `UPLOADS_DIR` (`/var/data/uploads`), `NODE_VERSION` *(recommended)*
- **Database:** `DATABASE_URL` *(or `MYSQL_URL`)* **or** `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL` (`true`)
- **Security & Auth:** `JWT_SECRET`, `JWT_EXPIRES_IN`, `SENSITIVE_DATA_ENCRYPTION_KEY` *(must match existing key to keep stored PAN/Aadhaar decryptable)*, `GOOGLE_CLIENT_ID`, `RECAPTCHA_SECRET_KEY`, `RECAPTCHA_MIN_SCORE`
- **Payments:** `RAZORPAY_KEY`, `RAZORPAY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and *(only if AutoPay activated)* `RAZORPAY_PRO_MONTHLY_PLAN_ID`, `RAZORPAY_PRO_YEARLY_PLAN_ID`

---

## 4. Database Migration Readiness (`SQLite → Managed MySQL 8.0`)

Inspected Sequelize's generated MySQL DDL across all 9 models (`users`, `forms`, `form_fields`, `form_responses`, `plans`, `user_usages`, `subscriptions`, `payments`, `webhook_events`) and scanned `backend/src/` for dialect dependencies:

- **DDL & Schema Compatibility (`VERIFIED`):**
  - All 9 generated `CREATE TABLE ... ENGINE=InnoDB` statements are valid for MySQL 8.0.
  - All 6 `JSON` columns (`forms.theme`, `form_fields.options`, `form_responses.answers`, `plans.features`, `subscriptions.metadata`, `webhook_events.payload`) and both `TEXT` columns omit invalid MySQL `DEFAULT` values (no `ER_BLOB_CANT_HAVE_DEFAULT`).
  - Zero `ENUM` columns are used (all statuses use `VARCHAR(255)`).
  - Single-column `UNIQUE` indexes (`VARCHAR(255)`) stay well within MySQL 8 `InnoDB` `utf8mb4` 3072-byte index limits (`1020 bytes`).
- **Dialect-Specific Query Guards (`VERIFIED`):**
  - `PRAGMA` / `sqlite_master` statements in [migrate.js](file:///d:/custom-form-builder/backend/src/config/migrate.js#L151-L265) run **only** when `sequelize.getDialect() === 'sqlite'`.
  - `Transaction.TYPES.IMMEDIATE` in controllers/services is guarded behind `sequelize.getDialect() === 'sqlite'`, and `LOCK.UPDATE` in [subscriptionService.js](file:///d:/custom-form-builder/backend/src/utils/subscriptionService.js#L54) enables row locking automatically on MySQL.
  - Zero Postgres-only operators (`Op.iLike`) or SQLite date-function calls (`strftime`) exist.
- **Migration Prerequisites / Potential Blockers (`PENDING`):**
  1. **Not Automatically Data-Migrating:** `migrate.js` only creates tables and seeds default `free` / `pro_monthly` / `pro_yearly` plans; importing existing `database.sqlite` records (`384` users, `247` forms, `239` fields, `179` responses, `495` subs, `234` payments, `243` webhook events, `384` user usages, `4` plans) requires ordered FK insertion + `AUTO_INCREMENT` reset.
  2. **Encryption Key Continuity:** Production `SENSITIVE_DATA_ENCRYPTION_KEY` **must** match the key that encrypted the `36` PAN and `37` Aadhaar envelopes currently in SQLite.
  3. **Verified SQLite Backup Intact:** `backups/snapshot-20261201T081739280Z/` remains untouched and verified (`integrityCheck: "ok"`).

---

## 5. Security Audit Summary

| Check | Status | Details |
| :--- | :--- | :--- |
| Backend secrets absent from frontend | `VERIFIED` | Frontend bundle (`dist/assets/*.js`) verified clean; only `VITE_*` public vars bundled; `.env` excluded from Git. |
| `.env`, SQLite, backups & uploads excluded from Git | `VERIFIED` | Verified in `.gitignore` and `git ls-files`. |
| Production 500 error masking & log redaction | `VERIFIED` | [errorMiddleware.js](file:///d:/custom-form-builder/backend/src/middleware/errorMiddleware.js) masks `>= 500` and Sequelize DB errors in `production` and redacts tokens, keys, PAN, and Aadhaar in logs. |
| Expired/invalid JWT client handling | `VERIFIED` | [axios.js](file:///d:/custom-form-builder/frontend/src/api/axios.js) clears expired auth without interrupting `/public/*` routes or creating `/login` redirect loops. |
| Remaining security / legal blockers before public launch | `BLOCKED` / `PENDING` | (1) `backend/src/controllers/*` local `500` catches return generic messages cleanly; (2) Draft `/privacy` & `/terms` pages require legal sign-off; (3) Managed MySQL TLS, live `CORS_ORIGIN`, live reCAPTCHA/OAuth domain allowlists, and production HTTPS certificates await Phase 12 provisioning. |

---

## 6. Verification Classification & Exact Deployment Checklist

### Classification Summary
- **`VERIFIED`:** Git cleanliness & `.gitignore`, `vite build`, [frontend/vercel.json](file:///d:/custom-form-builder/frontend/vercel.json), `CORS_ORIGIN`/`TRUST_PROXY`/`UPLOADS_DIR`, `/api/health` & shutdown hooks, generated MySQL 8 DDL across all 9 tables, dialect-specific query guards, Axios `401` handling, prod error masking, and Phase 14B SQLite + upload backup (`snapshot-20261201T081739280Z`).
- **`PENDING` (Ready to Execute When Deploying):** Committing/pushing working tree changes, provisioning Managed MySQL 8.0 + off-site backups, configuring Render + Persistent Disk + Vercel (`Root Directory: frontend`), migrating SQLite rows & copying `uploads/*`, setting live env vars, updating Google OAuth / reCAPTCHA / Razorpay webhook domains, legal review of `/privacy` & `/terms`.
- **`BLOCKED`:** Live Razorpay AutoPay (`/v1/plans`, `/v1/subscriptions` returns `HTTP 401` on `rzp_test_0ijlExrPtiV5Hx`), live Vercel/Render/MySQL verification, and live Chrome responsive verification (`DevToolsActivePort` unavailable locally).

### Ordered Deployment Execution Checklist *(Do Not Run Until Approved)*
1. **Review & Commit:** Inspect `git diff`, commit tracked changes + new Phase 14A/14B files (keeping `backups/` and `.env` untracked), and push `main` to `origin`.
2. **Provision Managed MySQL 8.0:** Create `cloudforms_prod` (`utf8mb4`), enforce SSL, enable automated snapshots, and copy `DATABASE_URL`.
3. **Deploy Render Backend:** Connect GitHub repo with Root Directory `backend`, Start Command `npm start`, Persistent Disk mounted at `/var/data/uploads`, `UPLOADS_DIR=/var/data/uploads`, `NODE_ENV=production`, `TRUST_PROXY=1`, `CORS_ORIGIN`, `DATABASE_URL`, exact `SENSITIVE_DATA_ENCRYPTION_KEY`, and backend secrets.
4. **Migrate Schema, Data & Uploads:** Copy `backups/snapshot-20261201T081739280Z/uploads/*` to `/var/data/uploads/`, initialize schema via `node backend/src/config/migrate.js`, import ordered SQLite rows (preserving IDs and updating `AUTO_INCREMENT`), and spot-check row counts + `decryptValue()`.
5. **Deploy Vercel Frontend:** Import repo with **Root Directory = `frontend`**, Build `npm run build`, Output `dist`, and configure `VITE_API_URL`, `VITE_BACKEND_URL`, `VITE_GOOGLE_CLIENT_ID`, and `VITE_RECAPTCHA_SITE_KEY`.
6. **Configure External Consoles:** Add production domain(s) to Google OAuth Authorized JavaScript origins & Google reCAPTCHA v3 Admin; register `https://<backend-domain>/api/webhooks/razorpay` with matching `RAZORPAY_WEBHOOK_SECRET` in Razorpay Webhooks.
7. **Post-Deploy Verification (Phase 13):** Verify `/api/health`, HTTPS/CORS, email & Google auth, reCAPTCHA, form CRUD/uploads, PAN/Aadhaar decryption, Manual Renewal webhook/invoice, and `/privacy` + `/terms` routes across desktop and mobile.
