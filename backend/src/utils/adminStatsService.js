const { Op } = require('sequelize');
const { sanitizeForLog } = require('../middleware/errorMiddleware');
const { parseAnswersSafely, maskAnswersObject } = require('./excelExportService');
const { isEncryptedEnvelope, getMaskedValue, maskPan, maskAadhaar } = require('./crypto');
const {
  VALID_GATEWAY_MODES,
  getTrustedGatewayMode,
  isLiveGatewayConfigured,
} = require('./gatewayEnvironment');

const VALID_ANALYTICS_SCOPES = ['live', 'test', 'all'];

/**
 * Validates and resolves Super Admin analytics scope. Defaults strictly to 'live'.
 * Returns null if an invalid scope value was explicitly provided.
 */
function parseAnalyticsScope(rawScope) {
  if (rawScope === undefined || rawScope === null || String(rawScope).trim() === '') {
    return 'live';
  }
  const normalized = String(rawScope).trim().toLowerCase();
  return VALID_ANALYTICS_SCOPES.includes(normalized) ? normalized : null;
}

/**
 * Builds SQLite & MySQL compatible Sequelize WHERE filter for a validated analytics scope.
 * - 'live': strictly gatewayMode === 'live' AND isTestRecord === false (excludes test, synthetic, unknown)
 * - 'test': gatewayMode IN ('test', 'synthetic') OR isTestRecord === true
 * - 'all': unrestricted (returns empty filter)
 */
function buildScopeWhereClause(scope) {
  if (scope === 'live') {
    return {
      [Op.and]: [
        { gatewayMode: 'live' },
        { isTestRecord: false },
      ],
    };
  }
  if (scope === 'test') {
    return {
      [Op.or]: [
        { gatewayMode: { [Op.in]: ['test', 'synthetic'] } },
        { isTestRecord: true },
      ],
    };
  }
  return {};
}

/**
 * Counts rows per gatewayMode classification using aggregate GROUP BY across a Sequelize model.
 */
async function getModelClassificationCounts(Model, fnCol) {
  const counts = { total: 0, live: 0, test: 0, synthetic: 0, unknown: 0 };
  const rows = await Model.findAll({
    attributes: [
      'gatewayMode',
      [fnCol('COUNT', fnCol('DISTINCT', Model.sequelize.col('id'))), 'cnt'],
    ],
    group: ['gatewayMode'],
    raw: true,
  });

  for (const row of rows) {
    const cnt = Number(row.cnt || 0);
    const mode = VALID_GATEWAY_MODES.includes(row.gatewayMode) ? row.gatewayMode : 'unknown';
    counts[mode] += cnt;
    counts.total += cnt;
  }
  return counts;
}

function buildAnalyticsMeta(scope, classificationBreakdown = null) {
  return {
    scope,
    liveGatewayConfigured: isLiveGatewayConfigured(),
    currentGatewayMode: getTrustedGatewayMode(),
    ...(classificationBreakdown ? { classificationBreakdown } : {}),
  };
}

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

/**
 * Checks whether an individual model record matches the validated analytics scope.
 */
function doesRecordMatchScope(record, scope) {
  if (scope === 'all') return true;
  if (!record) return false;
  const mode = String(record.gatewayMode || 'unknown').toLowerCase();
  const isTest = record.isTestRecord;
  if (scope === 'live') {
    return mode === 'live' && isTest === false;
  }
  if (scope === 'test') {
    return mode === 'test' || mode === 'synthetic' || isTest === true;
  }
  return false;
}

/**
 * Sanitizes FormResponse answers for read-only admin viewing:
 * masks PAN/Aadhaar fields and strips any raw encrypted envelope objects.
 */
function sanitizeAnswersForAdmin(rawAnswers, fields = []) {
  const parsed = parseAnswersSafely(rawAnswers);
  const masked = maskAnswersObject(parsed, fields);

  const fieldByKey = new Map();
  (fields || []).forEach((f) => {
    if (f.id !== undefined && f.id !== null) fieldByKey.set(String(f.id), f);
    if (f.label) fieldByKey.set(String(f.label).trim().toLowerCase(), f);
    if (f.key) fieldByKey.set(String(f.key).trim().toLowerCase(), f);
  });

  const safe = {};
  for (const [key, val] of Object.entries(masked)) {
    const matchedField =
      fieldByKey.get(String(key)) || fieldByKey.get(String(key).trim().toLowerCase()) || null;
    const isPanField = matchedField?.type === 'pan' || /\bpan\b/i.test(String(key));
    const isAadhaarField = matchedField?.type === 'aadhaar' || /\baadhaa?r\b/i.test(String(key));

    if (isEncryptedEnvelope(val)) {
      safe[key] = getMaskedValue(val, matchedField?.type) || '[Masked Sensitive Value]';
    } else if (isPanField && typeof val === 'string' && val.trim() && !val.includes('****')) {
      safe[key] = maskPan(val);
    } else if (isAadhaarField && typeof val === 'string' && val.trim() && !val.includes('XXXX')) {
      safe[key] = maskAadhaar(val);
    } else if (val && typeof val === 'object' && !Array.isArray(val)) {
      safe[key] = {
        originalName: val.originalName || val.filename || 'Uploaded File',
        mimetype: val.mimetype || '',
        size: val.size || 0,
        path: val.path || '',
      };
    } else {
      safe[key] = val;
    }
  }
  return safe;
}

module.exports = {
  VALID_ANALYTICS_SCOPES,
  parseAnalyticsScope,
  buildScopeWhereClause,
  doesRecordMatchScope,
  getModelClassificationCounts,
  buildAnalyticsMeta,
  formatPaise,
  resolveSubscriptionBillingMethod,
  resolvePaymentBillingMethod,
  resolvePaymentPlanMeta,
  resolveEffectiveSubscriptionStatus,
  resolveUserPlanSnapshot,
  sanitizeWebhookSummary,
  sanitizeAnswersForAdmin,
};
