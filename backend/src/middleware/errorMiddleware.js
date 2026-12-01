const INTERNAL_DB_ERROR_NAMES = new Set([
  'SequelizeDatabaseError',
  'SequelizeConnectionError',
  'SequelizeConnectionRefusedError',
  'SequelizeConnectionTimedOutError',
  'SequelizeHostNotFoundError',
  'SequelizeHostNotReachableError',
  'SequelizeAccessDeniedError',
  'SequelizeTimeoutError',
]);

/**
 * Redacts common bearer tokens, gateway keys, long hex secrets, PAN, and Aadhaar numbers from logs.
 */
const sanitizeForLog = (value) => {
  if (!value) return '';
  return String(value)
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .replace(/\brzp_(test|live)_[A-Za-z0-9]+\b/gi, 'rzp_$1_[REDACTED]')
    .replace(/\b[A-F0-9]{64}\b/gi, '[REDACTED_HEX_KEY]')
    .replace(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/g, '[REDACTED_PAN]')
    .replace(/\b[2-9][0-9]{3}[\s-]?[0-9]{4}[\s-]?[0-9]{4}\b/g, '[REDACTED_AADHAAR]');
};

/**
 * Global Error Handling Middleware
 * Catches unhandled errors from routes/controllers and ensures consistent, safe JSON responses.
 */
const errorMiddleware = (err, req, res, next) => {
  const isProd = process.env.NODE_ENV === 'production';

  // Handle Multer upload errors (expected 400 client feedback)
  if (err.name === 'MulterError') {
    console.error(`[Error] ${req.method} ${req.originalUrl} [400] (MulterError): ${sanitizeForLog(err.message)}`);
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        data: null,
        message: 'Uploaded file exceeds the maximum allowed size limit.',
      });
    }
    return res.status(400).json({
      data: null,
      message: `File upload error: ${err.message}`,
    });
  }

  // Handle Malformed JSON body in requests (expected 400 client feedback)
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    console.error(`[Error] ${req.method} ${req.originalUrl} [400] (SyntaxError): Malformed JSON payload`);
    return res.status(400).json({
      data: null,
      message: 'Malformed JSON payload in request body.',
    });
  }

  // Handle Sequelize validation errors if uncaught (expected 400 client feedback)
  if (err.name === 'SequelizeValidationError') {
    const validationMsg = err.errors?.[0]?.message || 'Database validation failed.';
    console.error(`[Error] ${req.method} ${req.originalUrl} [400] (SequelizeValidationError): ${sanitizeForLog(validationMsg)}`);
    return res.status(400).json({
      data: null,
      message: validationMsg,
    });
  }

  const isInternalDbError = INTERNAL_DB_ERROR_NAMES.has(err.name);
  const rawStatus = Number(err.statusCode || err.status) || 500;
  const statusCode = isInternalDbError ? 500 : rawStatus;

  // Always record sanitized diagnostics server-side
  console.error(
    `[Error] ${req.method} ${req.originalUrl} [${statusCode}] (${err.name || 'Error'}): ${sanitizeForLog(err.message || err)}`
  );
  if (err.stack && statusCode >= 500) {
    console.error(sanitizeForLog(err.stack));
  }

  // Unexpected 5xx or internal database errors: never expose stack traces or SQL/impl details in production
  if (statusCode >= 500) {
    return res.status(statusCode).json({
      data: null,
      message: isProd
        ? 'An internal server error occurred.'
        : err.message || 'An internal server error occurred.',
      ...(isProd ? {} : { details: err.stack }),
    });
  }

  // Explicit 4xx client errors preserve useful feedback without leaking stacks
  return res.status(statusCode).json({
    data: null,
    message: err.message || 'Request could not be processed.',
  });
};

module.exports = errorMiddleware;
module.exports.sanitizeForLog = sanitizeForLog;
