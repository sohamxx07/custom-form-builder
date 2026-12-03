/**
 * CloudForms Secure Excel (.xlsx) Export Service
 *
 * Generates ExcelJS workbooks using WorkbookWriter streaming for memory efficiency:
 * - Dynamic columns ordered by FormField.sortOrder
 * - Formula injection protection (escapes =, +, -, @, tab, CR, LF prefixes)
 * - Masked PAN/Aadhaar values only (never decrypts sensitive values or exposes ciphertext)
 * - Full UTF-8 Unicode support (English, Marathi, Hindi, special characters)
 */

const ExcelJS = require('exceljs');
const { getMaskedValue, isEncryptedEnvelope } = require('./crypto');

const FORMULA_TRIGGER_RE = /^[\s\u0000-\u001F]*[=+\-@\t\r\n]/;

/**
 * Neutralizes spreadsheet formula injection by prepending a literal apostrophe
 * when a string begins with dangerous formula trigger characters (=, +, -, @, tab, CR, LF).
 */
function sanitizeFormulaText(raw) {
  if (raw === null || raw === undefined) return '';
  const str = String(raw);
  if (str.length === 0) return '';
  if (FORMULA_TRIGGER_RE.test(str)) {
    return `'${str}`;
  }
  return str;
}

/**
 * Sanitizes a column header label safely against empty labels or formula prefixes.
 */
function sanitizeHeaderText(label, fallback = 'Field') {
  const cleaned = String(label || '').replace(/[\r\n\t]+/g, ' ').trim();
  return sanitizeFormulaText(cleaned || fallback);
}

/**
 * Sanitizes worksheet names to comply with Excel rules:
 * max 31 chars, no \ / ? * [ ] : characters, no leading/trailing apostrophes.
 */
function sanitizeWorksheetName(formTitle) {
  const cleaned = String(formTitle || '')
    .replace(/[\\/?*\[\]:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^'+|'+$/g, '');
  const truncated = cleaned.slice(0, 31).trim().replace(/'+$/g, '');
  return truncated || 'Responses';
}

/**
 * Builds both ASCII fallback and UTF-8 RFC 5987 Content-Disposition filename parts.
 */
function buildExportFilename(formTitle, formSlug, now = new Date()) {
  const datePart = now.toISOString().slice(0, 10);
  const baseRaw = String(formTitle || formSlug || 'Form')
    .replace(/[\\/?*:"<>|\r\n\t]+/g, ' ')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);

  const utf8Base = baseRaw || 'Form';
  const asciiBase =
    utf8Base
      .replace(/[^\x20-\x7E]/g, '')
      .replace(/[^A-Za-z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') ||
    (formSlug ? String(formSlug).replace(/[^A-Za-z0-9_-]/g, '-') : 'Form');

  return {
    asciiFilename: `CloudForms-${asciiBase}-Responses-${datePart}.xlsx`,
    utf8Filename: `CloudForms-${utf8Base}-Responses-${datePart}.xlsx`,
  };
}

/**
 * Safely parses FormResponse.answers into a plain JS object without crashing.
 */
function parseAnswersSafely(rawAnswers) {
  if (!rawAnswers) return {};
  if (typeof rawAnswers === 'string') {
    try {
      const parsed = JSON.parse(rawAnswers);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  }
  return typeof rawAnswers === 'object' ? rawAnswers : {};
}

/**
 * Returns masked answers object mirroring responseController behavior cleanly.
 */
function maskAnswersObject(answersObj, fields) {
  if (!answersObj || typeof answersObj !== 'object') return {};
  const fieldMap = new Map();
  (fields || []).forEach((f) => fieldMap.set(String(f.id), f));

  const masked = {};
  for (const [key, val] of Object.entries(answersObj)) {
    const field = fieldMap.get(String(key));
    if ((field && (field.type === 'pan' || field.type === 'aadhaar')) || isEncryptedEnvelope(val)) {
      masked[key] = getMaskedValue(val, field?.type);
    } else {
      masked[key] = val;
    }
  }
  return masked;
}

/**
 * Parses and validates optional export filter query parameters.
 */
function parseResponseFilters(query = {}) {
  const rawScope = query.scope !== undefined ? String(query.scope).trim().toLowerCase() : null;
  if (rawScope && rawScope !== 'all' && rawScope !== 'filtered') {
    return { valid: false, error: 'Invalid scope parameter. Expected "all" or "filtered".' };
  }

  const rawSearch = query.search !== undefined ? query.search : '';
  if (typeof rawSearch !== 'string' || rawSearch.length > 200) {
    return { valid: false, error: 'Invalid search filter parameter.' };
  }

  let startDate = null;
  let endDate = null;

  if (query.startDate) {
    const rawStart = String(query.startDate).trim();
    const d = new Date(rawStart);
    if (Number.isNaN(d.getTime())) {
      return { valid: false, error: 'Invalid startDate filter format.' };
    }
    startDate = d;
  }

  if (query.endDate) {
    const rawEnd = String(query.endDate).trim();
    const d = /^\d{4}-\d{2}-\d{2}$/.test(rawEnd)
      ? new Date(`${rawEnd}T23:59:59.999Z`)
      : new Date(rawEnd);
    if (Number.isNaN(d.getTime())) {
      return { valid: false, error: 'Invalid endDate filter format.' };
    }
    endDate = d;
  }

  if (startDate && endDate && startDate.getTime() > endDate.getTime()) {
    return { valid: false, error: 'startDate cannot be later than endDate.' };
  }

  const effectiveScope = rawScope || (rawSearch.trim() || startDate || endDate ? 'filtered' : 'all');

  return {
    valid: true,
    scope: effectiveScope,
    search: effectiveScope === 'all' ? '' : rawSearch.trim(),
    startDate: effectiveScope === 'all' ? null : startDate,
    endDate: effectiveScope === 'all' ? null : endDate,
  };
}

/**
 * Applies the exact same filter conditions as the Responses UI against MASKED answers only.
 */
function doesResponseMatchFilters(response, maskedAnswers, { search = '', startDate = null, endDate = null } = {}) {
  if (startDate || endDate) {
    const createdMs = new Date(response.createdAt).getTime();
    if (startDate && createdMs < startDate.getTime()) return false;
    if (endDate && createdMs > endDate.getTime()) return false;
  }

  if (search) {
    const term = search.toLowerCase();
    if (String(response.id).includes(term)) return true;

    const matchAny = Object.values(maskedAnswers || {}).some((val) => {
      if (val === null || val === undefined) return false;
      if (typeof val === 'string') return val.toLowerCase().includes(term);
      if (Array.isArray(val)) return val.some((v) => String(v).toLowerCase().includes(term));
      if (typeof val === 'number') return String(val).includes(term);
      if (typeof val === 'object') {
        return String(val.fileName || val.originalName || '').toLowerCase().includes(term);
      }
      return false;
    });

    if (!matchAny) return false;
  }

  return true;
}

/**
 * Converts a single FormField answer into a safe Excel cell value and formatting hint.
 */
function formatFieldCellForExcel(field, rawValue) {
  if (rawValue === null || rawValue === undefined || rawValue === '') {
    return { value: '', cellType: 'text' };
  }

  // Mandatory PII masking: never decrypt or output encryption envelopes
  if ((field && (field.type === 'pan' || field.type === 'aadhaar')) || isEncryptedEnvelope(rawValue)) {
    const masked = getMaskedValue(rawValue, field?.type);
    return { value: sanitizeFormulaText(masked), cellType: 'text' };
  }

  if (field?.type === 'number') {
    const str = String(rawValue).trim();
    if (/^-?\d+(\.\d+)?$/.test(str)) {
      const num = Number(str);
      if (Number.isFinite(num)) {
        return { value: num, cellType: 'number' };
      }
    }
    return { value: sanitizeFormulaText(str), cellType: 'text' };
  }

  if (field?.type === 'checkbox') {
    const items = Array.isArray(rawValue) ? rawValue : [rawValue];
    const cleanItems = items
      .filter((item) => item !== null && item !== undefined && String(item).trim() !== '')
      .map((item) => String(item));
    return { value: sanitizeFormulaText(cleanItems.join(', ')), cellType: 'text' };
  }

  if (field?.type === 'date') {
    const str = String(rawValue).trim();
    const ymdMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (ymdMatch) {
      const dt = new Date(Date.UTC(Number(ymdMatch[1]), Number(ymdMatch[2]) - 1, Number(ymdMatch[3])));
      if (!Number.isNaN(dt.getTime())) {
        return { value: dt, cellType: 'date' };
      }
    }
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime()) && !FORMULA_TRIGGER_RE.test(str)) {
      return { value: parsed, cellType: 'date' };
    }
    return { value: sanitizeFormulaText(str), cellType: 'text' };
  }

  if (field?.type === 'file') {
    if (typeof rawValue === 'object' && !Array.isArray(rawValue)) {
      const name = rawValue.fileName || rawValue.originalName || rawValue.name || 'Uploaded File';
      const sizeStr = rawValue.size ? ` (${(Number(rawValue.size) / 1024).toFixed(1)} KB)` : '';
      return { value: sanitizeFormulaText(`${name}${sizeStr}`), cellType: 'text' };
    }
    const str = String(rawValue).trim();
    const fileName = str.includes('/') ? str.split('/').pop() : str;
    return { value: sanitizeFormulaText(fileName), cellType: 'text' };
  }

  if (typeof rawValue === 'object') {
    return { value: sanitizeFormulaText(JSON.stringify(rawValue)), cellType: 'text' };
  }

  return { value: sanitizeFormulaText(rawValue), cellType: 'text' };
}

function estimateColumnWidth(field, headerText) {
  const labelLen = String(headerText || '').length + 4;
  let typeMin = 18;
  if (field.type === 'textarea') typeMin = 36;
  else if (field.type === 'email' || field.type === 'file') typeMin = 28;
  else if (field.type === 'checkbox') typeMin = 26;
  else if (field.type === 'pan' || field.type === 'aadhaar' || field.type === 'date') typeMin = 18;
  else if (field.type === 'number') typeMin = 15;
  return Math.min(45, Math.max(typeMin, labelLen));
}

/**
 * Streams form responses into an ExcelJS WorkbookWriter directly into outputStream.
 */
async function streamResponsesWorkbook({
  form,
  fields = [],
  fetchBatch,
  outputStream,
  filters = {},
  batchSize = 500,
}) {
  const workbookWriter = new ExcelJS.stream.xlsx.WorkbookWriter({
    stream: outputStream,
    useStyles: true,
    useSharedStrings: true,
  });

  workbookWriter.creator = 'CloudForms';
  workbookWriter.created = new Date();

  const sheetName = sanitizeWorksheetName(form?.title);
  const worksheet = workbookWriter.addWorksheet(sheetName, {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  // Deduplicate display headers visually while keeping unique field_<id> keys
  const seenHeaderCounts = new Map();
  const fieldColumns = fields.map((field, index) => {
    const baseHeader = sanitizeHeaderText(field.label, `Field ${index + 1}`);
    const seen = seenHeaderCounts.get(baseHeader) || 0;
    seenHeaderCounts.set(baseHeader, seen + 1);
    const displayHeader = seen === 0 ? baseHeader : `${baseHeader} (${seen + 1})`;
    return {
      field,
      key: `field_${field.id}`,
      header: displayHeader,
      width: estimateColumnWidth(field, displayHeader),
    };
  });

  const columns = [
    { header: 'Response ID', key: 'responseId', width: 14 },
    { header: 'Submitted At', key: 'submittedAt', width: 22 },
    ...fieldColumns.map((fc) => ({
      header: fc.header,
      key: fc.key,
      width: fc.width,
    })),
  ];

  worksheet.columns = columns;

  // Apply clean, lightweight styling to frozen header row & enable autoFilter
  const headerRow = worksheet.getRow(1);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, size: 11, color: { argb: 'FF19164B' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFEEF2FF' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFC7D2FE' } },
      bottom: { style: 'medium', color: { argb: 'FF5428D8' } },
      left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
    };
  });
  headerRow.commit();

  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: columns.length },
  };

  let offset = 0;
  let exportedCount = 0;
  const thinCellBorder = {
    bottom: { style: 'hair', color: { argb: 'FFE2E8F0' } },
    right: { style: 'hair', color: { argb: 'FFF1F5F9' } },
  };

  while (true) {
    const batch = await fetchBatch(batchSize, offset);
    if (!batch || batch.length === 0) break;

    for (const resp of batch) {
      const answersObj = parseAnswersSafely(resp.answers);
      const maskedAnswers = maskAnswersObject(answersObj, fields);

      if (!doesResponseMatchFilters(resp, maskedAnswers, filters)) {
        continue;
      }

      const submittedDate = resp.createdAt ? new Date(resp.createdAt) : null;
      const rowValues = {
        responseId: Number(resp.id),
        submittedAt: submittedDate && !Number.isNaN(submittedDate.getTime()) ? submittedDate : '',
      };

      const cellMetaByKey = {};
      for (const fc of fieldColumns) {
        const rawVal =
          maskedAnswers[fc.field.id] !== undefined
            ? maskedAnswers[fc.field.id]
            : maskedAnswers[String(fc.field.id)];
        const formatted = formatFieldCellForExcel(fc.field, rawVal);
        rowValues[fc.key] = formatted.value;
        cellMetaByKey[fc.key] = formatted.cellType;
      }

      const row = worksheet.addRow(rowValues);
      row.getCell('responseId').alignment = { vertical: 'top', horizontal: 'left' };
      row.getCell('responseId').numFmt = '0';
      row.getCell('responseId').border = thinCellBorder;

      const dtCell = row.getCell('submittedAt');
      if (rowValues.submittedAt instanceof Date) {
        dtCell.numFmt = 'yyyy-mm-dd hh:mm:ss';
      }
      dtCell.alignment = { vertical: 'top', horizontal: 'left' };
      dtCell.border = thinCellBorder;

      for (const fc of fieldColumns) {
        const cell = row.getCell(fc.key);
        const cType = cellMetaByKey[fc.key];
        if (cType === 'date' && rowValues[fc.key] instanceof Date) {
          cell.numFmt = 'yyyy-mm-dd';
        } else if (cType === 'text') {
          cell.numFmt = '@';
        }
        cell.alignment = {
          vertical: 'top',
          horizontal: cType === 'number' ? 'right' : 'left',
          wrapText: fc.field.type === 'textarea',
        };
        cell.border = thinCellBorder;
      }

      row.commit();
      exportedCount++;
    }

    if (batch.length < batchSize) break;
    offset += batchSize;
  }

  worksheet.commit();
  await workbookWriter.commit();

  return { exportedCount };
}

module.exports = {
  FORMULA_TRIGGER_RE,
  sanitizeFormulaText,
  sanitizeHeaderText,
  sanitizeWorksheetName,
  buildExportFilename,
  parseAnswersSafely,
  maskAnswersObject,
  parseResponseFilters,
  doesResponseMatchFilters,
  formatFieldCellForExcel,
  streamResponsesWorkbook,
};
