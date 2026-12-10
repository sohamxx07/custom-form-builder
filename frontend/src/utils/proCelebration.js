/**
 * Deduplication and delayed-webhook helpers for the CloudForms Pro Welcome Experience.
 * Guarantees that the Pro celebration only fires once per verified backend activation
 * and never replays on page refresh, repeated webhook events, or subsequent logins.
 */

const CELEBRATED_STORAGE_PREFIX = 'cf_pro_celebrated:';
const PENDING_WEBHOOK_KEY = 'cf_pro_pending_webhook';
const memoryCelebratedKeys = new Set();

export const buildProCelebrationKey = (activationData = {}) => {
  const subId = activationData.subscriptionId || activationData.id || 'sub';
  const anchor =
    activationData.paymentId ||
    activationData.razorpayPaymentId ||
    activationData.currentPeriodEnd ||
    'active';
  return `${CELEBRATED_STORAGE_PREFIX}${subId}:${anchor}`;
};

export const hasCelebratedProActivation = (activationData) => {
  if (!activationData) return false;
  const key = buildProCelebrationKey(activationData);
  if (memoryCelebratedKeys.has(key)) return true;
  try {
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
};

export const markProActivationCelebrated = (activationData) => {
  if (!activationData) return;
  const key = buildProCelebrationKey(activationData);
  memoryCelebratedKeys.add(key);
  try {
    window.localStorage.setItem(key, '1');
  } catch {
    // Ignore storage quota / privacy mode errors; in-memory Set still guards this session
  }
};

export const setPendingWebhookConfirmation = (payload) => {
  try {
    window.sessionStorage.setItem(
      PENDING_WEBHOOK_KEY,
      JSON.stringify({
        planName: payload?.planName || 'CloudForms Pro',
        billingMethod: payload?.billingMethod || 'autopay',
        createdAt: Date.now(),
      })
    );
  } catch {
    // Ignore storage errors
  }
};

export const getPendingWebhookConfirmation = () => {
  try {
    const raw = window.sessionStorage.getItem(PENDING_WEBHOOK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Expire pending webhook marker after 15 minutes
    if (!parsed?.createdAt || Date.now() - parsed.createdAt > 15 * 60 * 1000) {
      window.sessionStorage.removeItem(PENDING_WEBHOOK_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

export const clearPendingWebhookConfirmation = () => {
  try {
    window.sessionStorage.removeItem(PENDING_WEBHOOK_KEY);
  } catch {
    // Ignore storage errors
  }
};

export const formatSubscriptionValidity = (isoDate) => {
  if (!isoDate) return 'Active Subscription';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'Active Subscription';
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};
