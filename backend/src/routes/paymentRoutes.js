const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const authMiddleware = require('../middleware/authMiddleware');
const requireCreator = require('../middleware/creatorMiddleware');

// All payment history and invoice endpoints require Creator authentication
router.use(authMiddleware, requireCreator);

// GET /api/payments/history - Paginated payment history with filtering
router.get('/history', paymentController.getPaymentHistory);

// GET /api/payments - Alias for payment history
router.get('/', paymentController.getPaymentHistory);

// GET /api/payments/:paymentId/invoice - Download PDF payment receipt
router.get('/:paymentId/invoice', paymentController.downloadInvoice);

module.exports = router;
