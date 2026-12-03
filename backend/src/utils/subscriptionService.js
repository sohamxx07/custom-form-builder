const {
  User,
  Plan,
  UserUsage,
  Subscription,
  Form,
  Payment,
  WebhookEvent,
  sequelize,
} = require('../models');
const {
  resolveNewBillingStamp,
  mergeTrustedBillingStamp,
} = require('./gatewayEnvironment');

/**
 * Retrieves or initializes the default Free Plan.
 */
async function getOrCreateFreePlan(transaction = null) {
  const [freePlan] = await Plan.findOrCreate({
    where: { code: 'free' },
    defaults: {
      code: 'free',
      name: 'Free Plan',
      description: 'Get started with CloudForms with up to 5 lifetime forms.',
      price: 0,
      currency: 'INR',
      billingInterval: 'lifetime',
      formLimit: 5,
      features: [
        '5 Lifetime Form Creations',
        'Standard Form Fields',
        'Public Form Links',
        'Responses Dashboard',
        'Basic Theme Customization',
      ],
      isActive: true,
    },
    transaction,
  });
  return freePlan;
}

/**
 * Resolves the effective plan and subscription details for a user.
 *
 * Rules:
 * - A valid, non-expired active Pro subscription grants unlimited creation (formLimit = -1).
 * - A pending subscription must not grant Pro access.
 * - An expired or cancelled subscription must not grant Pro access after its effective access period ends.
 * - A cancellation scheduled for the end of the billing period (cancelAtPeriodEnd: true)
 *   remains active until that period ends, if the subscription is otherwise valid.
 * - If multiple active subscriptions exist, handles safely by reporting the issue and selecting
 *   the subscription with the latest valid period, or falling back to Free.
 * - Missing UserUsage or Free Subscription records are safely self-healed.
 */
async function getEffectiveSubscription(userId, { transaction = null, lock = false } = {}) {
  // 1. Fetch or self-heal UserUsage
  const lockOption = lock && sequelize.getDialect() !== 'sqlite' && transaction ? { lock: transaction.LOCK.UPDATE } : {};

  let usage = await UserUsage.findOne({
    where: { userId },
    transaction,
    ...lockOption,
  });

  if (!usage) {
    const existingFormsCount = await Form.count({ where: { userId }, transaction });
    const latestForm = await Form.findOne({
      where: { userId },
      order: [['createdAt', 'DESC']],
      attributes: ['createdAt'],
      transaction,
    });

    usage = await UserUsage.create(
      {
        userId,
        lifetimeFormsCreated: existingFormsCount,
        activeFormsCount: existingFormsCount,
        lastFormCreatedAt: latestForm ? latestForm.createdAt : null,
      },
      { transaction }
    );
    console.warn(`[Self-Healing] Created missing UserUsage for user ID ${userId} with baseline ${existingFormsCount}`);
  }

  // 2. Fetch all subscriptions for the user with associated plans
  const subscriptions = await Subscription.findAll({
    where: { userId },
    include: [{ model: Plan, as: 'plan' }],
    order: [['createdAt', 'DESC']],
    transaction,
  });

  // Ensure Free subscription exists
  let freeSub = subscriptions.find((s) => s.plan?.code === 'free' && s.status === 'active');
  if (!freeSub) {
    const freePlan = await getOrCreateFreePlan(transaction);
    const userRecord = await User.findByPk(userId, {
      attributes: ['id', 'isTestRecord', 'gatewayMode'],
      transaction,
    });
    freeSub = await Subscription.create(
      {
        userId,
        planId: freePlan.id,
        status: 'active',
        billingInterval: 'lifetime',
        currentPeriodStart: new Date(),
        currentPeriodEnd: null,
        isTestRecord: userRecord ? (userRecord.isTestRecord ?? null) : null,
        gatewayMode: userRecord?.gatewayMode || 'unknown',
      },
      { transaction }
    );
    console.warn(`[Self-Healing] Created missing Free subscription for user ID ${userId}`);
    freeSub.plan = freePlan;
  }

  // 3. Find any active, valid Pro subscriptions
  const now = new Date();
  const validProSubs = [];

  for (const sub of subscriptions) {
    if (!sub.plan || sub.plan.code === 'free') continue;

    // Rule 1: Pending subscriptions NEVER grant Pro access
    if (sub.status === 'pending') continue;

    // Rule 2: Explicitly expired subscriptions do NOT grant Pro access
    if (sub.status === 'expired') continue;

    // Rule 2a: Check past_due with approved 72-hour AutoPay Grace Period
    if (sub.status === 'past_due') {
      const isAutoPay = sub.billingMethod === 'autopay' || (!sub.billingMethod && sub.razorpaySubscriptionId);
      if (isAutoPay && sub.gracePeriodEndsAt) {
        const graceEnd = new Date(sub.gracePeriodEndsAt);
        if (graceEnd > now) {
          // Inside approved 72-hour grace period! Pro access remains active while retrying
          sub.inGracePeriod = true;
          validProSubs.push(sub);
          continue;
        }
      }
      // If not in valid grace period or if manual, past_due does NOT grant Pro access
      continue;
    }

    // Rule 3: Check currentPeriodEnd
    let isPeriodValid = true;
    if (sub.currentPeriodEnd) {
      const expiryDate = new Date(sub.currentPeriodEnd);
      if (expiryDate < now) {
        isPeriodValid = false;
      }
    }

    if (!isPeriodValid) continue;

    // Rule 4: If cancelAtPeriodEnd is true and period is still valid in the future, access remains active
    if (sub.cancelAtPeriodEnd) {
      validProSubs.push(sub);
      continue;
    }

    // Rule 5: If status is cancelled immediately (not cancelAtPeriodEnd), reject
    if (sub.status === 'cancelled') {
      continue;
    }

    // Rule 6: Normal active subscription with valid period
    if (sub.status === 'active') {
      validProSubs.push(sub);
    }
  }

  // 4. Resolve effective subscription
  if (validProSubs.length > 0) {
    if (validProSubs.length > 1) {
      console.warn(
        `[Subscription Conflict] User ID ${userId} has ${validProSubs.length} active Pro subscriptions. Selecting subscription with latest validity period.`
      );
      validProSubs.sort((a, b) => {
        const aEnd = a.currentPeriodEnd ? new Date(a.currentPeriodEnd).getTime() : Infinity;
        const bEnd = b.currentPeriodEnd ? new Date(b.currentPeriodEnd).getTime() : Infinity;
        return bEnd - aEnd;
      });
    }

    return {
      effectivePlan: validProSubs[0].plan,
      subscription: validProSubs[0],
      usage,
      isValid: true,
      isPro: true,
    };
  }

  // Default to Free plan
  return {
    effectivePlan: freeSub.plan,
    subscription: freeSub,
    usage,
    isValid: true,
    isPro: false,
  };
}

/**
 * Checks if a user is permitted to create a new form.
 */
async function checkFormCreationQuota(userId, { transaction = null, lock = false } = {}) {
  const { effectivePlan, subscription, usage } = await getEffectiveSubscription(userId, { transaction, lock });

  // Unlimited creation for Pro plans with formLimit = -1
  if (effectivePlan.formLimit === -1) {
    return {
      allowed: true,
      plan: effectivePlan,
      subscription,
      usage,
    };
  }

  // Finite limit check (e.g. 5 lifetime forms for Free plan)
  if (usage.lifetimeFormsCreated >= effectivePlan.formLimit) {
    return {
      allowed: false,
      reason: 'FORM_LIMIT_EXCEEDED',
      plan: effectivePlan,
      subscription,
      usage,
    };
  }

  return {
    allowed: true,
    plan: effectivePlan,
    subscription,
    usage,
  };
}

/**
 * Records form creation in user usage.
 * Increments both lifetimeFormsCreated and activeFormsCount.
 */
async function recordFormCreation(userId, formId, { transaction = null } = {}) {
  const usage = await UserUsage.findOne({
    where: { userId },
    transaction,
  });

  if (!usage) {
    throw new Error(`Cannot record form creation: UserUsage not found for user ID ${userId}`);
  }

  usage.lifetimeFormsCreated += 1;
  usage.activeFormsCount += 1;
  usage.lastFormCreatedAt = new Date();

  await usage.save({ transaction });
  return usage;
}

/**
 * Records form deletion in user usage.
 * Decrements activeFormsCount (min 0). NEVER decrements lifetimeFormsCreated.
 */
async function recordFormDeletion(userId, { transaction = null } = {}) {
  const usage = await UserUsage.findOne({
    where: { userId },
    transaction,
  });

  if (!usage) {
    throw new Error(`Cannot record form deletion: UserUsage not found for user ID ${userId}`);
  }

  usage.activeFormsCount = Math.max(0, usage.activeFormsCount - 1);
  await usage.save({ transaction });
  return usage;
}

/**
 * Activates a subscription after verified payment and records the Payment transaction.
 * Idempotent: safe to call multiple times for the same payment.
 */
async function activateSubscriptionFromPayment({
  subscription,
  razorpayPaymentId,
  razorpaySignature,
  razorpayOrderId = null,
  amount,
  currency = 'INR',
  method = null,
  billingMethod = null,
  capturedAt = null,
  currentPeriodStart = null,
  currentPeriodEnd = null,
  transaction = null,
}) {
  const isExternalTx = Boolean(transaction);
  const tx = isExternalTx
    ? transaction
    : await sequelize.transaction(
        sequelize.getDialect() === 'sqlite'
          ? { type: sequelize.Sequelize.Transaction.TYPES.IMMEDIATE }
          : {}
      );

  try {
    const plan = subscription.plan || (await Plan.findByPk(subscription.planId, { transaction: tx }));
    const now = currentPeriodStart || new Date();

    let periodEnd = currentPeriodEnd;
    if (!periodEnd) {
      const interval = subscription.billingInterval || (plan && plan.billingInterval) || 'month';
      const endDate = new Date(now);
      if (interval === 'year') {
        endDate.setFullYear(endDate.getFullYear() + 1);
      } else {
        endDate.setMonth(endDate.getMonth() + 1);
      }
      periodEnd = endDate;
    }

    const billingStamp = resolveNewBillingStamp({
      razorpayPaymentId,
      razorpayOrderId,
      razorpaySubscriptionId: subscription.razorpaySubscriptionId,
    });
    const mergedSubStamp = mergeTrustedBillingStamp(subscription, billingStamp);

    // 1. Activate subscription & clear any past grace period
    subscription.status = 'active';
    subscription.currentPeriodStart = now;
    subscription.currentPeriodEnd = periodEnd;
    subscription.cancelAtPeriodEnd = false;
    subscription.cancelledAt = null;
    subscription.firstPaymentFailedAt = null;
    subscription.gracePeriodEndsAt = null;
    subscription.isTestRecord = mergedSubStamp.isTestRecord;
    subscription.gatewayMode = mergedSubStamp.gatewayMode;
    if (billingMethod) {
      subscription.billingMethod = billingMethod;
    }
    await subscription.save({ transaction: tx });

    // 2. Idempotently record Payment
    let payment = null;
    if (razorpayPaymentId) {
      payment = await Payment.findOne({
        where: { razorpayPaymentId },
        transaction: tx,
      });

      const effectiveBillingMethod = billingMethod || subscription.billingMethod || null;

      if (!payment) {
        payment = await Payment.create(
          {
            userId: subscription.userId,
            subscriptionId: subscription.id,
            razorpaySubscriptionId: subscription.razorpaySubscriptionId || null,
            razorpayOrderId: razorpayOrderId || null,
            razorpayPaymentId,
            razorpaySignature: razorpaySignature || null,
            amount: amount || (plan ? plan.price : 0),
            currency: currency || 'INR',
            status: 'captured',
            method: method || null,
            billingMethod: effectiveBillingMethod,
            failureReason: null,
            capturedAt: capturedAt || new Date(),
            isTestRecord: billingStamp.isTestRecord,
            gatewayMode: billingStamp.gatewayMode,
          },
          { transaction: tx }
        );
      } else if (payment.status !== 'captured' && payment.status !== 'refunded') {
        const mergedPayStamp = mergeTrustedBillingStamp(payment, billingStamp);
        payment.status = 'captured';
        payment.failureReason = null;
        payment.capturedAt = capturedAt || new Date();
        payment.isTestRecord = mergedPayStamp.isTestRecord;
        payment.gatewayMode = mergedPayStamp.gatewayMode;
        if (razorpayOrderId) payment.razorpayOrderId = razorpayOrderId;
        if (razorpaySignature) payment.razorpaySignature = razorpaySignature;
        if (method) payment.method = method;
        if (effectiveBillingMethod) payment.billingMethod = effectiveBillingMethod;
        await payment.save({ transaction: tx });
      }
    }

    if (!isExternalTx) {
      await tx.commit();
    }

    return {
      subscription,
      payment,
    };
  } catch (error) {
    if (!isExternalTx) {
      await tx.rollback();
    }
    throw error;
  }
}

/**
 * Processes a verified Razorpay Webhook Event idempotently.
 * Supports:
 * - subscription.activated
 * - subscription.charged
 * - subscription.pending
 * - subscription.halted
 * - subscription.cancelled
 * - subscription.completed
 * - payment.failed
 */
async function processRazorpayWebhookEvent({ eventId, eventType, payload, transaction = null }) {
  if (!eventId) {
    throw new Error('Event ID is required to process webhook');
  }

  const isExternalTx = Boolean(transaction);
  const tx = isExternalTx
    ? transaction
    : await sequelize.transaction(
        sequelize.getDialect() === 'sqlite'
          ? { type: sequelize.Sequelize.Transaction.TYPES.IMMEDIATE }
          : {}
      );

  try {
    // 1. Idempotency Check: Have we already processed this event ID?
    const existingEvent = await WebhookEvent.findOne({
      where: { eventId },
      transaction: tx,
    });

    if (existingEvent) {
      if (!isExternalTx) await tx.commit();
      return {
        success: true,
        processed: false,
        reason: 'DUPLICATE_EVENT',
        message: `Webhook event ${eventId} was already processed.`,
      };
    }

    const webhookStamp = resolveNewBillingStamp({ eventId, payload });
    let affectedSubscription = null;
    let recordedPayment = null;

    // 2. Dispatch by Event Type
    switch (eventType) {
      case 'subscription.activated': {
        const subData = payload?.subscription?.entity;
        if (subData && subData.id) {
          affectedSubscription = await Subscription.findOne({
            where: { razorpaySubscriptionId: subData.id },
            include: [{ model: Plan, as: 'plan' }],
            transaction: tx,
          });

          if (affectedSubscription) {
            const subStamp = mergeTrustedBillingStamp(
              affectedSubscription,
              resolveNewBillingStamp({ razorpaySubscriptionId: subData.id, eventId, payload })
            );
            affectedSubscription.status = 'active';
            affectedSubscription.billingMethod = 'autopay';
            affectedSubscription.firstPaymentFailedAt = null;
            affectedSubscription.gracePeriodEndsAt = null;
            affectedSubscription.isTestRecord = subStamp.isTestRecord;
            affectedSubscription.gatewayMode = subStamp.gatewayMode;
            affectedSubscription.currentPeriodStart = subData.current_start
              ? new Date(subData.current_start * 1000)
              : new Date();
            affectedSubscription.currentPeriodEnd = subData.current_end
              ? new Date(subData.current_end * 1000)
              : null;
            affectedSubscription.cancelAtPeriodEnd = false;
            await affectedSubscription.save({ transaction: tx });

            // Record payment if present in payload
            const paymentData = payload?.payment?.entity;
            if (paymentData && paymentData.id) {
              const payStamp = resolveNewBillingStamp({
                razorpayPaymentId: paymentData.id,
                razorpayOrderId: paymentData.order_id,
                razorpaySubscriptionId: subData.id,
                eventId,
                payload,
              });
              const [pm, created] = await Payment.findOrCreate({
                where: { razorpayPaymentId: paymentData.id },
                defaults: {
                  userId: affectedSubscription.userId,
                  subscriptionId: affectedSubscription.id,
                  razorpaySubscriptionId: subData.id,
                  razorpayPaymentId: paymentData.id,
                  amount: paymentData.amount || affectedSubscription.plan?.price || 0,
                  currency: paymentData.currency || 'INR',
                  status: 'captured',
                  method: paymentData.method || null,
                  billingMethod: 'autopay',
                  failureReason: null,
                  capturedAt: paymentData.created_at
                    ? new Date(paymentData.created_at * 1000)
                    : new Date(),
                  isTestRecord: payStamp.isTestRecord,
                  gatewayMode: payStamp.gatewayMode,
                },
                transaction: tx,
              });

              if (!created && pm.status !== 'captured' && pm.status !== 'refunded') {
                const mergedPayStamp = mergeTrustedBillingStamp(pm, payStamp);
                pm.status = 'captured';
                pm.failureReason = null;
                pm.billingMethod = 'autopay';
                pm.isTestRecord = mergedPayStamp.isTestRecord;
                pm.gatewayMode = mergedPayStamp.gatewayMode;
                pm.capturedAt = paymentData.created_at
                  ? new Date(paymentData.created_at * 1000)
                  : new Date();
                if (paymentData.method) pm.method = paymentData.method;
                await pm.save({ transaction: tx });
              }
              recordedPayment = pm;
            }
          }
        }
        break;
      }

      case 'subscription.charged': {
        const subData = payload?.subscription?.entity;
        const paymentData = payload?.payment?.entity;

        if (subData && subData.id) {
          affectedSubscription = await Subscription.findOne({
            where: { razorpaySubscriptionId: subData.id },
            include: [{ model: Plan, as: 'plan' }],
            transaction: tx,
          });

          if (affectedSubscription) {
            const incomingStart = subData.current_start
              ? new Date(subData.current_start * 1000)
              : new Date();
            const incomingEnd = subData.current_end
              ? new Date(subData.current_end * 1000)
              : null;

            const isTerminal =
              (affectedSubscription.status === 'cancelled' && !affectedSubscription.cancelAtPeriodEnd) ||
              affectedSubscription.status === 'expired';

            if (!isTerminal) {
              const subStamp = mergeTrustedBillingStamp(
                affectedSubscription,
                resolveNewBillingStamp({ razorpaySubscriptionId: subData.id, eventId, payload })
              );
              affectedSubscription.status = 'active';
              affectedSubscription.billingMethod = 'autopay';
              affectedSubscription.firstPaymentFailedAt = null;
              affectedSubscription.gracePeriodEndsAt = null;
              affectedSubscription.isTestRecord = subStamp.isTestRecord;
              affectedSubscription.gatewayMode = subStamp.gatewayMode;
              affectedSubscription.currentPeriodStart = incomingStart;
              if (
                incomingEnd &&
                (!affectedSubscription.currentPeriodEnd ||
                  incomingEnd.getTime() >= new Date(affectedSubscription.currentPeriodEnd).getTime())
              ) {
                affectedSubscription.currentPeriodEnd = incomingEnd;
              }
              await affectedSubscription.save({ transaction: tx });
            }

            if (paymentData && paymentData.id) {
              const payStamp = resolveNewBillingStamp({
                razorpayPaymentId: paymentData.id,
                razorpayOrderId: paymentData.order_id,
                razorpaySubscriptionId: subData.id,
                eventId,
                payload,
              });
              const [pm, created] = await Payment.findOrCreate({
                where: { razorpayPaymentId: paymentData.id },
                defaults: {
                  userId: affectedSubscription.userId,
                  subscriptionId: affectedSubscription.id,
                  razorpaySubscriptionId: subData.id,
                  razorpayPaymentId: paymentData.id,
                  amount: paymentData.amount || affectedSubscription.plan?.price || 0,
                  currency: paymentData.currency || 'INR',
                  status: 'captured',
                  method: paymentData.method || null,
                  billingMethod: 'autopay',
                  failureReason: null,
                  capturedAt: paymentData.created_at
                    ? new Date(paymentData.created_at * 1000)
                    : new Date(),
                  isTestRecord: payStamp.isTestRecord,
                  gatewayMode: payStamp.gatewayMode,
                },
                transaction: tx,
              });

              if (!created && pm.status !== 'captured' && pm.status !== 'refunded') {
                const mergedPayStamp = mergeTrustedBillingStamp(pm, payStamp);
                pm.status = 'captured';
                pm.failureReason = null;
                pm.billingMethod = 'autopay';
                pm.isTestRecord = mergedPayStamp.isTestRecord;
                pm.gatewayMode = mergedPayStamp.gatewayMode;
                pm.capturedAt = paymentData.created_at
                  ? new Date(paymentData.created_at * 1000)
                  : new Date();
                if (paymentData.method) pm.method = paymentData.method;
                await pm.save({ transaction: tx });
              }
              recordedPayment = pm;
            }
          }
        }
        break;
      }

      case 'subscription.pending': {
        const subData = payload?.subscription?.entity;
        if (subData && subData.id) {
          affectedSubscription = await Subscription.findOne({
            where: { razorpaySubscriptionId: subData.id },
            transaction: tx,
          });

          if (affectedSubscription) {
            // Invariants: cancelled or expired subscriptions cannot be reverted to past_due
            if (affectedSubscription.status !== 'cancelled' && affectedSubscription.status !== 'expired') {
              // Out-of-order check: do not revert if a newer period is already active (comparing in seconds)
              const payloadEndSec = subData.current_end ? Math.floor(Number(subData.current_end)) : null;
              const currentEndSec = affectedSubscription.currentPeriodEnd
                ? Math.floor(new Date(affectedSubscription.currentPeriodEnd).getTime() / 1000)
                : null;

              if (!payloadEndSec || !currentEndSec || payloadEndSec >= currentEndSec || affectedSubscription.status !== 'active') {
                affectedSubscription.status = 'past_due';
                const isAutoPay = affectedSubscription.billingMethod === 'autopay' || (!affectedSubscription.billingMethod && affectedSubscription.razorpaySubscriptionId);
                if (isAutoPay && !affectedSubscription.firstPaymentFailedAt) {
                  const nowFail = new Date();
                  affectedSubscription.firstPaymentFailedAt = nowFail;
                  affectedSubscription.gracePeriodEndsAt = new Date(nowFail.getTime() + 72 * 60 * 60 * 1000);
                }
                await affectedSubscription.save({ transaction: tx });
              }
            }
          }
        }
        break;
      }

      case 'subscription.halted': {
        const subData = payload?.subscription?.entity;
        if (subData && subData.id) {
          affectedSubscription = await Subscription.findOne({
            where: { razorpaySubscriptionId: subData.id },
            transaction: tx,
          });

          if (affectedSubscription) {
            // Retries exhausted: transition to past_due if not already cancelled or expired
            if (affectedSubscription.status !== 'cancelled' && affectedSubscription.status !== 'expired') {
              affectedSubscription.status = 'past_due';
              const isAutoPay = affectedSubscription.billingMethod === 'autopay' || (!affectedSubscription.billingMethod && affectedSubscription.razorpaySubscriptionId);
              if (isAutoPay && !affectedSubscription.firstPaymentFailedAt) {
                const nowFail = new Date();
                affectedSubscription.firstPaymentFailedAt = nowFail;
                affectedSubscription.gracePeriodEndsAt = new Date(nowFail.getTime() + 72 * 60 * 60 * 1000);
              }
              await affectedSubscription.save({ transaction: tx });
            }
          }
        }
        break;
      }

      case 'subscription.cancelled': {
        const subData = payload?.subscription?.entity;
        if (subData && subData.id) {
          affectedSubscription = await Subscription.findOne({
            where: { razorpaySubscriptionId: subData.id },
            transaction: tx,
          });

          if (affectedSubscription) {
            const now = new Date();
            const hasFutureEnd =
              subData.ended_at && new Date(subData.ended_at * 1000) > now;
            const cancelAtCycleEnd = Boolean(subData.cancel_at_cycle_end);

            if (cancelAtCycleEnd || hasFutureEnd) {
              // Maintain Pro until current period expires
              affectedSubscription.cancelAtPeriodEnd = true;
              affectedSubscription.cancelledAt = now;
            } else {
              affectedSubscription.status = 'cancelled';
              affectedSubscription.cancelledAt = now;
            }
            await affectedSubscription.save({ transaction: tx });
          }
        }
        break;
      }

      case 'subscription.completed': {
        const subData = payload?.subscription?.entity;
        if (subData && subData.id) {
          affectedSubscription = await Subscription.findOne({
            where: { razorpaySubscriptionId: subData.id },
            transaction: tx,
          });

          if (affectedSubscription) {
            affectedSubscription.status = 'expired';
            await affectedSubscription.save({ transaction: tx });
          }
        }
        break;
      }

      case 'payment.captured': {
        const paymentData = payload?.payment?.entity;
        if (paymentData && paymentData.id) {
          let subId = null;
          let userId = null;
          const subRzpId = paymentData.subscription_id || paymentData.notes?.subscriptionId;

          if (subRzpId) {
            affectedSubscription = await Subscription.findOne({
              where: { razorpaySubscriptionId: subRzpId },
              include: [{ model: Plan, as: 'plan' }],
              transaction: tx,
            });
            if (affectedSubscription) {
              subId = affectedSubscription.id;
              userId = affectedSubscription.userId;
              if (affectedSubscription.status === 'past_due' || affectedSubscription.status === 'pending') {
                affectedSubscription.status = 'active';
                affectedSubscription.firstPaymentFailedAt = null;
                affectedSubscription.gracePeriodEndsAt = null;
                await affectedSubscription.save({ transaction: tx });
              }
            }
          }

          if (!userId && paymentData.notes?.userId) {
            userId = parseInt(paymentData.notes.userId, 10) || null;
          }

          if (userId) {
            const resolvedBillingMethod =
              affectedSubscription?.billingMethod || (subRzpId ? 'autopay' : 'manual');
            const payStamp = resolveNewBillingStamp({
              razorpayPaymentId: paymentData.id,
              razorpayOrderId: paymentData.order_id,
              razorpaySubscriptionId: subRzpId,
              eventId,
              payload,
            });
            const [pm, created] = await Payment.findOrCreate({
              where: { razorpayPaymentId: paymentData.id },
              defaults: {
                userId,
                subscriptionId: subId,
                razorpaySubscriptionId: subRzpId || null,
                razorpayPaymentId: paymentData.id,
                amount: paymentData.amount || 0,
                currency: paymentData.currency || 'INR',
                status: 'captured',
                method: paymentData.method || null,
                billingMethod: resolvedBillingMethod,
                failureReason: null,
                capturedAt: paymentData.created_at
                  ? new Date(paymentData.created_at * 1000)
                  : new Date(),
                isTestRecord: payStamp.isTestRecord,
                gatewayMode: payStamp.gatewayMode,
              },
              transaction: tx,
            });

            if (!created && pm.status !== 'captured' && pm.status !== 'refunded') {
              const mergedPayStamp = mergeTrustedBillingStamp(pm, payStamp);
              pm.status = 'captured';
              pm.failureReason = null;
              pm.billingMethod = resolvedBillingMethod;
              pm.isTestRecord = mergedPayStamp.isTestRecord;
              pm.gatewayMode = mergedPayStamp.gatewayMode;
              pm.capturedAt = paymentData.created_at
                ? new Date(paymentData.created_at * 1000)
                : new Date();
              if (paymentData.method) pm.method = paymentData.method;
              await pm.save({ transaction: tx });
            }
            recordedPayment = pm;
          }
        }
        break;
      }

      case 'payment.failed': {
        const paymentData = payload?.payment?.entity;
        if (paymentData && paymentData.id) {
          let subId = null;
          let userId = null;
          const subRzpId = paymentData.subscription_id || paymentData.notes?.subscriptionId;

          if (subRzpId) {
            affectedSubscription = await Subscription.findOne({
              where: { razorpaySubscriptionId: subRzpId },
              transaction: tx,
            });
            if (affectedSubscription) {
              subId = affectedSubscription.id;
              userId = affectedSubscription.userId;
              // If recurring payment failed for an active or past_due subscription, mark it past_due
              // Out-of-order protection: only mark past_due if no newer captured payment exists
              if (affectedSubscription.status === 'active' || affectedSubscription.status === 'past_due') {
                const eventDate = paymentData.created_at
                  ? new Date(paymentData.created_at * 1000)
                  : new Date();

                // Compare with 1s tolerance because Razorpay created_at is in whole seconds while capturedAt stores ms
                const newerCapturedPayment = await Payment.findOne({
                  where: {
                    subscriptionId: affectedSubscription.id,
                    status: 'captured',
                    capturedAt: {
                      [sequelize.Sequelize.Op.gt]: new Date(eventDate.getTime() + 1000),
                    },
                  },
                  transaction: tx,
                });

                if (!newerCapturedPayment) {
                  affectedSubscription.status = 'past_due';
                  const isAutoPay = affectedSubscription.billingMethod === 'autopay' || (!affectedSubscription.billingMethod && affectedSubscription.razorpaySubscriptionId);
                  if (isAutoPay && !affectedSubscription.firstPaymentFailedAt) {
                    affectedSubscription.firstPaymentFailedAt = eventDate;
                    affectedSubscription.gracePeriodEndsAt = new Date(eventDate.getTime() + 72 * 60 * 60 * 1000);
                  }
                  await affectedSubscription.save({ transaction: tx });
                }
              }
            }
          }

          if (!userId && paymentData.notes?.userId) {
            userId = parseInt(paymentData.notes.userId, 10) || null;
          }

          if (userId) {
            const failureReason =
              paymentData.error_description ||
              paymentData.error_reason ||
              'Payment processing failed';
            const resolvedBillingMethod =
              affectedSubscription?.billingMethod || (subRzpId ? 'autopay' : 'manual');
            const payStamp = resolveNewBillingStamp({
              razorpayPaymentId: paymentData.id,
              razorpayOrderId: paymentData.order_id,
              razorpaySubscriptionId: subRzpId,
              eventId,
              payload,
            });

            const [pm, created] = await Payment.findOrCreate({
              where: { razorpayPaymentId: paymentData.id },
              defaults: {
                userId,
                subscriptionId: subId,
                razorpaySubscriptionId: subRzpId || null,
                razorpayPaymentId: paymentData.id,
                amount: paymentData.amount || 0,
                currency: paymentData.currency || 'INR',
                status: 'failed',
                method: paymentData.method || null,
                billingMethod: resolvedBillingMethod,
                failureReason,
                isTestRecord: payStamp.isTestRecord,
                gatewayMode: payStamp.gatewayMode,
              },
              transaction: tx,
            });

            // Status transition rule: captured or refunded payments must NEVER revert to failed
            if (!created && pm.status !== 'captured' && pm.status !== 'refunded') {
              const mergedPayStamp = mergeTrustedBillingStamp(pm, payStamp);
              pm.status = 'failed';
              pm.failureReason = failureReason;
              pm.billingMethod = resolvedBillingMethod;
              pm.isTestRecord = mergedPayStamp.isTestRecord;
              pm.gatewayMode = mergedPayStamp.gatewayMode;
              if (paymentData.method) pm.method = paymentData.method;
              await pm.save({ transaction: tx });
            }
            recordedPayment = pm;
          }
        }
        break;
      }

      case 'order.paid': {
        const orderData = payload?.order?.entity;
        const paymentData = payload?.payment?.entity;
        if (orderData && orderData.id) {
          const userId = orderData.notes?.userId ? parseInt(orderData.notes.userId, 10) : null;
          const planCode = orderData.notes?.planCode;
          if (userId && paymentData && paymentData.id) {
            let targetSub = await Subscription.findOne({
              where: { userId, billingMethod: 'manual' },
              order: [['createdAt', 'DESC']],
              include: [{ model: Plan, as: 'plan' }],
              transaction: tx,
            });

            if (!targetSub && planCode) {
              const targetPlan = await Plan.findOne({ where: { code: planCode }, transaction: tx });
              if (targetPlan) {
                const orderSubStamp = resolveNewBillingStamp({
                  razorpayPaymentId: paymentData.id,
                  razorpayOrderId: orderData.id,
                  eventId,
                  payload,
                });
                targetSub = await Subscription.create(
                  {
                    userId,
                    planId: targetPlan.id,
                    status: 'pending',
                    billingInterval: targetPlan.billingInterval,
                    billingMethod: 'manual',
                    currentPeriodStart: new Date(),
                    currentPeriodEnd: null,
                    isTestRecord: orderSubStamp.isTestRecord,
                    gatewayMode: orderSubStamp.gatewayMode,
                  },
                  { transaction: tx }
                );
                targetSub.plan = targetPlan;
              }
            }

            if (targetSub) {
              const res = await activateSubscriptionFromPayment({
                subscription: targetSub,
                razorpayPaymentId: paymentData.id,
                razorpayOrderId: orderData.id,
                amount: paymentData.amount || orderData.amount,
                currency: paymentData.currency || orderData.currency || 'INR',
                method: paymentData.method || null,
                billingMethod: 'manual',
                transaction: tx,
              });
              affectedSubscription = res.subscription;
              recordedPayment = res.payment;
            }
          }
        }
        break;
      }

      default:
        // Ignore unhandled events safely
        break;
    }

    // 3. Mark WebhookEvent as processed
    await WebhookEvent.create(
      {
        eventId,
        eventType,
        status: 'processed',
        payload,
        isTestRecord: webhookStamp.isTestRecord,
        gatewayMode: webhookStamp.gatewayMode,
      },
      { transaction: tx }
    );

    if (!isExternalTx) {
      await tx.commit();
    }

    return {
      success: true,
      processed: true,
      eventType,
      eventId,
      subscriptionId: affectedSubscription ? affectedSubscription.id : null,
      paymentId: recordedPayment ? recordedPayment.id : null,
    };
  } catch (error) {
    if (!isExternalTx) {
      await tx.rollback();
    }
    throw error;
  }
}

/**
 * Retrieves payment and mandate status details for a user.
 */
async function getSubscriptionPaymentStatusDetails(userId) {
  // 1. Fetch current effective subscription
  const { effectivePlan, subscription, isPro, isValid } = await getEffectiveSubscription(userId);

  // 2. Fetch the latest Pro subscription (including active, past_due, pending)
  const proSub = await Subscription.findOne({
    where: {
      userId,
      status: ['active', 'past_due', 'pending'],
    },
    include: [{ model: Plan, as: 'plan', where: { code: ['pro_monthly', 'pro_yearly'] } }],
    order: [['createdAt', 'DESC']],
  });

  const targetSub = proSub || subscription;

  // 3. Fetch latest successful payment
  const latestCapturedPayment = await Payment.findOne({
    where: {
      userId,
      status: 'captured',
    },
    order: [['createdAt', 'DESC']],
  });

  // 4. Fetch latest failed payment
  const latestFailedPayment = await Payment.findOne({
    where: {
      userId,
      status: 'failed',
    },
    order: [['createdAt', 'DESC']],
  });

  // 5. Determine mandate info & billing method
  const effectiveBillingMethod = targetSub?.billingMethod || (targetSub?.razorpaySubscriptionId ? 'autopay' : (targetSub?.plan?.code === 'free' ? 'free' : 'manual'));

  let mandateMethod = null;
  let mandateType = null;
  if (effectiveBillingMethod === 'manual') {
    mandateType = 'One-Time Manual Payment';
  } else if (latestCapturedPayment?.method) {
    mandateMethod = latestCapturedPayment.method.toLowerCase();
    if (mandateMethod.includes('upi')) {
      mandateType = 'UPI AutoPay';
    } else if (mandateMethod.includes('card')) {
      mandateType = 'Card e-Mandate';
    } else {
      mandateType = latestCapturedPayment.method.toUpperCase();
    }
  }

  // 6. Determine mandate status
  let mandateStatus = 'none';
  if (effectiveBillingMethod === 'autopay' && targetSub && targetSub.plan?.code !== 'free') {
    if (targetSub.status === 'active') {
      mandateStatus = 'active';
    } else if (targetSub.status === 'past_due') {
      mandateStatus = 'past_due';
    } else if (targetSub.status === 'pending') {
      mandateStatus = 'pending_authorization';
    }
  }

  // 7. Determine 72-hour grace period details
  const now = new Date();
  const isAutoPay = effectiveBillingMethod === 'autopay';
  const inGracePeriod = Boolean(
    targetSub?.status === 'past_due' &&
    isAutoPay &&
    targetSub?.gracePeriodEndsAt &&
    new Date(targetSub.gracePeriodEndsAt) > now
  );
  const remainingHours = inGracePeriod
    ? Math.max(0, Math.ceil((new Date(targetSub.gracePeriodEndsAt).getTime() - now.getTime()) / (1000 * 60 * 60)))
    : 0;

  // 8. Determine retry eligibility
  const isPastDue = targetSub?.status === 'past_due';
  const hasRecentFailure =
    Boolean(latestFailedPayment) &&
    (!latestCapturedPayment || new Date(latestFailedPayment.createdAt) > new Date(latestCapturedPayment.createdAt));

  const canRetry = Boolean(
    targetSub &&
    targetSub.plan?.code !== 'free' &&
    (isPastDue || hasRecentFailure)
  );

  return {
    subscriptionId: targetSub?.id || null,
    razorpaySubscriptionId: targetSub?.razorpaySubscriptionId || null,
    status: targetSub?.status || 'active',
    billingMethod: effectiveBillingMethod,
    isPro,
    inGracePeriod,
    gracePeriod: {
      inGracePeriod,
      gracePeriodEndsAt: targetSub?.gracePeriodEndsAt || null,
      firstPaymentFailedAt: targetSub?.firstPaymentFailedAt || null,
      remainingHours,
    },
    plan: {
      id: targetSub?.plan?.id || effectivePlan.id,
      code: targetSub?.plan?.code || effectivePlan.code,
      name: targetSub?.plan?.name || effectivePlan.name,
      price: targetSub?.plan?.price || effectivePlan.price,
      currency: targetSub?.plan?.currency || effectivePlan.currency,
      billingInterval: targetSub?.plan?.billingInterval || effectivePlan.billingInterval,
    },
    mandate: {
      method: mandateMethod,
      type: mandateType,
      status: mandateStatus,
    },
    latestPayment: latestCapturedPayment
      ? {
          id: latestCapturedPayment.id,
          razorpayPaymentId: latestCapturedPayment.razorpayPaymentId,
          amount: latestCapturedPayment.amount,
          currency: latestCapturedPayment.currency,
          method: latestCapturedPayment.method,
          status: latestCapturedPayment.status,
          capturedAt: latestCapturedPayment.capturedAt,
          createdAt: latestCapturedPayment.createdAt,
        }
      : null,
    latestFailure: latestFailedPayment
      ? {
          id: latestFailedPayment.id,
          razorpayPaymentId: latestFailedPayment.razorpayPaymentId,
          amount: latestFailedPayment.amount,
          currency: latestFailedPayment.currency,
          method: latestFailedPayment.method,
          failureReason: latestFailedPayment.failureReason,
          status: latestFailedPayment.status,
          createdAt: latestFailedPayment.createdAt,
        }
      : null,
    canRetry,
  };
}

module.exports = {
  getOrCreateFreePlan,
  getEffectiveSubscription,
  checkFormCreationQuota,
  recordFormCreation,
  recordFormDeletion,
  activateSubscriptionFromPayment,
  processRazorpayWebhookEvent,
  getSubscriptionPaymentStatusDetails,
};
