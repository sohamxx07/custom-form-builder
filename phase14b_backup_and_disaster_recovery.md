# CloudForms – Phase 14B: Backup, Data Protection & Disaster Recovery Guide

This document defines CloudForms' verified SQLite backup procedures, upload storage protection, encryption key recovery rules, future Managed MySQL 8.0 backup plan, and non-destructive disaster recovery procedures.

---

## 1. Existing SQLite Database Inventory *(Verified Non-Sensitively)*

- **Source File:** `backend/database.sqlite` (`593,920` bytes active DB; `PRAGMA integrity_check`: `ok`)
- **Snapshot Verified At:** `2026-12-01T08:17:39.619Z` (`snapshot-20261201T081739280Z`)

| Model | Table Name | Record Count | Relationships / Foreign Keys |
| :--- | :--- | :---: | :--- |
| `User` | `users` | `384` | `HasMany Form (userId)`, `HasOne UserUsage (userId)`, `HasMany Subscription (userId)`, `HasMany Payment (userId)` |
| `UserUsage` | `user_usages` | `384` | `BelongsTo User (userId)` |
| `Plan` | `plans` | `4` | `HasMany Subscription (planId)` |
| `Form` | `forms` | `247` | `BelongsTo User (userId)`, `HasMany FormField (formId)`, `HasMany FormResponse (formId)` |
| `FormField` | `form_fields` | `239` | `BelongsTo Form (formId)` |
| `FormResponse` | `form_responses` | `179` | `BelongsTo Form (formId)` |
| `Subscription` | `subscriptions` | `495` | `BelongsTo User (userId)`, `BelongsTo Plan (planId)`, `HasMany Payment (subscriptionId)` |
| `Payment` | `payments` | `234` | `BelongsTo User (userId)`, `BelongsTo Subscription (subscriptionId)` |
| `WebhookEvent` | `webhook_events` | `243` | Standalone idempotency/event log (`eventId`, `eventType`, `status`, `payload` JSON) |

- **Sensitive Field Coverage:** `36` encrypted PAN envelopes (`_encrypted: true`, `v1`, `aes-256-gcm`) and `37` encrypted Aadhaar envelopes across `form_responses` (`0` unencrypted legacy PAN/Aadhaar entries).
- **Upload Storage Inventory:** `9` files totaling `1,820,381` bytes in `backend/uploads/`; `8` referenced directly inside `form_responses.answers` (`/uploads/<filename>`).

---

## 2. Backup Locations & Exclusion Policy

- **Local Backup Root:** `backups/` (e.g., `backups/snapshot-<YYYYMMDDTHHMMSSmmmZ>/`)
- **Snapshot Contents:**
  - `database-<timestamp>.sqlite` — Created via SQLite `VACUUM INTO` (transactional atomic copy; never mutates `backend/database.sqlite` or overwrites existing backups).
  - `uploads/` — Complete copy of `backend/uploads/` (`COPYFILE_EXCL` guarantees zero overwrite).
  - `manifest.json` — UTC timestamp, table counts, file sizes, `PRAGMA integrity_check` result, and SHA-256 checksums (zero PII, zero secrets).
- **Git Exclusion:** `.gitignore` explicitly excludes `backups/`, `*/backups/`, `*.sql.gz`, `*.backup`, `*.sqlite`, and `uploads/`. Verified with `git status --short backups`.

---

## 3. SQLite & Upload Backup Procedure

Run from `d:\custom-form-builder`:

```bash
node backend/scripts/backup-sqlite.js
```

What the script performs safely:
1. Opens the active SQLite database in read-only mode (`sqlite3.OPEN_READONLY`).
2. Allocates a unique UTC timestamp directory `backups/snapshot-<timestamp>/` (aborts if directory exists).
3. Executes SQLite `VACUUM INTO` to write a consistent point-in-time snapshot without locking out readers or altering the source file.
4. Verifies `PRAGMA integrity_check;` on the backup database (`ok` required).
5. Copies every file from `backend/uploads/` (`UPLOADS_DIR`) into the snapshot `uploads/` folder preserving exact basenames (`form_responses.answers` store `/uploads/<basename>` paths).
6. Writes SHA-256 hashes and aggregate counts to `manifest.json`.

### Upload Migration Rule (Render Persistent Disk / S3 / R2)
Because `PublicForm.jsx`, `Responses.jsx`, and `publicController.js` reference files via `/uploads/<filename>`, migrations to Render Persistent Disk (`UPLOADS_DIR=/var/data/uploads`) **must preserve exact filenames** inside the target directory so every DB response link continues to resolve.

---

## 4. Encryption Key & Production Secrets Protection

| Environment Key | Classification | Loss Impact & Recovery Rule |
| :--- | :--- | :--- |
| `SENSITIVE_DATA_ENCRYPTION_KEY` | **Critical Data Key (AES-256-GCM, 32 bytes / 64 hex chars)** | **NEVER regenerate a replacement key for existing encrypted records.** Rotating without re-encrypting makes historical PAN (`36`) and Aadhaar (`37`) envelopes permanently unreadable. |
| `JWT_SECRET` | Session Signing Secret | Loss or rotation logs out all active users cleanly; users must re-authenticate. |
| `RAZORPAY_WEBHOOK_SECRET` | Webhook HMAC Secret | Loss/rotation requires updating the matching secret in both Razorpay Dashboard Webhooks and Render env simultaneously. |
| `RAZORPAY_SECRET` | Gateway API Secret | Compromised key must be regenerated in Razorpay Dashboard and updated in Render env. |
| `RECAPTCHA_SECRET_KEY` | Bot Verification Secret | Replaceable via Google reCAPTCHA Admin console + Render env update. |
| `DATABASE_URL` / MySQL Credentials | Production DB Access | Rotate via Managed MySQL console + Render env update. |

### Recommended Secret Storage & Recovery Procedure
1. **Primary Runtime Store:** Platform secret stores (Render Environment Variables / Render Secret Files; never Vercel `VITE_*` frontend variables).
2. **Offline Vault Backup (Required Before Launch):** Store an encrypted export of the production `.env` secrets bundle in **two independent access-controlled vaults**:
   - Organization Password Manager (e.g., 1Password / Bitwarden Team Vault with MFA), AND
   - Offline encrypted archive (e.g., encrypted KeePassXC `.kdbx` or hardware-backed recovery copy retained by two CloudRegex Infotech Pvt Ltd directors).
3. **Recovering Encrypted PAN/Aadhaar Data:**
   - Ensure `SENSITIVE_DATA_ENCRYPTION_KEY` in `.env` / Render matches the original 64-hex key used at write time.
   - Restore DB records intact (`_encrypted`, `version: "v1"`, `algorithm: "aes-256-gcm"`, `iv`, `tag`, `ciphertext`, `masked`).
   - Run `node backend/scripts/verify-backup-recovery.js` (or `decryptValue()` on a sample response inside an isolated shell) to confirm authentication tags validate cleanly.

---

## 5. Future Managed MySQL 8.0 Backup Strategy *(Preparation Only)*

Once Managed MySQL 8.0 is provisioned in Phase 12 (not connected yet):
- **Automated Provider Snapshots:** Enable daily managed MySQL automated snapshots + Point-in-Time Recovery (PITR) binary logs where supported by the host.
- **Independent Off-Site Logical Backups:** Schedule daily compressed dumps at `02:00 IST` using timestamped keys (never overwriting prior dumps):
  ```bash
  mysqldump --single-transaction --routines --triggers --hex-blob \
    --set-gtid-purged=OFF --ssl-mode=REQUIRED -h "$DB_HOST" -P "$DB_PORT" \
    -u "$DB_USER" -p"$DB_PASSWORD" cloudforms_prod | gzip > "cloudforms_prod_$(date -u +%Y%m%d_%H%M%S).sql.gz"
  ```
- **Off-Site Storage & Encryption:** Upload dumps + `/var/data/uploads` incremental sync (`aws s3 sync`) to a private versioned S3 / Cloudflare R2 bucket encrypted at rest (SSE-S3 / KMS) with MFA/IAM least privilege and TLS in transit.
- **Retention Policy (GFS):** `14` daily backups, `8` weekly Sunday snapshots, `12` monthly archives.
- **Recovery Targets (Design Objectives):**
  - **RPO (Recovery Point Objective):** `<= 24 hours` with daily dumps (`<= 15 minutes` if provider PITR binlogs are enabled).
  - **RTO (Recovery Time Objective):** `<= 2 hours` for MySQL + `/var/data/uploads` restoration and smoke checks.
- **Restoration Testing Cadence:** Monthly non-destructive restore drill into a temporary staging MySQL schema verifying counts, foreign keys, and `decryptValue()`.

---

## 6. Isolated Recovery Verification Procedure

Always test recovery inside a temporary directory (`os.tmpdir()`) or staging DB—**never overwrite** `backend/database.sqlite` or production databases directly:

```bash
node backend/scripts/verify-backup-recovery.js
```

Verified checks executed on `snapshot-20261201T081739280Z` inside an isolated temp sandbox:
- Restored `.sqlite` and `9/9` upload SHA-256 checksums matched `manifest.json`.
- `PRAGMA integrity_check;` → `ok`.
- Exact table counts matched source (`384` users, `247` forms, `239` fields, `179` responses, `495` subs, `234` payments, `243` webhook events, `384` user usages, `4` plans).
- Referential integrity checks: `0` orphaned rows across all parent/child relations.
- Decryption check: `36/36` encrypted PAN values and `37/37` encrypted Aadhaar values decrypted cleanly with `SENSITIVE_DATA_ENCRYPTION_KEY`.
- Upload references: `8/8` database upload references resolved cleanly in restored `uploads/`.

---

## 7. Manual Disaster Recovery Checklist

- [ ] **Freeze Writes:** Pause Render service / maintenance mode so no split-brain writes occur during recovery.
- [ ] **Capture Pre-Recovery Snapshot:** Run backup or snapshot current broken state before restoring anything.
- [ ] **Restore Secrets First:** Verify exact original `SENSITIVE_DATA_ENCRYPTION_KEY` is present on target host.
- [ ] **Restore Database into Target:** Recover SQLite snapshot or `gunzip | mysql` into clean MySQL `cloudforms_prod` (`utf8mb4`).
- [ ] **Restore Uploads:** Copy verified snapshot `uploads/*` into target `UPLOADS_DIR` (`/var/data/uploads`) keeping exact filenames.
- [ ] **Verify Before Re-Opening Traffic:** Confirm `GET /api/health` (`200`), row counts match expected baseline, one encrypted response decrypts via creator dashboard, and uploaded files load cleanly.

---

## 8. Remaining Risks

1. **Managed MySQL Not Yet Provisioned:** Off-site daily `mysqldump` automation and PITR cannot be activated until Phase 12 provisions Managed MySQL 8.0.
2. **Local Backup Copy Only on Workstation:** Current verified snapshot resides on the local machine (`backups/`); off-site encrypted vault/bucket storage is still needed once cloud infrastructure is created.
3. **Single-Key Dependency Without Envelope Key Versioning Rotation Tooling:** Only `v1` AES-256-GCM key is supported currently; any future key rotation would require a multi-version key re-encryption migration script first.
4. **Pending SQLite-to-MySQL Production Migration:** Production deployment must migrate all 9 tables preserving primary keys and `AUTO_INCREMENT` sequences cleanly before public launch.
