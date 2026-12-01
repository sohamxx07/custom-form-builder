const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const requireSuperAdmin = require('../middleware/superAdminMiddleware');
const adminController = require('../controllers/adminController');

// All Super Admin endpoints require valid JWT authentication AND verified database superadmin role
router.use(authMiddleware, requireSuperAdmin);

router.get('/overview', adminController.getOverview);
router.get('/users', adminController.getUsers);
router.get('/users/:userId', adminController.getUserDetails);
router.get('/subscriptions', adminController.getSubscriptions);
router.get('/payments', adminController.getPayments);
router.get('/webhooks', adminController.getWebhookEvents);

module.exports = router;
