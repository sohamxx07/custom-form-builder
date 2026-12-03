# CloudForms — Environment Classification & Super Admin Analytics Scope Guide

## 1. Metadata Schema & Indexes

To reliably separate production revenue and user metrics from Razorpay Test Mode (`rzp_test_*`) and synthetic test/audit fixtures without deleting or modifying any historical records, four core tables carry non-destructive environment classification columns:

- **Tables:** `users`, `subscriptions`, `payments`, `webhook_events`
- **Columns:**
  - `isTestRecord` (`BOOLEAN`, nullable, default `NULL` at SQL migration level for pre-existing rows)
    - `false`: verified live production record (`gatewayMode = 'live'`)
    - `true`: verified Test Mode (`gatewayMode = 'test'`) or synthetic fixture (`gatewayMode = 'synthetic'`)
    - `NULL`: unclassified / deferred manual-review record (`gatewayMode = 'unknown'`)
  - `gatewayMode` (`ENUM('live', 'test', 'synthetic', 'unknown')`, non-null, default `'unknown'` at SQL migration level)
- **Indexes:** Composite index `idx_<table>_env_scope` on `('gatewayMode', 'isTestRecord')` created idempotently in [migrate.js](file:///d:/custom-form-builder/backend/src/config/migrate.js) for both SQLite and MySQL.

---

## 2. Trusted Runtime Stamping & Immutability Guards

Runtime classification is resolved exclusively on the backend in [gatewayEnvironment.js](file:///d:/custom-form-builder/backend/src/utils/gatewayEnvironment.js):

- **Never trusts client input:** Client body properties or headers (such as `isTestRecord` or `gatewayMode`) are never accepted by `resolveNewUserStamp` or `resolveNewBillingStamp`.
- **Gateway Mode Resolution (`getTrustedGatewayMode`):**
  - `process.env.RAZORPAY_KEY` starting with `rzp_live_` -> `'live'`
  - `process.env.RAZORPAY_KEY` starting with `rzp_test_` -> `'test'`
  - Otherwise -> `'unknown'`
- **Synthetic User Detection (`resolveNewUserStamp`):**
  - Emails matching `SYNTHETIC_EMAIL_DOMAIN_RE` (`@example.com`, `@example.org`, `@example.net`, `@test.com`, `@test.local`, `@invalid`, `@localhost`, `*.test`) or `googleId` starting with `google_sub_` are stamped `gatewayMode: 'synthetic', isTestRecord: true`.
  - Non-synthetic domains under `rzp_test_` receive `gatewayMode: 'test', isTestRecord: true`.
  - Non-synthetic domains under `rzp_live_` with `NODE_ENV=production` receive `gatewayMode: 'live', isTestRecord: false`; otherwise `'unknown' / null`.
- **Billing & Webhook Detection (`resolveNewBillingStamp` & `mergeTrustedBillingStamp`):**
  - Any `razorpayPaymentId` not matching `^pay_[A-Za-z0-9]{14}$`, `razorpayOrderId` not matching `^order_[A-Za-z0-9]{14}$`, `razorpaySubscriptionId` not matching `^sub_[A-Za-z0-9]{14}$`, or `eventId` not matching `^event_[A-Za-z0-9]{14}$` (including inside webhook payloads) forces `gatewayMode: 'synthetic', isTestRecord: true`.
  - Wired across [User.js](file:///d:/custom-form-builder/backend/src/models/User.js), [Subscription.js](file:///d:/custom-form-builder/backend/src/models/Subscription.js), [Payment.js](file:///d:/custom-form-builder/backend/src/models/Payment.js), [WebhookEvent.js](file:///d:/custom-form-builder/backend/src/models/WebhookEvent.js), [authController.js](file:///d:/custom-form-builder/backend/src/controllers/authController.js), [subscriptionController.js](file:///d:/custom-form-builder/backend/src/controllers/subscriptionController.js), and [subscriptionService.js](file:///d:/custom-form-builder/backend/src/utils/subscriptionService.js).
- **Sticky Update Guard (`preventSyntheticDowngradeHook`):** `beforeUpdate` hooks on all four models block accidental `'synthetic' -> 'live'` or `'test' -> 'live'` conversions unless `{ allowMetadataOverride: true }` is explicitly supplied by the classification CLI.

---

## 3. Historical Classification & Rollback CLI

CLI tool: [classify-test-records.js](file:///d:/custom-form-builder/backend/scripts/classify-test-records.js)

### Conservative Classification Rules
1. **Synthetic (`gatewayMode: 'synthetic', isTestRecord: true`):**
   - Users matching synthetic email domains or `google_sub_*` IDs.
   - Hybrid records (e.g., authentic 14-char `order_*` paired with synthetic `pay_*` IDs) and synthetic gateway/event IDs or records owned by synthetic users.
2. **Authentic Test Mode (`gatewayMode: 'test', isTestRecord: true`):**
   - Payments with strict 14-char Razorpay IDs owned by non-synthetic users whose HMAC signature cryptographically verifies against the configured `rzp_test_` secret (`RAZORPAY_SECRET`), plus their directly linked subscriptions/webhooks.
3. **Manual Review Deferred (`gatewayMode: 'unknown', isTestRecord: null`):**
   - Non-synthetic accounts (including `@cloudforms.io` accounts and non-synthetic Gmail/personal addresses without proven live or test payment proof) remain `'unknown' / NULL` automatically.

### Commands
```bash
# 1. Read-only inspection (default; executes zero DB writes even before migration)
node backend/scripts/classify-test-records.js --dry-run

# 2. Optional JSON report or isolated SQLite copy inspection
node backend/scripts/classify-test-records.js --dry-run --sqlite-path=./path/to/copy.sqlite --report=./report.json

# 3. Apply transactional backfill & generate reversible rollback JSON snapshot
node backend/scripts/classify-test-records.js --apply --confirm

# 4. Rollback metadata changes only (restores previous isTestRecord / gatewayMode values)
node backend/scripts/classify-test-records.js --rollback=./backups/classification-rollback-<timestamp>.json --confirm
```

---

## 4. Super Admin Analytics Scope & Revenue Math

### API Scope Filtering (`GET /api/admin/*`)
Implemented in [adminStatsService.js](file:///d:/custom-form-builder/backend/src/utils/adminStatsService.js) and [adminController.js](file:///d:/custom-form-builder/backend/src/controllers/adminController.js):

- `?scope=live` (**default when omitted**): Strictly `gatewayMode = 'live' AND isTestRecord = false`. Excludes `'test'`, `'synthetic'`, and `'unknown'`.
- `?scope=test`: `gatewayMode IN ('test', 'synthetic') OR isTestRecord = true`. Excludes `'live'` and `'unknown'`.
- `?scope=all`: Unrestricted combined audit scope (includes `'live'`, `'test'`, `'synthetic'`, and `'unknown'`).
- Any other `?scope=` value returns `HTTP 400` (`INVALID_ANALYTICS_SCOPE`).
- All admin responses return sanitized rows with `gatewayMode`, `isTestRecord`, and `analyticsMeta` (`{ scope, liveGatewayConfigured, currentGatewayMode, classificationBreakdown }`).

### Revenue Calculation Rules
- **Gross Collected Revenue (`grossCollectedPaise`):** Sum of `amount` for `Payment.status === 'captured'` within the active scope.
- **Refunded Adjustments (`refundedAmountPaise`):** Sum of `amount` for `Payment.status === 'refunded'` within the active scope.
- **Net Collected Revenue (`netRevenuePaise`):** `grossCollectedPaise - refundedAmountPaise`.
- `failed`, `created`, and `authorized` payments contribute `0` to collected revenue.

### Frontend UI Integration
- Scope state (`'live' | 'test' | 'all'`, default `'live'`) is managed in [AdminScopeContext.jsx](file:///d:/custom-form-builder/frontend/src/context/AdminScopeContext.jsx) and persisted across admin routes in `sessionStorage`.
- Header scope switcher & persistent warning banners live in [AdminShell.jsx](file:///d:/custom-form-builder/frontend/src/components/AdminShell.jsx), including a clear notice when Live-Mode Razorpay (`rzp_live_*`) is not configured.
- All 6 Super Admin pages pass `{ scope }` via [adminService.js](file:///d:/custom-form-builder/frontend/src/services/adminService.js) and render `AdminEnvironmentBadge` pills from [AdminShared.jsx](file:///d:/custom-form-builder/frontend/src/components/admin/AdminShared.jsx).

---

## 5. Production Environment & Gateway Notes

- Configure live Razorpay keys (`RAZORPAY_KEY=rzp_live_...`, `RAZORPAY_SECRET=...`) alongside `NODE_ENV=production` before recording production transactions.
- Current Razorpay Test credentials (`rzp_test_0ijlExrPtiV5Hx`) authenticate standard Checkout/Orders (`HTTP 200`), while Razorpay Subscriptions/AutoPay APIs (`/v1/plans`, `/v1/subscriptions`) continue returning `HTTP 401` upstream until Subscriptions activation is enabled on the Razorpay merchant account.
