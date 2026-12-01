const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');
const { loginLimiter, registerLimiter } = require('../middleware/rateLimiter');
const { requireRecaptcha } = require('../middleware/recaptchaMiddleware');

// POST /api/auth/register - Register a new user (protected by rate limiter & reCAPTCHA v3)
router.post('/register', registerLimiter, requireRecaptcha('register'), authController.register);

// POST /api/auth/login - Login a user and return JWT token (protected by rate limiter & reCAPTCHA v3)
router.post('/login', loginLimiter, requireRecaptcha('login'), authController.login);

// POST /api/auth/google - Authenticate or register with Google OAuth ID token (protected by rate limiter & reCAPTCHA v3)
router.post('/google', loginLimiter, requireRecaptcha('google_login'), authController.googleAuth);

// GET /api/auth/me - Return sanitized profile & authoritative DB role for authenticated session
router.get('/me', authMiddleware, authController.getCurrentUser);

module.exports = router;
