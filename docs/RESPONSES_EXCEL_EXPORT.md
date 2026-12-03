# CloudForms — Responses Excel (`.xlsx`) Export

## Overview
Authenticated form owners can export form submissions directly to a formatted Excel (`.xlsx`) workbook from the Responses workspace page. The export pipeline runs on top of `exceljs` (`ExcelJS.stream.xlsx.WorkbookWriter`) with batched database queries so large response sets do not require holding an entire DOM workbook in Node.js memory.

---

## Backend API Endpoint

- **Method & Path:** `GET /api/forms/:formId/responses/export`
- **Route Registration:** `backend/src/routes/responseRoutes.js` (registered before `GET /:formId/responses/:responseId` so `/export` never collides with `:responseId`)
- **Authentication & Authorization:**
  - Protected by `authMiddleware` (`JWT` Bearer token). Unauthenticated requests return `401 Unauthorized`.
  - Strict ownership check queries `Form.findOne({ where: { id: numericFormId, userId: req.user.id } })`. Cross-user requests or non-existent forms return `404` (`FORM_NOT_FOUND`).
  - `:formId` must match `/^\d+$/`; otherwise the endpoint returns `400` (`INVALID_FORM_ID`).

### Query Parameters

| Parameter | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `scope` | `'all' \| 'filtered'` | `'all'` | `'all'` exports all submissions for the form regardless of search/date params; `'filtered'` applies `search`, `startDate`, and `endDate` filters with UI parity. |
| `search` | string (`<= 200` chars) | `''` | Case-insensitive substring match against `FormResponse.id` or masked field answer values/filenames (only active when `scope=filtered`). |
| `startDate` | ISO date string | — | Optional inclusive lower bound on `FormResponse.createdAt` (only active when `scope=filtered`). |
| `endDate` | ISO date string | — | Optional inclusive upper bound on `FormResponse.createdAt` (only active when `scope=filtered`). |

Malformed `scope`, oversized `search`, invalid `startDate`/`endDate`, or `startDate > endDate` returns `400` (`INVALID_FILTER_PARAMETERS`).

### HTTP Response Headers
- `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- `Content-Disposition: attachment; filename="<ascii>"; filename*=UTF-8''<encoded>`
- `Cache-Control: private, no-cache, no-store, must-revalidate`
- `X-Content-Type-Options: nosniff`
- `Access-Control-Expose-Headers: Content-Disposition` configured in `backend/src/app.js` CORS middleware.

---

## Security & Data Protection

1. **PAN & Aadhaar Masking Only:**
   - Reuses `getMaskedValue` and `isEncryptedEnvelope` from `backend/src/utils/crypto.js`.
   - Sensitive fields (`pan`, `aadhaar`) are never decrypted into Excel exports, and encrypted envelope internals (`__enc`, `v`, `iv`, `tag`, `data`) are never exported raw or searchable via `?search=` (prevents ciphertext probing).
2. **Excel Formula Injection Defense:**
   - `sanitizeFormulaText` and `sanitizeHeaderText` in `backend/src/utils/excelExportService.js` inspect text values and column headers against `/^[\s\u0000-\u001F]*[=+\-@\t\r\n]/` and prepend a literal apostrophe (`'`) plus `'@'` text number format on cells when triggered.
3. **Header & Worksheet Hygiene:**
   - `sanitizeWorksheetName` strips Excel-disallowed characters (`\ / ? * [ ] :`), strips leading/trailing apostrophes, and caps sheet names at 31 characters (default `'Responses'`).
   - `buildExportFilename` strips path/control characters, caps base title length at 60 chars, and provides both ASCII fallback and RFC 5987 UTF-8 encoded filename.
   - Duplicate `FormField.label` headers are disambiguated deterministically (e.g., `Label (2)`).

---

## Workbook Layout & Streaming

- **Streaming Writer:** `streamResponsesWorkbook` reads `FormResponse` rows in `500`-row paginated chunks ordered by `createdAt DESC, id DESC` and commits each row incrementally to `ExcelJS.stream.xlsx.WorkbookWriter`.
- **Columns:** Fixed metadata columns (`Response ID`, `Submitted At`) followed by dynamic `FormField` columns ordered by `sortOrder ASC, id ASC`.
- **Formatting:**
  - Bold indigo header row (`#FFEEF2FF` fill, `#19164B` font color)
  - Frozen header row (`ySplit: 1`)
  - Auto-filter enabled across header columns (`A1:<col>1`)
  - Formatted dates (`yyyy-mm-dd hh:mm:ss`), native numbers for `number` fields, readable checkbox lists, file metadata summaries (`originalName (MIME, KB)` or `path`), and full UTF-8 Unicode support.

---

## Frontend Integration

- `frontend/src/services/responseService.js`:
  - `exportFormResponsesExcel(...)` calls `/forms/${formId}/responses/export` with `responseType: 'blob'`, extracts `Content-Disposition` UTF-8/ASCII filenames via `parseExportFilename`, parses JSON error messages wrapped inside error `Blob` responses, and triggers browser file download cleanly.
- `frontend/src/pages/Responses.jsx`:
  - Adds an accessible **Export Excel (.xlsx)** dropdown menu with **Export Filtered (N)** (when search is active) and **Export All Responses (total)**, disabled duplicate-click guard (`exportingScope`), loading spinner, and inline success/error banners.

---

## Known Limitations

- Sensitive `pan` and `aadhaar` columns intentionally contain masked placeholders in exports; unmasked decryption is not supported in `.xlsx` output by design.
- While backend generation streams in `500`-row batches via `WorkbookWriter`, the frontend downloads the workbook via Axios `responseType: 'blob'` so it can attach the Bearer JWT header and inspect structured error payloads cleanly in memory.
- Worksheet names are truncated to Excel's 31-character limit, and filenames cap the form title slug to 60 characters.

---

## Verification

Run the isolated Excel export verification suite (uses a temp SQLite database in `os.tmpdir()` and leaves `backend/database.sqlite` untouched):

```powershell
node d:\custom-form-builder\backend\scripts\verify-excel-export.js
```
