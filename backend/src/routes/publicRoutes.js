const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');
const { upload } = require('../middleware/uploadMiddleware');
const { publicSubmitLimiter, publicUploadLimiter } = require('../middleware/rateLimiter');
const { requireRecaptcha } = require('../middleware/recaptchaMiddleware');

// GET /api/public/forms/:slug - Public view of a published form (no auth required)
router.get('/forms/:slug', publicController.getPublicFormBySlug);

// POST /api/public/forms/:slug/upload - Upload an actual image or file for a question (rate-limited, no auth required)
router.post(
  '/forms/:slug/upload',
  publicUploadLimiter,
  upload.single('file'),
  publicController.uploadPublicFile
);

// POST /api/public/forms/:slug/submit - Submit answers to a published form (protected by IP rate limiter & reCAPTCHA v3)
router.post(
  '/forms/:slug/submit',
  publicSubmitLimiter,
  upload.any(),
  requireRecaptcha('public_form_submit'),
  publicController.submitPublicForm
);

module.exports = router;
