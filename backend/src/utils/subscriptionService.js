const { Plan, UserUsage, Subscription, Form, sequelize } = require('../models');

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
 * Resolves the effective plan and subscription for a user.
 *
 * Rules:
 * - A valid, non-expired active Pro subscription grants unlimited creation (formLimit = -1).
 * - If a Pro subscription is expired (currentPeriodEnd in the past), cancelled, past_due, or pending,
 *   the user is restricted by the Free plan.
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
    freeSub = await Subscription.create(
      {
        userId,
        planId: freePlan.id,
        status: 'active',
        billingInterval: 'lifetime',
        currentPeriodStart: new Date(),
        currentPeriodEnd: null,
      },
      { transaction }
    );
    console.warn(`[Self-Healing] Created missing Free subscription for user ID ${userId}`);
    freeSub.plan = freePlan;
  }

  // 3. Find any active Pro subscriptions
  const now = new Date();
  const activeProSubs = subscriptions.filter((s) => {
    if (s.plan?.code === 'free' || s.status !== 'active') return false;

    // Check expiration if currentPeriodEnd is specified
    if (s.currentPeriodEnd) {
      const expiryDate = new Date(s.currentPeriodEnd);
      if (expiryDate < now) {
        return false; // Expired
      }
    }
    return true;
  });

  // 4. Resolve effective subscription
  if (activeProSubs.length === 1) {
    return {
      effectivePlan: activeProSubs[0].plan,
      subscription: activeProSubs[0],
      usage,
    };
  }

  if (activeProSubs.length > 1) {
    console.warn(
      `[Subscription Conflict] User ID ${userId} has ${activeProSubs.length} active Pro subscriptions. Selecting subscription with latest validity period.`
    );
    // Sort by latest currentPeriodEnd (or latest createdAt)
    activeProSubs.sort((a, b) => {
      const aEnd = a.currentPeriodEnd ? new Date(a.currentPeriodEnd).getTime() : Infinity;
      const bEnd = b.currentPeriodEnd ? new Date(b.currentPeriodEnd).getTime() : Infinity;
      return bEnd - aEnd;
    });

    return {
      effectivePlan: activeProSubs[0].plan,
      subscription: activeProSubs[0],
      usage,
    };
  }

  // Default to Free plan
  return {
    effectivePlan: freeSub.plan,
    subscription: freeSub,
    usage,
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

module.exports = {
  getOrCreateFreePlan,
  getEffectiveSubscription,
  checkFormCreationQuota,
  recordFormCreation,
  recordFormDeletion,
};
