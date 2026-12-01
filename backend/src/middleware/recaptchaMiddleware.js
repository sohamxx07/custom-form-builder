/**
 * Express Middleware for Google reCAPTCHA v3 Verification
 * Enforces invisible bot protection before executing sensitive controller actions.
 */

const { verifyRecaptchaToken } = require('../utils/recaptcha');

/**
 * Middleware factory requiring valid reCAPTCHA v3 token for an expected action
 *
 * @param {string} expectedAction - Action name (e.g. 'register', 'login', 'google_login', 'public_form_submit')
 * @returns {import('express').RequestHandler}
 */
function requireRecaptcha(expectedAction) {
  return async function recaptchaMiddleware(req, res, next) {
    try {
      // Testing bypass hook: only active if explicitly set on express app instance (e.g. legacy test runs)
      if (req.app?.get('skipRecaptcha') === true) {
        req.recaptcha = {
          success: true,
          score: 1.0,
          action: expectedAction,
          hostname: 'localhost',
          challengeTimestamp: new Date().toISOString(),
        };
        return next();
      }

      // 1. Extract CAPTCHA token from body or headers
      const token =
        req.body?.recaptchaToken ||
        req.body?.captchaToken ||
        req.headers['x-recaptcha-token'] ||
        null;

      if (!token) {
        return res.status(400).json({
          data: null,
          error: 'MISSING_CAPTCHA_TOKEN',
          message: 'Bot protection verification token is required.',
        });
      }

      // 2. Extract remote client IP
      const remoteIp =
        req.ip ||
        req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
        req.socket?.remoteAddress ||
        null;

      // 3. Resolve testing/mock overrides if present on express app
      const appVerifier = req.app?.get('recaptchaVerifier') || null;
      const fetchFnOverride = appVerifier?.fetchFn || req.app?.get('recaptchaFetchFn') || null;
      const secretKeyOverride = appVerifier?.secretKey || req.app?.get('recaptchaSecretKey') || null;
      const minScoreOverride = appVerifier?.minScore || null;

      // 4. Verify token
      const verification = await verifyRecaptchaToken({
        token,
        expectedAction,
        remoteIp,
        secretKeyOverride,
        fetchFnOverride,
        minScoreOverride,
      });

      // 5. Attach verification metadata to request for downstream handlers or audit logs
      req.recaptcha = verification;
      next();
    } catch (err) {
      const statusCode = err.statusCode || 400;
      return res.status(statusCode).json({
        data: null,
        error: err.code || 'CAPTCHA_VERIFICATION_FAILED',
        message: err.message || 'Bot protection verification failed.',
      });
    }
  };
}

module.exports = {
  requireRecaptcha,
};
