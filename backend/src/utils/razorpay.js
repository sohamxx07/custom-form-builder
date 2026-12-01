/**
 * Razorpay Integration Service for CloudForms SaaS
 *
 * Provides singleton client initialization, secure credential management,
 * connection verification diagnostics, and idempotent plan synchronization.
 */
const Razorpay = require('razorpay');
const crypto = require('crypto');

/**
 * Helper to strip surrounding quotes and whitespace from environment variable strings
 */
function sanitizeEnv(val) {
  if (!val) return '';
  return String(val).trim().replace(/^["']|["']$/g, '');
}

/**
 * Read and sanitize Razorpay configuration from process.env
 */
function getCredentials() {
  const keyId = sanitizeEnv(process.env.RAZORPAY_KEY || process.env.RAZORPAY_KEY_ID);
  const keySecret = sanitizeEnv(process.env.RAZORPAY_SECRET);
  return { keyId, keySecret };
}

/**
 * Check if Razorpay API keys are configured
 * @returns {boolean}
 */
function isRazorpayConfigured() {
  const { keyId, keySecret } = getCredentials();
  return Boolean(keyId && keySecret);
}

/**
 * Validate configuration without logging or exposing secrets
 * @returns {{ isValid: boolean, error?: string }}
 */
function validateRazorpayConfig() {
  const { keyId, keySecret } = getCredentials();
  if (!keyId && !keySecret) {
    return { isValid: false, error: 'Razorpay key and secret are missing' };
  }
  if (!keyId) {
    return { isValid: false, error: 'Razorpay key (RAZORPAY_KEY) is missing' };
  }
  if (!keySecret) {
    return { isValid: false, error: 'Razorpay secret (RAZORPAY_SECRET) is missing' };
  }
  if (!keyId.startsWith('rzp_test_') && !keyId.startsWith('rzp_live_')) {
    return { isValid: false, error: 'Invalid Razorpay key ID format (expected rzp_test_* or rzp_live_*)' };
  }
  return { isValid: true };
}

/**
 * Safe public configuration representation (NEVER includes secret)
 * @returns {{ keyId: string|null, isConfigured: boolean, isTestMode: boolean|null }}
 */
function getRazorpayConfig() {
  const { keyId, keySecret } = getCredentials();
  const isConfigured = Boolean(keyId && keySecret);
  const isTestMode = keyId ? keyId.startsWith('rzp_test_') : null;

  return {
    keyId: keyId || null,
    isConfigured,
    isTestMode,
  };
}

// Singleton client cache
let clientInstance = null;
let lastKeyId = null;
let lastKeySecret = null;

/**
 * Get or initialize the Razorpay client singleton
 * @returns {Razorpay}
 */
function getRazorpayClient() {
  const { keyId, keySecret } = getCredentials();

  if (!keyId || !keySecret) {
    throw new Error('Razorpay client cannot be initialized: Missing RAZORPAY_KEY or RAZORPAY_SECRET');
  }

  // Re-create instance if credentials changed (e.g., during tests or env update)
  if (!clientInstance || lastKeyId !== keyId || lastKeySecret !== keySecret) {
    clientInstance = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
    lastKeyId = keyId;
    lastKeySecret = keySecret;
  }

  return clientInstance;
}

/**
 * Reset client cache (primarily for testing with different credentials)
 */
function resetRazorpayClient() {
  clientInstance = null;
  lastKeyId = null;
  lastKeySecret = null;
}

/**
 * Test communication with Razorpay API in a non-destructive manner.
 * Verifies credentials against universal read-only endpoints (items/orders)
 * and probes Subscriptions API status.
 *
 * @returns {Promise<{
 *   success: boolean,
 *   configured: boolean,
 *   authenticated: boolean,
 *   mode: string|null,
 *   keyId: string|null,
 *   subscriptionsActive: boolean,
 *   message: string,
 *   error?: string
 * }>}
 */
async function testConnection() {
  const validation = validateRazorpayConfig();
  if (!validation.isValid) {
    return {
      success: false,
      configured: false,
      authenticated: false,
      mode: null,
      keyId: null,
      subscriptionsActive: false,
      message: 'Razorpay is not properly configured',
      error: validation.error,
    };
  }

  const { keyId } = getCredentials();
  const isTestMode = keyId.startsWith('rzp_test_');

  try {
    const client = getRazorpayClient();

    // Universal read-only connectivity check:
    // Calling items.all({ count: 1 }) tests HTTP Basic Auth against Razorpay without modifying data.
    await client.items.all({ count: 1 });

    // Next, probe the Subscriptions Plans API to see if Subscriptions is activated on the account
    let subscriptionsActive = false;
    try {
      await client.plans.all({ count: 1 });
      subscriptionsActive = true;
    } catch (planErr) {
      // If 401 on /plans, subscriptions module is pending activation on the merchant dashboard
      subscriptionsActive = false;
    }

    return {
      success: true,
      configured: true,
      authenticated: true,
      mode: isTestMode ? 'test' : 'live',
      keyId: keyId,
      subscriptionsActive,
      message: subscriptionsActive
        ? 'Razorpay credentials verified and Subscriptions API is fully active'
        : 'Razorpay credentials verified successfully (Subscriptions feature pending activation in Razorpay Dashboard)',
    };
  } catch (err) {
    const statusCode = err.statusCode || (err.error && err.error.code) || null;
    let safeError = 'Failed to connect to Razorpay API';

    if (statusCode === 401) {
      safeError = 'Razorpay authentication failed: Invalid API Key or Secret';
    } else if (err.code === 'ENOTFOUND' || err.code === 'ETIMEDOUT') {
      safeError = 'Network error: Unable to reach Razorpay API servers';
    } else if (err.message) {
      safeError = err.message;
    }

    return {
      success: false,
      configured: true,
      authenticated: false,
      mode: isTestMode ? 'test' : 'live',
      keyId: keyId,
      subscriptionsActive: false,
      message: 'Razorpay connection test failed',
      error: safeError,
    };
  }
}

/**
 * Expected CloudForms Pro recurring plans specifications
 */
const PRO_PLAN_DEFINITIONS = {
  pro_monthly: {
    code: 'pro_monthly',
    name: 'Pro Monthly',
    description: 'Full access to CloudForms with unlimited forms, billed monthly.',
    price: 29900, // ₹299.00 in paise
    currency: 'INR',
    billingInterval: 'month',
    formLimit: -1,
    features: [
      'Unlimited Form Creations',
      'Unlimited Form Responses',
      'Advanced Field Types (PAN & Aadhaar)',
      'Priority Email Support',
      'Custom Branding & Themes',
    ],
    razorpayItem: {
      name: 'CloudForms Pro Monthly',
      amount: 29900,
      currency: 'INR',
      description: 'CloudForms Pro Monthly Subscription',
    },
    razorpayPeriod: 'monthly',
    razorpayInterval: 1,
    envFallbackKey: 'RAZORPAY_PRO_MONTHLY_PLAN_ID',
  },
  pro_yearly: {
    code: 'pro_yearly',
    name: 'Pro Yearly',
    description: 'Full access to CloudForms with unlimited forms, billed annually (save 16%).',
    price: 299900, // ₹2,999.00 in paise
    currency: 'INR',
    billingInterval: 'year',
    formLimit: -1,
    features: [
      'Unlimited Form Creations',
      'Unlimited Form Responses',
      'Advanced Field Types (PAN & Aadhaar)',
      'Priority 24/7 Support',
      'Custom Branding & Themes',
      '2 Months Free Included',
    ],
    razorpayItem: {
      name: 'CloudForms Pro Annual',
      amount: 299900,
      currency: 'INR',
      description: 'CloudForms Pro Annual Subscription',
    },
    razorpayPeriod: 'yearly',
    razorpayInterval: 1,
    envFallbackKey: 'RAZORPAY_PRO_YEARLY_PLAN_ID',
  },
};

/**
 * Idempotently synchronize CloudForms Pro Plans with Razorpay.
 * Never creates duplicate plans if already created or linked.
 *
 * @param {Object} options
 * @param {boolean} options.force - Force re-creation if existing plan ID is not found in Razorpay
 * @param {Object} options.PlanModel - Optional injection of Sequelize Plan model (for tests)
 * @returns {Promise<{
 *   success: boolean,
 *   synced: boolean,
 *   plans: Array<{ code: string, name: string, price: number, razorpayPlanId: string|null, status: string }>,
 *   warning?: string
 * }>}
 */
async function syncRazorpayPlans(options = {}) {
  const { force = false } = options;
  const Plan = options.PlanModel || require('../models').Plan;

  // 1. Ensure basic configuration is valid
  if (!isRazorpayConfigured()) {
    throw new Error('Cannot sync Razorpay plans: Razorpay credentials are not configured');
  }

  const client = getRazorpayClient();
  const syncResults = [];
  let warning = null;

  // 2. Probe if Subscriptions API is supported on this account
  let subscriptionsSupported = true;
  let existingRazorpayPlans = [];

  try {
    const plansResponse = await client.plans.all({ count: 100 });
    existingRazorpayPlans = (plansResponse && plansResponse.items) || [];
  } catch (err) {
    if (err.statusCode === 401) {
      subscriptionsSupported = false;
      warning = 'Razorpay credentials verified, but the Subscriptions/Plans feature is not activated on this Razorpay merchant account. Plan IDs remain unlinked (null) until Subscriptions are enabled in Razorpay Dashboard.';
      console.warn(`[Razorpay Sync] ${warning}`);
    } else {
      throw err;
    }
  }

  // 3. Process each Pro plan definition (monthly and yearly)
  for (const [planCode, planDef] of Object.entries(PRO_PLAN_DEFINITIONS)) {
    // Find or create the local Plan database record
    const [dbPlan] = await Plan.findOrCreate({
      where: { code: planCode },
      defaults: {
        code: planDef.code,
        name: planDef.name,
        description: planDef.description,
        price: planDef.price,
        currency: planDef.currency,
        billingInterval: planDef.billingInterval,
        formLimit: planDef.formLimit,
        features: planDef.features,
        isActive: true,
        razorpayPlanId: null,
      },
    });

    let targetPlanId = dbPlan.razorpayPlanId;

    // Check if an explicit plan ID is provided in environment variables
    const envPlanId = sanitizeEnv(process.env[planDef.envFallbackKey]);
    if (envPlanId) {
      targetPlanId = envPlanId;
    }

    if (subscriptionsSupported) {
      // Check if targetPlanId exists in Razorpay
      let alreadyExistsInRazorpay = false;
      if (targetPlanId) {
        alreadyExistsInRazorpay = existingRazorpayPlans.some((p) => p.id === targetPlanId);
      }

      // If not yet set or not found in Razorpay, search existing Razorpay plans by interval, period, amount
      if (!alreadyExistsInRazorpay) {
        const matchingPlan = existingRazorpayPlans.find((p) => {
          const item = p.item || {};
          return (
            p.period === planDef.razorpayPeriod &&
            p.interval === planDef.razorpayInterval &&
            item.amount === planDef.razorpayItem.amount &&
            item.currency === planDef.razorpayItem.currency
          );
        });

        if (matchingPlan) {
          targetPlanId = matchingPlan.id;
        } else {
          // Idempotent creation: create new plan in Razorpay
          const newPlan = await client.plans.create({
            period: planDef.razorpayPeriod,
            interval: planDef.razorpayInterval,
            item: planDef.razorpayItem,
          });
          targetPlanId = newPlan.id;
          existingRazorpayPlans.push(newPlan);
        }
      }
    } else {
      // Subscriptions not active on account: do not forge or generate placeholder/mock IDs
      targetPlanId = envPlanId || null;
    }

    // Update database record if changed
    if (dbPlan.razorpayPlanId !== targetPlanId || dbPlan.price !== planDef.price) {
      await dbPlan.update({
        razorpayPlanId: targetPlanId,
        price: planDef.price,
        currency: planDef.currency,
        billingInterval: planDef.billingInterval,
        formLimit: planDef.formLimit,
        isActive: true,
      });
    }

    syncResults.push({
      code: planCode,
      name: planDef.name,
      price: planDef.price,
      billingInterval: planDef.billingInterval,
      razorpayPlanId: targetPlanId,
      status: targetPlanId ? 'linked' : 'pending_activation',
    });
  }

  return {
    success: true,
    synced: subscriptionsSupported && syncResults.every((p) => Boolean(p.razorpayPlanId)),
    subscriptionsSupported,
    plans: syncResults,
    warning: warning || undefined,
  };
}

/**
 * Create a recurring subscription in Razorpay
 * @param {Object} params
 * @param {string} params.planId - Genuine Razorpay Plan ID (plan_xxxx)
 * @param {number} params.totalCount - Total billing cycles
 * @param {Object} [params.notes] - Custom metadata
 * @param {Object} [params.client] - Optional injected Razorpay client instance
 * @returns {Promise<Object>}
 */
async function createRazorpaySubscription({ planId, totalCount, notes = {}, client = null }) {
  if (!planId) {
    throw new Error('Razorpay Plan ID is required to create a subscription');
  }

  const rzpClient = client || getRazorpayClient();
  if (!rzpClient || !rzpClient.subscriptions || typeof rzpClient.subscriptions.create !== 'function') {
    throw new Error('Razorpay client does not support subscriptions');
  }

  return await rzpClient.subscriptions.create({
    plan_id: planId,
    total_count: totalCount,
    quantity: 1,
    customer_notify: 1,
    notes,
  });
}

/**
 * Cancel a recurring subscription in Razorpay
 *
 * Official Razorpay SDK method: client.subscriptions.cancel(subscriptionId, cancelAtCycleEnd)
 * When cancelAtCycleEnd is boolean true, Razorpay schedules cancellation at the end of the current billing cycle.
 *
 * @param {Object} params
 * @param {string} params.subscriptionId - Genuine Razorpay Subscription ID (sub_xxxx)
 * @param {boolean} [params.cancelAtCycleEnd=true] - Whether to cancel at current billing cycle end
 * @param {Object} [params.client] - Optional injected Razorpay client instance
 * @returns {Promise<Object>} Razorpay cancellation response
 */
async function cancelRazorpaySubscription({
  subscriptionId,
  cancelAtCycleEnd = true,
  client = null,
}) {
  if (!subscriptionId || typeof subscriptionId !== 'string') {
    throw new Error('Razorpay Subscription ID is required to cancel a subscription');
  }

  const rzpClient = client || getRazorpayClient();
  if (
    !rzpClient ||
    !rzpClient.subscriptions ||
    typeof rzpClient.subscriptions.cancel !== 'function'
  ) {
    throw new Error('Razorpay client does not support subscriptions');
  }

  return await rzpClient.subscriptions.cancel(
    subscriptionId.trim(),
    Boolean(cancelAtCycleEnd)
  );
}

/**
 * Get dedicated Webhook secret from process.env
 * Fails securely without falling back to RAZORPAY_SECRET
 * @returns {string}
 */
function getWebhookSecret() {
  return sanitizeEnv(process.env.RAZORPAY_WEBHOOK_SECRET);
}

/**
 * Verify Razorpay subscription payment authorization signature
 * Razorpay official subscription signature format:
 * generated_signature = hmac_sha256(razorpay_payment_id + "|" + razorpay_subscription_id, secret)
 *
 * @param {Object} params
 * @param {string} params.razorpayPaymentId
 * @param {string} params.razorpaySubscriptionId
 * @param {string} params.razorpaySignature
 * @param {string} [params.secret] - Optional secret override (for tests)
 * @returns {boolean}
 */
function verifySubscriptionPaymentSignature({
  razorpayPaymentId,
  razorpaySubscriptionId,
  razorpaySignature,
  secret = null,
}) {
  if (
    !razorpayPaymentId ||
    !razorpaySubscriptionId ||
    !razorpaySignature ||
    typeof razorpayPaymentId !== 'string' ||
    typeof razorpaySubscriptionId !== 'string' ||
    typeof razorpaySignature !== 'string'
  ) {
    return false;
  }

  const keySecret = secret || getCredentials().keySecret;
  if (!keySecret) {
    return false;
  }

  const payload = `${razorpayPaymentId.trim()}|${razorpaySubscriptionId.trim()}`;
  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(payload)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const receivedBuf = Buffer.from(razorpaySignature.trim(), 'utf8');

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

/**
 * Verify Razorpay webhook request signature against raw request body
 *
 * @param {Object} params
 * @param {Buffer|string} params.rawBody - Exact unparsed request body Buffer or UTF-8 string
 * @param {string} params.signature - Header x-razorpay-signature
 * @param {string} [params.secret] - Optional webhook secret override
 * @returns {boolean}
 */
function verifyWebhookSignature({ rawBody, signature, secret = null }) {
  if (!rawBody || !signature || typeof signature !== 'string') {
    return false;
  }

  const webhookSecret = secret || getWebhookSecret();
  if (!webhookSecret) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const receivedBuf = Buffer.from(signature.trim(), 'utf8');

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

/**
 * Create a one-time order in Razorpay for manual payments
 * @param {Object} params
 * @param {number} params.amount - Transaction amount in smallest currency unit (paise)
 * @param {string} [params.currency='INR']
 * @param {string} [params.receipt]
 * @param {Object} [params.notes]
 * @param {Object} [params.client]
 * @returns {Promise<Object>} Razorpay order entity
 */
async function createRazorpayOrder({ amount, currency = 'INR', receipt, notes = {}, client = null }) {
  if (!amount || amount <= 0) {
    throw new Error('Valid amount is required to create a Razorpay order');
  }

  const rzpClient = client || getRazorpayClient();
  if (!rzpClient || !rzpClient.orders || typeof rzpClient.orders.create !== 'function') {
    throw new Error('Razorpay client does not support orders');
  }

  return await rzpClient.orders.create({
    amount: Math.round(amount),
    currency: currency || 'INR',
    receipt: receipt || `rcpt_${Date.now()}`,
    notes,
  });
}

/**
 * Fetch a payment entity from Razorpay
 * @param {Object} params
 * @param {string} params.paymentId
 * @param {Object} [params.client]
 * @returns {Promise<Object>}
 */
async function fetchRazorpayPayment({ paymentId, client = null }) {
  if (!paymentId) {
    throw new Error('Payment ID is required to fetch payment');
  }
  const rzpClient = client || getRazorpayClient();
  return await rzpClient.payments.fetch(paymentId.trim());
}

/**
 * Fetch an order entity from Razorpay
 * @param {Object} params
 * @param {string} params.orderId
 * @param {Object} [params.client]
 * @returns {Promise<Object>}
 */
async function fetchRazorpayOrder({ orderId, client = null }) {
  if (!orderId) {
    throw new Error('Order ID is required to fetch order');
  }
  const rzpClient = client || getRazorpayClient();
  return await rzpClient.orders.fetch(orderId.trim());
}

/**
 * Verify Razorpay order payment signature for one-time manual payments
 * Razorpay official order signature format:
 * generated_signature = hmac_sha256(razorpay_order_id + "|" + razorpay_payment_id, secret)
 *
 * @param {Object} params
 * @param {string} params.razorpayOrderId
 * @param {string} params.razorpayPaymentId
 * @param {string} params.razorpaySignature
 * @param {string} [params.secret] - Optional secret override (for tests)
 * @returns {boolean}
 */
function verifyOrderPaymentSignature({
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
  secret = null,
}) {
  if (
    !razorpayOrderId ||
    !razorpayPaymentId ||
    !razorpaySignature ||
    typeof razorpayOrderId !== 'string' ||
    typeof razorpayPaymentId !== 'string' ||
    typeof razorpaySignature !== 'string'
  ) {
    return false;
  }

  const keySecret = secret || getCredentials().keySecret;
  if (!keySecret) {
    return false;
  }

  const payload = `${razorpayOrderId.trim()}|${razorpayPaymentId.trim()}`;
  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(payload)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const receivedBuf = Buffer.from(razorpaySignature.trim(), 'utf8');

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

module.exports = {
  sanitizeEnv,
  isRazorpayConfigured,
  validateRazorpayConfig,
  getRazorpayConfig,
  getRazorpayClient,
  resetRazorpayClient,
  testConnection,
  syncRazorpayPlans,
  createRazorpaySubscription,
  cancelRazorpaySubscription,
  createRazorpayOrder,
  fetchRazorpayPayment,
  fetchRazorpayOrder,
  getWebhookSecret,
  verifySubscriptionPaymentSignature,
  verifyOrderPaymentSignature,
  verifyWebhookSignature,
  PRO_PLAN_DEFINITIONS,
};
