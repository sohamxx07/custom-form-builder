const crypto = require('crypto');

const DEFAULT_TOKEN_TTL_SECONDS = 30 * 60; // 30 minutes

function getFileSigningSecret() {
  const secret = process.env.JWT_SECRET || process.env.SENSITIVE_DATA_ENCRYPTION_KEY;
  if (!secret || !String(secret).trim()) {
    throw new Error('File signing secret is not configured');
  }
  return String(secret);
}

/**
 * Generates an HMAC-SHA256 token scoped strictly to a specific uploaded filename and expiry.
 */
function signFileToken(filename, ttlSeconds = DEFAULT_TOKEN_TTL_SECONDS) {
  const safeName = String(filename || '').trim();
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${safeName}:${exp}`;
  const sig = crypto
    .createHmac('sha256', getFileSigningSecret())
    .update(payload)
    .digest('hex');
  return `${exp}.${sig}`;
}

/**
 * Verifies an HMAC-SHA256 file access token in constant time.
 */
function verifyFileToken(filename, token) {
  if (!filename || !token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [expStr, providedSig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }

  const payload = `${String(filename).trim()}:${exp}`;
  const expectedSig = crypto
    .createHmac('sha256', getFileSigningSecret())
    .update(payload)
    .digest('hex');

  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function buildSignedUploadUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.startsWith('/uploads/')) return rawUrl;
  const withoutQuery = rawUrl.split('?')[0];
  const filename = withoutQuery.replace(/^\/uploads\//, '');
  if (!filename || filename.includes('/') || filename.includes('\\')) return rawUrl;
  const token = signFileToken(filename);
  return `/uploads/${filename}?ft=${encodeURIComponent(token)}`;
}

/**
 * Enriches file answer objects/paths with short-lived signed URLs for authenticated response viewers.
 */
function attachSignedFileUrls(answersObj) {
  if (!answersObj || typeof answersObj !== 'object') return answersObj;
  const enriched = {};

  for (const [key, val] of Object.entries(answersObj)) {
    if (typeof val === 'string' && val.startsWith('/uploads/')) {
      enriched[key] = buildSignedUploadUrl(val);
    } else if (val && typeof val === 'object' && !Array.isArray(val) && typeof val.url === 'string' && val.url.startsWith('/uploads/')) {
      enriched[key] = {
        ...val,
        url: buildSignedUploadUrl(val.url),
      };
    } else {
      enriched[key] = val;
    }
  }

  return enriched;
}

module.exports = {
  signFileToken,
  verifyFileToken,
  buildSignedUploadUrl,
  attachSignedFileUrls,
};
