/**
 * Trusted server-side environment & gateway mode classification helpers.
 * Never reads classification flags from client request bodies or headers.
 */

const VALID_GATEWAY_MODES = ['live', 'test', 'synthetic', 'unknown'];

const SYNTHETIC_EMAIL_DOMAIN_RE = /(@(example\.(com|org|net)|test\.(com|local)|invalid|localhost)$|\.test$)/i;

/**
 * Resolves the active Razorpay gateway mode purely from backend environment variables.
 */
function getTrustedGatewayMode() {
  const key = String(process.env.RAZORPAY_KEY || '').trim();
  if (key.startsWith('rzp_live_')) return 'live';
  if (key.startsWith('rzp_test_')) return 'test';
  return 'unknown';
}

function isLiveGatewayConfigured() {
  const key = String(process.env.RAZORPAY_KEY || '').trim();
  const secret = String(process.env.RAZORPAY_SECRET || '').trim();
  return key.startsWith('rzp_live_') && secret.length > 0;
}

function isSyntheticEmail(email) {
  return Boolean(email && SYNTHETIC_EMAIL_DOMAIN_RE.test(String(email).trim().toLowerCase()));
}

function isSyntheticGoogleId(googleId) {
  return Boolean(googleId && String(googleId).startsWith('google_sub_'));
}

function isSyntheticGatewayId(val, kind) {
  if (!val) return false;
  const str = String(val).trim();
  if (kind === 'payment') return !/^pay_[A-Za-z0-9]{14}$/.test(str);
  if (kind === 'order') return !/^order_[A-Za-z0-9]{14}$/.test(str);
  if (kind === 'subscription') return !/^sub_[A-Za-z0-9]{14}$/.test(str);
  if (kind === 'event') return !/^event_[A-Za-z0-9]{14}$/.test(str);
  return str.includes('mock') || str.includes('test');
}

/**
 * Determines trusted stamp for newly created User accounts.
 */
function resolveNewUserStamp({ email, googleId } = {}) {
  if (isSyntheticEmail(email) || isSyntheticGoogleId(googleId)) {
    return { gatewayMode: 'synthetic', isTestRecord: true };
  }

  const gwMode = getTrustedGatewayMode();
  if (gwMode === 'live' && process.env.NODE_ENV === 'production') {
    return { gatewayMode: 'live', isTestRecord: false };
  }
  if (gwMode === 'test') {
    return { gatewayMode: 'test', isTestRecord: true };
  }
  return { gatewayMode: 'unknown', isTestRecord: null };
}

/**
 * Determines trusted stamp for newly created Subscription, Payment, or WebhookEvent rows.
 */
function resolveNewBillingStamp({
  razorpayPaymentId,
  razorpayOrderId,
  razorpaySubscriptionId,
  eventId,
  payload,
} = {}) {
  if (
    isSyntheticGatewayId(razorpayPaymentId, 'payment') ||
    isSyntheticGatewayId(razorpayOrderId, 'order') ||
    isSyntheticGatewayId(razorpaySubscriptionId, 'subscription') ||
    isSyntheticGatewayId(eventId, 'event')
  ) {
    return { gatewayMode: 'synthetic', isTestRecord: true };
  }

  if (payload && typeof payload === 'object') {
    const innerPayload = payload.payload && typeof payload.payload === 'object' ? payload.payload : payload;
    const pEntId = innerPayload?.payment?.entity?.id;
    const sEntId = innerPayload?.subscription?.entity?.id;
    const oEntId = innerPayload?.order?.entity?.id;
    if (
      isSyntheticGatewayId(pEntId, 'payment') ||
      isSyntheticGatewayId(sEntId, 'subscription') ||
      isSyntheticGatewayId(oEntId, 'order')
    ) {
      return { gatewayMode: 'synthetic', isTestRecord: true };
    }
  }

  const gwMode = getTrustedGatewayMode();
  if (gwMode === 'live') {
    return { gatewayMode: 'live', isTestRecord: false };
  }
  if (gwMode === 'test') {
    return { gatewayMode: 'test', isTestRecord: true };
  }
  return { gatewayMode: 'unknown', isTestRecord: null };
}

/**
 * Sticky environment stamp combiner: never lets an update convert synthetic/test to live.
 */
function mergeTrustedBillingStamp(existingRecord, incomingStamp) {
  const curMode = existingRecord?.gatewayMode || 'unknown';
  const curIsTest = existingRecord?.isTestRecord;

  if (curMode === 'synthetic' || incomingStamp?.gatewayMode === 'synthetic') {
    return { gatewayMode: 'synthetic', isTestRecord: true };
  }
  if (curMode === 'test' || curIsTest === true) {
    return { gatewayMode: 'test', isTestRecord: true };
  }
  if (incomingStamp && (incomingStamp.gatewayMode === 'live' || incomingStamp.gatewayMode === 'test')) {
    return {
      gatewayMode: incomingStamp.gatewayMode,
      isTestRecord: incomingStamp.isTestRecord,
    };
  }
  return {
    gatewayMode: curMode,
    isTestRecord: curIsTest === undefined ? null : curIsTest,
  };
}

/**
 * Sequelize beforeUpdate safeguard preventing synthetic or test records from silently converting to live.
 */
function preventSyntheticDowngradeHook(instance, options = {}) {
  if (options && options.allowMetadataOverride === true) {
    return;
  }
  const prevMode = instance.previous('gatewayMode');
  const prevIsTest = instance.previous('isTestRecord');
  const nextMode = instance.gatewayMode;
  const nextIsTest = instance.isTestRecord;

  if (prevMode === 'synthetic' && nextMode !== 'synthetic') {
    instance.gatewayMode = 'synthetic';
    instance.isTestRecord = true;
  } else if ((prevMode === 'test' || prevIsTest === true) && (nextMode === 'live' || nextIsTest === false)) {
    instance.gatewayMode = prevMode === 'test' ? 'test' : nextMode;
    instance.isTestRecord = true;
  }
}

module.exports = {
  VALID_GATEWAY_MODES,
  SYNTHETIC_EMAIL_DOMAIN_RE,
  getTrustedGatewayMode,
  isLiveGatewayConfigured,
  isSyntheticEmail,
  isSyntheticGoogleId,
  isSyntheticGatewayId,
  resolveNewUserStamp,
  resolveNewBillingStamp,
  mergeTrustedBillingStamp,
  preventSyntheticDowngradeHook,
};
