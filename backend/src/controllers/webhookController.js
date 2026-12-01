const { verifyWebhookSignature } = require('../utils/razorpay');
const { processRazorpayWebhookEvent } = require('../utils/subscriptionService');

/**
 * Handle incoming Razorpay Webhook events
 * POST /api/webhooks/razorpay
 */
const handleRazorpayWebhook = async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];

  // 1. Signature header presence check
  if (!signature) {
    return res.status(400).json({
      status: 'error',
      message: 'Missing x-razorpay-signature header',
      error: 'MISSING_SIGNATURE',
    });
  }

  // 2. Obtain raw unparsed request body Buffer
  const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body || {}), 'utf8');

  // 3. Cryptographic HMAC-SHA256 signature verification
  const secretOverride = req.webhookSecretOverride || req.app.get('webhookSecretOverride') || null;
  const isSignatureValid = verifyWebhookSignature({
    rawBody,
    signature,
    secret: secretOverride,
  });

  if (!isSignatureValid) {
    return res.status(400).json({
      status: 'error',
      message: 'Invalid webhook signature. Request rejected.',
      error: 'INVALID_SIGNATURE',
    });
  }

  // 4. Validate event payload structure
  const event = req.body || {};
  const eventId = event.id || req.headers['x-razorpay-event-id'];
  const eventType = event.event;

  if (!eventId || !eventType) {
    return res.status(400).json({
      status: 'error',
      message: 'Malformed webhook event payload (missing event id or type)',
      error: 'MALFORMED_EVENT',
    });
  }

  try {
    // 5. Centralized idempotent event processing
    const result = await processRazorpayWebhookEvent({
      eventId,
      eventType,
      payload: event.payload || {},
    });

    if (result.reason === 'DUPLICATE_EVENT') {
      return res.status(200).json({
        status: 'ok',
        duplicate: true,
        message: result.message,
      });
    }

    return res.status(200).json({
      status: 'ok',
      message: `Webhook event ${eventType} processed successfully`,
      data: result,
    });
  } catch (error) {
    console.error(`[Webhook] Error processing ${eventType} (${eventId}):`, error);
    return res.status(500).json({
      status: 'error',
      message: 'An error occurred while processing webhook event',
      error: 'INTERNAL_ERROR',
    });
  }
};

module.exports = {
  handleRazorpayWebhook,
};
