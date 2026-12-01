const express = require('express');
const router = express.Router();
const planController = require('../controllers/planController');
const authMiddleware = require('../middleware/authMiddleware');

// Public route to view all active subscription plans
router.get('/', planController.getActivePlans);

// Protected diagnostic endpoint to verify Razorpay connection (non-public)
router.get('/razorpay-status', authMiddleware, planController.getRazorpayStatus);

module.exports = router;
