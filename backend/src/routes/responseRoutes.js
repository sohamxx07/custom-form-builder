const express = require('express');
const router = express.Router();
const responseController = require('../controllers/responseController');
const authMiddleware = require('../middleware/authMiddleware');
const requireCreator = require('../middleware/creatorMiddleware');

// Protect all creator response routes (Creator workspace only)
router.use(authMiddleware, requireCreator);

// GET /api/forms/:formId/responses - Get all responses for a form
router.get('/:formId/responses', responseController.getFormResponses);

// GET /api/forms/:formId/responses/export - Export responses as .xlsx (MUST precede /:responseId)
router.get('/:formId/responses/export', responseController.exportFormResponses);

// GET /api/forms/:formId/responses/:responseId - Get a single response
router.get('/:formId/responses/:responseId', responseController.getSingleResponse);

module.exports = router;
