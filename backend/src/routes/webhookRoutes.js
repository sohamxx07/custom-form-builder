const express = require('express');
const router = express.Router();
const webhookController = require('../controllers/webhookController');

// POST /api/webhooks/razorpay - Public webhook endpoint (signature verified via HMAC-SHA256, no JWT)
router.post('/razorpay', webhookController.handleRazorpayWebhook);

module.exports = router;
