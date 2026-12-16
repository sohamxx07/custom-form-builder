const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');
const { loginLimiter, registerLimiter } = require('../middleware/rateLimiter');

// POST /api/auth/register - Register a new user (protected by rate limiter)
router.post('/register', registerLimiter, authController.register);

// POST /api/auth/login - Login a user and return JWT token (protected by rate limiter)
router.post('/login', loginLimiter, authController.login);

// POST /api/auth/google - Authenticate or register with Google OAuth ID token (protected by rate limiter)
router.post('/google', loginLimiter, authController.googleAuth);

// GET /api/auth/me - Return sanitized profile & authoritative DB role for authenticated session
router.get('/me', authMiddleware, authController.getCurrentUser);

module.exports = router;
