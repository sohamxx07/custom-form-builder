const { sanitizeForLog } = require('../middleware/errorMiddleware');

function formatPaise(amountPaise = 0) {
  return `₹${(Number(amountPaise || 0) / 100).toFixed(2)}`;
}

/**
 * Resolves a Subscription's billing method consistently without mutating records.
 */
function resolveSubscriptionBillingMethod(sub) {
  if (!sub) return 'manual';
  const planCode = sub.plan?.code;
  if (planCode === 'free') return 'free';
  if (sub.billingMethod === 'manual' || sub.billingMethod === 'autopay') {
    return sub.billingMethod;
  }
  const rzpSubId = String(sub.razorpaySubscriptionId || '');
  if (rzpSubId.startsWith('manual_') || rzpSubId.startsWith('sub_manual_') || sub.metadata?.billingMethod === 'manual') {
    return 'manual';
  }
  if (rzpSubId) return 'autopay';
  return 'manual';
}

/**
 * Resolves a Payment's billing method consistently with existing paymentController logic.
 */
function resolvePaymentBillingMethod(payment) {
  if (!payment) return 'manual';
  if (payment.billingMethod === 'manual' || payment.billingMethod === 'autopay') {
    return payment.billingMethod;
  }
  if (payment.razorpayOrderId) return 'manual';
  if (payment.razorpaySubscriptionId) return 'autopay';
  return 'manual';
}

/**
 * Resolves plan tier & interval metadata from a Payment (matching paymentController fallback conventions).
 */
function resolvePaymentPlanMeta(payment) {
  const plan = payment?.subscription?.plan || null;
  if (plan) {
    return {
      name: plan.name,
      code: plan.code,
      billingInterval: plan.billingInterval,
    };
  }
  const isYearly = Number(payment?.amount || 0) >= 299900;
  return {
    name: isYearly ? 'Pro Yearly' : 'Pro Monthly',
    code: isYearly ? 'pro_yearly' : 'pro_monthly',
    billingInterval: isYearly ? 'year' : 'month',
  };
}

/**
 * Pure read-only evaluation matching subscriptionService.getEffectiveSubscription rules.
 * Guarantees viewing the Super Admin panel NEVER modifies or self-heals user records.
 */
function resolveEffectiveSubscriptionStatus(sub, now = new Date()) {
  if (!sub) {
    return { effectiveStatus: 'active', isPro: false, isExpiredEffective: false, inGracePeriod: false };
  }

  const planCode = sub.plan?.code;
  if (planCode === 'free') {
    return { effectiveStatus: sub.status || 'active', isPro: false, isExpiredEffective: false, inGracePeriod: false };
  }

  if (sub.status === 'pending') {
    return { effectiveStatus: 'pending', isPro: false, isExpiredEffective: false, inGracePeriod: false };
  }

  if (sub.status === 'expired') {
    return { effectiveStatus: 'expired', isPro: false, isExpiredEffective: true, inGracePeriod: false };
  }

  if (sub.status === 'past_due') {
    const billingMethod = resolveSubscriptionBillingMethod(sub);
    const inGrace =
      billingMethod === 'autopay' &&
      Boolean(sub.gracePeriodEndsAt) &&
      new Date(sub.gracePeriodEndsAt) > now;
    return {
      effectiveStatus: 'past_due',
      isPro: inGrace,
      isExpiredEffective: !inGrace,
      inGracePeriod: inGrace,
    };
  }

  const hasPeriodEnd = Boolean(sub.currentPeriodEnd);
  const isPastPeriodEnd = hasPeriodEnd && new Date(sub.currentPeriodEnd) < now;

  if (isPastPeriodEnd) {
    return {
      effectiveStatus: sub.status === 'cancelled' ? 'cancelled' : 'expired',
      isPro: false,
      isExpiredEffective: true,
      inGracePeriod: false,
    };
  }

  if (sub.cancelAtPeriodEnd) {
    return {
      effectiveStatus: sub.status === 'cancelled' ? 'cancelled' : 'active',
      isPro: true,
      isExpiredEffective: false,
      inGracePeriod: false,
    };
  }

  if (sub.status === 'cancelled') {
    return { effectiveStatus: 'cancelled', isPro: false, isExpiredEffective: false, inGracePeriod: false };
  }

  return {
    effectiveStatus: sub.status || 'active',
    isPro: sub.status === 'active',
    isExpiredEffective: false,
    inGracePeriod: false,
  };
}

/**
 * Resolves a user's current effective plan & subscription strictly read-only from their subscription rows.
 */
function resolveUserPlanSnapshot(userSubscriptions = [], now = new Date()) {
  const validProCandidates = [];
  for (const sub of userSubscriptions) {
    if (!sub.plan || sub.plan.code === 'free') continue;
    const resolved = resolveEffectiveSubscriptionStatus(sub, now);
    if (resolved.isPro) {
      validProCandidates.push({ sub, resolved });
    }
  }

  if (validProCandidates.length > 0) {
    validProCandidates.sort((a, b) => {
      const aEnd = a.sub.currentPeriodEnd ? new Date(a.sub.currentPeriodEnd).getTime() : Infinity;
      const bEnd = b.sub.currentPeriodEnd ? new Date(b.sub.currentPeriodEnd).getTime() : Infinity;
      return bEnd - aEnd;
    });
    const winning = validProCandidates[0];
    return {
      isPro: true,
      planCode: winning.sub.plan.code,
      planName: winning.sub.plan.name,
      subscriptionStatus: winning.resolved.effectiveStatus,
      billingMethod: resolveSubscriptionBillingMethod(winning.sub),
      activeSubscription: winning.sub,
    };
  }

  // Fallback: inspect latest non-free subscription for status context if any, else active Free baseline
  const sorted = [...userSubscriptions].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const latestPro = sorted.find((s) => s.plan && s.plan.code !== 'free');
  if (latestPro) {
    const resolved = resolveEffectiveSubscriptionStatus(latestPro, now);
    return {
      isPro: false,
      planCode: 'free',
      planName: 'Free Plan',
      subscriptionStatus: resolved.effectiveStatus,
      billingMethod: resolveSubscriptionBillingMethod(latestPro),
      activeSubscription: latestPro,
    };
  }

  const freeSub = sorted.find((s) => s.plan?.code === 'free') || null;
  return {
    isPro: false,
    planCode: 'free',
    planName: freeSub?.plan?.name || 'Free Plan',
    subscriptionStatus: freeSub?.status || 'active',
    billingMethod: 'free',
    activeSubscription: freeSub,
  };
}

/**
 * Redacts webhook payloads to safe operational summaries only.
 * Never returns customer emails, phone contacts, VPAs, card info, notes, or secrets.
 */
function sanitizeWebhookSummary(event) {
  const payload = event.payload && typeof event.payload === 'object' ? event.payload : {};
  const paymentEntity = payload?.payload?.payment?.entity || null;
  const subEntity = payload?.payload?.subscription?.entity || null;
  const orderEntity = payload?.payload?.order?.entity || null;

  const entityType = event.eventType ? String(event.eventType).split('.')[0] : 'unknown';
  const gatewayEntityId =
    paymentEntity?.id || subEntity?.id || orderEntity?.id || null;
  const gatewayStatus =
    paymentEntity?.status || subEntity?.status || orderEntity?.status || null;
  const errorDescription = paymentEntity?.error_description
    ? sanitizeForLog(String(paymentEntity.error_description))
    : null;

  return {
    entityType,
    gatewayEntityId,
    gatewayStatus,
    errorDescription,
  };
}

module.exports = {
  formatPaise,
  resolveSubscriptionBillingMethod,
  resolvePaymentBillingMethod,
  resolvePaymentPlanMeta,
  resolveEffectiveSubscriptionStatus,
  resolveUserPlanSnapshot,
  sanitizeWebhookSummary,
};
