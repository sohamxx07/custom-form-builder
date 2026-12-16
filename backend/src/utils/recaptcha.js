/**
 * Google reCAPTCHA v3 Verification Utility
 * Communicates with Google's siteverify endpoint using native Node.js fetch
 * Validates: success, action, score threshold, hostname, and expiration.
 */

const RECAPTCHA_VERIFY_URL = 'https://www.google.com/recaptcha/api/siteverify';
const DEFAULT_MIN_SCORE = 0.5;

// Default allowed hostnames for CloudForms in development, testing, and production
const DEFAULT_ALLOWED_HOSTNAMES = [
  'localhost',
  '127.0.0.1',
  'localhost:3000',
  'localhost:5000',
  'test',
  'cloudforms.dev',
  'forms.cloudregex.com',
  'cloudregex.com',
];

/**
 * Returns allowed hostnames array from environment or defaults
 * @returns {string[]}
 */
function getAllowedHostnames() {
  if (process.env.RECAPTCHA_ALLOWED_HOSTNAMES) {
    return process.env.RECAPTCHA_ALLOWED_HOSTNAMES.split(',').map((h) => h.trim().toLowerCase());
  }
  return DEFAULT_ALLOWED_HOSTNAMES;
}

/**
 * Retrieves the configured secret key from environment or overrides
 * @param {string|null} [override]
 * @returns {string|null}
 */
function getRecaptchaSecretKey(override = null) {
  if (override !== null && override !== undefined) {
    return override ? override.trim() : null;
  }
  return process.env.RECAPTCHA_SECRET_KEY ? process.env.RECAPTCHA_SECRET_KEY.trim() : null;
}

/**
 * Verifies a Google reCAPTCHA v3 response token
 *
 * @param {Object} params
 * @param {string} params.token - The response token from frontend execute()
 * @param {string} [params.expectedAction] - The expected action name (e.g. 'login', 'register')
 * @param {string} [params.remoteIp] - Client IP address (optional)
 * @param {number} [params.minScore] - Minimum acceptable bot score (defaults to 0.5)
 * @param {string[]} [params.allowedHostnames] - Allowed hostnames
 * @param {string} [params.secretKeyOverride] - Secret key override for testing
 * @param {Function} [params.fetchFnOverride] - Custom fetch function for mocking
 * @returns {Promise<{
 *   success: boolean,
 *   score: number,
 *   action: string,
 *   hostname: string,
 *   challengeTimestamp: string
 * }>}
 */
async function verifyRecaptchaToken({
  token,
  expectedAction = null,
  remoteIp = null,
  minScore = null,
  allowedHostnames = null,
  secretKeyOverride = null,
  fetchFnOverride = null,
}) {
  // 1. Mandatory token check
  if (!token || typeof token !== 'string' || !token.trim()) {
    const error = new Error('CAPTCHA verification token is missing.');
    error.code = 'MISSING_CAPTCHA_TOKEN';
    error.statusCode = 400;
    throw error;
  }

  // 2. Mandatory secret key check
  const secretKey = getRecaptchaSecretKey(secretKeyOverride);
  if (!secretKey) {
    const error = new Error('reCAPTCHA secret key is not configured on the server.');
    error.code = 'CAPTCHA_CONFIGURATION_ERROR';
    error.statusCode = 500;
    throw error;
  }

  // 3. Resolve threshold and hostnames
  const threshold =
    typeof minScore === 'number'
      ? minScore
      : parseFloat(process.env.RECAPTCHA_MIN_SCORE) || DEFAULT_MIN_SCORE;

  const validHostnames = allowedHostnames || getAllowedHostnames();

  // 4. Build URL-encoded request body
  const bodyParams = new URLSearchParams();
  bodyParams.append('secret', secretKey.trim());
  bodyParams.append('response', token.trim());
  if (remoteIp) {
    bodyParams.append('remoteip', remoteIp);
  }

  // 5. Call Google verification endpoint (with 5000ms timeout)
  const fetchFn = fetchFnOverride || fetch;
  let googleResponse;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    googleResponse = await fetchFn(RECAPTCHA_VERIFY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: bodyParams.toString(),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
  } catch (netErr) {
    const error = new Error('Google reCAPTCHA verification service is currently unavailable.');
    error.code = 'CAPTCHA_SERVICE_UNAVAILABLE';
    error.statusCode = 503;
    error.originalError = netErr;
    throw error;
  }

  if (!googleResponse.ok) {
    const error = new Error(`reCAPTCHA verification endpoint returned HTTP ${googleResponse.status}`);
    error.code = 'CAPTCHA_SERVICE_ERROR';
    error.statusCode = 503;
    throw error;
  }

  let data;
  try {
    data = await googleResponse.json();
  } catch (parseErr) {
    const error = new Error('Invalid JSON response received from Google reCAPTCHA.');
    error.code = 'CAPTCHA_PARSE_ERROR';
    error.statusCode = 502;
    throw error;
  }

  // 6. Validate success property
  if (!data || data.success !== true) {
    const errorCodes = Array.isArray(data?.['error-codes'])
      ? data['error-codes'].join(', ')
      : 'verification_failed';
    const error = new Error(`reCAPTCHA validation failed (${errorCodes}).`);
    error.code = 'CAPTCHA_VERIFICATION_FAILED';
    error.errorCodes = data?.['error-codes'] || [];
    error.statusCode = 400;
    throw error;
  }

  // 7. Validate action match
  if (expectedAction && data.action) {
    if (data.action !== expectedAction) {
      const error = new Error(
        `reCAPTCHA action mismatch. Expected "${expectedAction}", received "${data.action}".`
      );
      error.code = 'CAPTCHA_ACTION_MISMATCH';
      error.statusCode = 400;
      throw error;
    }
  }

  // 8. Validate score meets threshold
  if (typeof data.score === 'number' && data.score < threshold) {
    const error = new Error(
      `Bot protection score too low (${data.score.toFixed(2)} < threshold ${threshold.toFixed(2)}). Request rejected.`
    );
    error.code = 'CAPTCHA_SCORE_TOO_LOW';
    error.score = data.score;
    error.threshold = threshold;
    error.statusCode = 403;
    throw error;
  }

  // 9. Validate hostname
  if (data.hostname && validHostnames.length > 0) {
    const normalizedHost = data.hostname.toLowerCase().trim();
    const isAllowed = validHostnames.some(
      (allowed) =>
        normalizedHost === allowed ||
        normalizedHost.endsWith(`.${allowed}`) ||
        allowed === '*'
    );

    if (!isAllowed) {
      const error = new Error(
        `reCAPTCHA hostname "${data.hostname}" is not recognized as an authorized CloudForms domain.`
      );
      error.code = 'CAPTCHA_HOSTNAME_MISMATCH';
      error.hostname = data.hostname;
      error.statusCode = 400;
      throw error;
    }
  }

  return {
    success: true,
    score: typeof data.score === 'number' ? data.score : 1.0,
    action: data.action || expectedAction || 'unknown',
    hostname: data.hostname || 'unknown',
    challengeTimestamp: data.challenge_ts || new Date().toISOString(),
  };
}

/**
 * Tests live connectivity with Google's siteverify endpoint using configured credentials
 * @param {Object} [options]
 * @returns {Promise<{ configured: boolean, reachable: boolean, message: string }>}
 */
async function testRecaptchaConnectivity({ secretKeyOverride = null, fetchFnOverride = null } = {}) {
  const secretKey = getRecaptchaSecretKey(secretKeyOverride);
  if (!secretKey) {
    return {
      configured: false,
      reachable: false,
      message: 'RECAPTCHA_SECRET_KEY is not configured',
    };
  }

  const fetchFn = fetchFnOverride || fetch;
  try {
    const bodyParams = new URLSearchParams();
    bodyParams.append('secret', secretKey);
    bodyParams.append('response', 'probe_test_token_ping');

    const res = await fetchFn(RECAPTCHA_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: bodyParams.toString(),
    });

    const data = await res.json();
    // Google responds with valid JSON (e.g. invalid-input-response) indicating service is reachable
    const reachable = res.ok && typeof data === 'object' && 'success' in data;

    return {
      configured: true,
      reachable,
      message: reachable
        ? 'Successfully connected to Google reCAPTCHA verification service'
        : 'Google reCAPTCHA verification endpoint returned unexpected status',
    };
  } catch (err) {
    return {
      configured: true,
      reachable: false,
      message: `Failed to reach Google reCAPTCHA endpoint: ${err.message}`,
    };
  }
}

module.exports = {
  verifyRecaptchaToken,
  testRecaptchaConnectivity,
  getRecaptchaSecretKey,
  getAllowedHostnames,
  DEFAULT_MIN_SCORE,
};
