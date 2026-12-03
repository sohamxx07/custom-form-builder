import api from '../api/axios';

/**
 * Parses attachment filename safely from Content-Disposition header (supports RFC 5987 UTF-8).
 */
export function parseExportFilename(contentDisposition, fallbackName = 'CloudForms-Responses.xlsx') {
  if (!contentDisposition || typeof contentDisposition !== 'string') {
    return fallbackName;
  }

  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;\n]+)/i);
  if (utf8Match && utf8Match[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch (_) {
      // Fallback to ASCII filename below
    }
  }

  const asciiMatch = contentDisposition.match(/filename="?([^";\n]+)"?/i);
  if (asciiMatch && asciiMatch[1]) {
    return asciiMatch[1].trim();
  }

  return fallbackName;
}

/**
 * Triggers a browser download for a Blob.
 */
export function triggerBrowserFileDownload(blob, filename) {
  const blobUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => {
    window.URL.revokeObjectURL(blobUrl);
  }, 1000);
}

/**
 * Requests an authenticated .xlsx workbook export for a form owner and triggers download.
 */
export async function exportFormResponsesExcel({
  formId,
  scope = 'all',
  search = '',
  startDate = '',
  endDate = '',
  formTitle = '',
}) {
  const params = { scope };
  if (scope === 'filtered') {
    if (search && search.trim()) params.search = search.trim();
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
  }

  try {
    const response = await api.get(`/forms/${formId}/responses/export`, {
      params,
      responseType: 'blob',
    });

    const contentType = String(response.headers?.['content-type'] || '').toLowerCase();
    if (contentType.includes('application/json') && response.data instanceof Blob) {
      const text = await response.data.text();
      const parsed = JSON.parse(text);
      throw new Error(parsed.message || 'Failed to export Excel file.');
    }

    const fallbackDate = new Date().toISOString().slice(0, 10);
    const safeTitle = String(formTitle || 'Form').replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 40) || 'Form';
    const filename = parseExportFilename(
      response.headers?.['content-disposition'],
      `CloudForms-${safeTitle}-Responses-${fallbackDate}.xlsx`
    );

    const excelBlob =
      response.data instanceof Blob
        ? response.data
        : new Blob([response.data], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          });

    triggerBrowserFileDownload(excelBlob, filename);
    return { filename };
  } catch (err) {
    if (err.response?.data instanceof Blob) {
      let parsedMsg = null;
      try {
        const text = await err.response.data.text();
        const parsed = JSON.parse(text);
        parsedMsg = parsed.message || null;
      } catch (_) {
        parsedMsg = null;
      }
      if (parsedMsg) {
        const enriched = new Error(parsedMsg);
        enriched.status = err.response.status;
        throw enriched;
      }
    }
    throw err;
  }
}
