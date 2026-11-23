const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { loginLimiter } = require('../middleware/rateLimiter');

// POST /api/auth/register - Register a new user
router.post('/register', authController.register);

// POST /api/auth/login - Login a user and return JWT token (protected by IP rate limiter: max 5 / 15m)
router.post('/login', loginLimiter, authController.login);

module.exports = router;
