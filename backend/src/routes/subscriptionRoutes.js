const express = require('express');
const router = express.Router();
const subscriptionController = require('../controllers/subscriptionController');
const planController = require('../controllers/planController');
const authMiddleware = require('../middleware/authMiddleware');
const requireCreator = require('../middleware/creatorMiddleware');

// Public route alias to fetch active plans
router.get('/plans', planController.getActivePlans);

// Protected routes requiring Creator authentication
router.use(authMiddleware, requireCreator);

// POST /api/subscriptions/create - Initiate an AutoPay Pro subscription
router.post('/create', subscriptionController.createSubscription);

// POST /api/subscriptions - Alias to initiate a Pro subscription
router.post('/', subscriptionController.createSubscription);

// POST /api/subscriptions/verify - Verify Razorpay payment signature & activate AutoPay subscription
router.post('/verify', subscriptionController.verifySubscriptionPayment);

// POST /api/subscriptions/manual/create-order - Initiate one-time manual payment order
router.post('/manual/create-order', subscriptionController.createManualOrder);
router.post('/create-order', subscriptionController.createManualOrder);

// POST /api/subscriptions/manual/verify - Verify one-time manual payment signature & activate Pro
router.post('/manual/verify', subscriptionController.verifyManualPayment);
router.post('/verify-order', subscriptionController.verifyManualPayment);

// POST /api/subscriptions/cancel - Cancel user's active Pro subscription
router.post('/cancel', subscriptionController.cancelSubscription);

// GET /api/subscriptions/current - Get logged-in user's current effective subscription and usage
router.get('/current', subscriptionController.getCurrentSubscription);

// GET /api/subscriptions/history - Get logged-in user's subscription history
router.get('/history', subscriptionController.getSubscriptionHistory);

// GET /api/subscriptions/payment-status - Get logged-in user's subscription payment & mandate status
router.get('/payment-status', subscriptionController.getSubscriptionPaymentStatus);

// POST /api/subscriptions/retry-payment - Retry payment for a past-due subscription
router.post('/retry-payment', subscriptionController.retrySubscriptionPayment);

// GET /api/subscriptions/razorpay-status - Protected diagnostic alias
router.get('/razorpay-status', planController.getRazorpayStatus);

module.exports = router;
