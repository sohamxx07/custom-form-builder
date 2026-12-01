const rateLimit = require('express-rate-limit');

/**
 * Login Rate Limiter
 * Protects against brute-force credential stuffing and password guessing.
 * Allows a maximum of 5 login attempts per IP per 15 minutes.
 */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'test' ? 1000 : 5, // Limit each IP to 5 requests per windowMs in production
  skip: (req) => process.env.NODE_ENV === 'test' || Boolean(req.app?.get('skipRateLimit')),
  standardHeaders: 'draft-7', // Draft-7 RateLimit headers: `RateLimit-*`
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  statusCode: 429,
  handler: (req, res, next, options) => {
    return res.status(options.statusCode).json({
      data: null,
      message: 'Too many login attempts from this IP. Please try again after 15 minutes.',
    });
  },
  validate: {
    trustProxy: false, // Prevents express-rate-limit from throwing warnings when trust proxy is unset/set
  },
});

/**
 * Registration Rate Limiter
 * Protects registration endpoint against automated mass account creation.
 * Allows a maximum of 5 registrations per IP per 15 minutes.
 */
const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'test' ? 1000 : 5, // Limit each IP to 5 requests per windowMs in production
  skip: (req) => process.env.NODE_ENV === 'test' || Boolean(req.app?.get('skipRateLimit')),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  statusCode: 429,
  handler: (req, res, next, options) => {
    return res.status(options.statusCode).json({
      data: null,
      message: 'Too many registration attempts from this IP. Please try again after 15 minutes.',
    });
  },
  validate: {
    trustProxy: false,
  },
});

/**
 * Public Form Submission Rate Limiter
 * Protects public form submission endpoints against automated spam and DoS.
 * Allows a maximum of 10 submissions per IP per 15 minutes.
 */
const publicSubmitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'test' ? 1000 : 10, // Limit each IP to 10 submissions per windowMs
  skip: (req) => process.env.NODE_ENV === 'test' || Boolean(req.app?.get('skipRateLimit')),
  standardHeaders: 'draft-7', // Draft-7 RateLimit headers: `RateLimit-*`
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  statusCode: 429,
  handler: (req, res, next, options) => {
    return res.status(options.statusCode).json({
      data: null,
      message: 'Too many form submissions from this IP. Please try again after 15 minutes.',
    });
  },
  validate: {
    trustProxy: false,
  },
});

const publicUploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'test' ? 1000 : 20, // Limit each IP to 20 uploads per windowMs
  skip: (req) => process.env.NODE_ENV === 'test' || Boolean(req.app?.get('skipRateLimit')),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  statusCode: 429,
  handler: (req, res, next, options) => {
    return res.status(options.statusCode).json({
      data: null,
      message: 'Too many file uploads from this IP. Please try again after 15 minutes.',
    });
  },
  validate: {
    trustProxy: false,
  },
});

module.exports = {
  loginLimiter,
  registerLimiter,
  publicSubmitLimiter,
  publicUploadLimiter,
};
