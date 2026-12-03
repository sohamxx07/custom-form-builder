const { Subscription, Plan, Payment, sequelize } = require('../models');
const {
  getEffectiveSubscription,
  activateSubscriptionFromPayment,
  getSubscriptionPaymentStatusDetails,
} = require('../utils/subscriptionService');
const {
  isRazorpayConfigured,
  getRazorpayConfig,
  createRazorpaySubscription,
  cancelRazorpaySubscription,
  createRazorpayOrder,
  fetchRazorpayPayment,
  fetchRazorpayOrder,
  verifySubscriptionPaymentSignature,
  verifyOrderPaymentSignature,
} = require('../utils/razorpay');
const {
  resolveNewBillingStamp,
  mergeTrustedBillingStamp,
} = require('../utils/gatewayEnvironment');

// GET /api/subscriptions/current - Retrieve current user's effective subscription & usage
const getCurrentSubscription = async (req, res) => {
  try {
    const userId = req.user.id;
    const { effectivePlan, subscription, usage, isPro, isValid } = await getEffectiveSubscription(userId);

    const isUnlimited = effectivePlan.formLimit === -1;
    const remainingForms = isUnlimited
      ? null
      : Math.max(0, effectivePlan.formLimit - usage.lifetimeFormsCreated);
    const canCreateForm = isUnlimited || usage.lifetimeFormsCreated < effectivePlan.formLimit;

    const billingMethod =
      subscription.billingMethod ||
      (subscription.razorpaySubscriptionId ? 'autopay' : (effectivePlan.code === 'free' ? 'free' : 'manual'));

    return res.status(200).json({
      data: {
        isPro,
        billingMethod,
        plan: {
          id: effectivePlan.id,
          code: effectivePlan.code,
          name: effectivePlan.name,
          description: effectivePlan.description,
          price: effectivePlan.price,
          currency: effectivePlan.currency,
          billingInterval: effectivePlan.billingInterval,
          formLimit: effectivePlan.formLimit,
          features: effectivePlan.features,
        },
        subscription: {
          id: subscription.id,
          status: subscription.status,
          billingInterval: subscription.billingInterval,
          billingMethod,
          currentPeriodStart: subscription.currentPeriodStart,
          currentPeriodEnd: subscription.currentPeriodEnd,
          cancelAtPeriodEnd: Boolean(subscription.cancelAtPeriodEnd),
          cancelledAt: subscription.cancelledAt,
          inGracePeriod: Boolean(subscription.inGracePeriod),
          gracePeriodEndsAt: subscription.gracePeriodEndsAt || null,
          isValid,
          isPro,
        },
        usage: {
          lifetimeFormsCreated: usage.lifetimeFormsCreated,
          activeFormsCount: usage.activeFormsCount,
          formLimit: effectivePlan.formLimit,
          remainingForms,
          canCreateForm,
          lastFormCreatedAt: usage.lastFormCreatedAt,
        },
      },
      message: 'Subscription fetched successfully',
    });
  } catch (error) {
    console.error('Error fetching current subscription:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while fetching subscription details',
    });
  }
};

// GET /api/subscriptions/history - Retrieve current user's subscription history
const getSubscriptionHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const history = await Subscription.findAll({
      where: { userId },
      include: [
        {
          model: Plan,
          as: 'plan',
          attributes: ['id', 'code', 'name', 'price', 'currency', 'billingInterval', 'formLimit'],
        },
      ],
      attributes: [
        'id',
        'status',
        'billingInterval',
        'billingMethod',
        'currentPeriodStart',
        'currentPeriodEnd',
        'cancelAtPeriodEnd',
        'cancelledAt',
        'createdAt',
        'updatedAt',
      ],
      order: [['createdAt', 'DESC']],
    });

    return res.status(200).json({
      data: history,
      message: 'Subscription history retrieved successfully',
    });
  } catch (error) {
    console.error('Error fetching subscription history:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while fetching subscription history',
    });
  }
};

// POST /api/subscriptions/create - Initiate a Pro subscription
const createSubscription = async (req, res) => {
  const userId = req.user.id;
  const { planCode, code } = req.body || {};
  const requestedCode = (planCode || code || '').trim().toLowerCase();

  // 1. Validation: Plan code presence and format
  if (!requestedCode) {
    return res.status(400).json({
      data: null,
      message: 'Plan code is required (must be "pro_monthly" or "pro_yearly")',
      error: 'MISSING_PLAN_CODE',
    });
  }

  // Reject Free plan initiation
  if (requestedCode === 'free') {
    return res.status(400).json({
      data: null,
      message: 'The Free Plan does not require checkout or payment. Every user receives 5 lifetime forms on registration.',
      error: 'FREE_PLAN_NOT_SUBSCRIBABLE',
    });
  }

  // Allowed Pro plan codes
  const allowedCodes = ['pro_monthly', 'pro_yearly'];
  if (!allowedCodes.includes(requestedCode)) {
    return res.status(400).json({
      data: null,
      message: 'Invalid plan code. Available subscription plans are "pro_monthly" and "pro_yearly"',
      error: 'INVALID_PLAN_CODE',
    });
  }

  try {
    // 2. Fetch the plan from the database
    const plan = await Plan.findOne({ where: { code: requestedCode } });
    if (!plan) {
      return res.status(404).json({
        data: null,
        message: `Plan "${requestedCode}" was not found.`,
        error: 'PLAN_NOT_FOUND',
      });
    }

    // 3. Verify plan is active
    if (!plan.isActive) {
      return res.status(400).json({
        data: null,
        message: `Plan "${plan.name}" is currently inactive and cannot be subscribed to.`,
        error: 'PLAN_INACTIVE',
      });
    }

    // 4. Prevent duplicate active subscriptions
    // If the user already has an active, non-expired Pro subscription, they cannot create another
    const now = new Date();
    const existingActivePro = await Subscription.findOne({
      where: {
        userId,
        status: 'active',
      },
      include: [
        {
          model: Plan,
          as: 'plan',
          where: { code: allowedCodes },
        },
      ],
    });

    if (existingActivePro) {
      const isPeriodValid =
        !existingActivePro.currentPeriodEnd || new Date(existingActivePro.currentPeriodEnd) > now;
      if (isPeriodValid) {
        return res.status(409).json({
          data: null,
          message: 'You already have an active Pro subscription. You cannot initiate a new subscription while your current Pro plan is active.',
          error: 'ALREADY_SUBSCRIBED',
        });
      }
    }

    // 5. Verify Razorpay configuration
    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        data: null,
        message: 'Payment gateway is currently not configured. Please contact support.',
        error: 'GATEWAY_NOT_CONFIGURED',
      });
    }

    // 6. Verify plan has a genuine Razorpay Plan ID
    if (!plan.razorpayPlanId) {
      return res.status(503).json({
        data: null,
        message: 'Recurring subscriptions for this plan are temporarily unavailable. The payment gateway plan has not been linked yet. Please try again later or contact support.',
        error: 'PLAN_NOT_LINKED',
      });
    }

    // 7. Calculate total billing cycles
    // monthly: 60 cycles (5 years); yearly: 10 cycles (10 years)
    const totalCount = plan.billingInterval === 'year' ? 10 : 60;

    // 8. Invoke Razorpay Subscriptions API
    const client = req.razorpayClient || req.app.get('razorpayClient') || null;
    let rzpSubscription;

    try {
      rzpSubscription = await createRazorpaySubscription({
        planId: plan.razorpayPlanId,
        totalCount,
        notes: {
          userId: String(userId),
          userEmail: req.user.email || '',
          planCode: plan.code,
        },
        client,
      });
    } catch (rzpErr) {
      const statusCode = rzpErr.statusCode || (rzpErr.error && rzpErr.error.code);
      if (
        statusCode === 401 ||
        (rzpErr.error && String(rzpErr.error.description).includes('Subscriptions'))
      ) {
        return res.status(503).json({
          data: null,
          message: 'Recurring subscriptions are temporarily unavailable as the payment gateway subscriptions module is pending activation on this merchant account. Please try again later.',
          error: 'RAZORPAY_SUBSCRIPTIONS_UNAVAILABLE',
        });
      }

      console.error('Razorpay subscription creation failed:', rzpErr.message || rzpErr);
      return res.status(502).json({
        data: null,
        message: 'Payment gateway failed to create subscription. Please try again later.',
        error: 'GATEWAY_ERROR',
      });
    }

    // 9. Save subscription record in database inside transaction
    const config = getRazorpayConfig();
    const transactionOptions = {};
    if (sequelize.getDialect() === 'sqlite') {
      transactionOptions.type = sequelize.Sequelize.Transaction.TYPES.IMMEDIATE;
    }
    const transaction = await sequelize.transaction(transactionOptions);

    let newSubscription;
    try {
      // Clean up any stale previous pending subscriptions for this user
      await Subscription.update(
        {
          status: 'cancelled',
          cancelledAt: new Date(),
        },
        {
          where: {
            userId,
            status: 'pending',
          },
          transaction,
        }
      );

      // Create new pending subscription record
      const billingStamp = resolveNewBillingStamp({
        razorpaySubscriptionId: rzpSubscription.id,
        payload: rzpSubscription,
      });

      newSubscription = await Subscription.create(
        {
          userId,
          planId: plan.id,
          status: 'pending', // Strictly pending! Pro access is NOT activated yet.
          billingInterval: plan.billingInterval,
          billingMethod: 'autopay',
          currentPeriodStart: new Date(),
          currentPeriodEnd: null,
          cancelAtPeriodEnd: false,
          razorpaySubscriptionId: rzpSubscription.id,
          razorpayCustomerId: rzpSubscription.customer_id || null,
          isTestRecord: billingStamp.isTestRecord,
          gatewayMode: billingStamp.gatewayMode,
          metadata: {
            razorpayPlanId: plan.razorpayPlanId,
            shortUrl: rzpSubscription.short_url || null,
            totalCount,
            createdAt: new Date().toISOString(),
          },
        },
        { transaction }
      );

      await transaction.commit();
    } catch (dbErr) {
      await transaction.rollback();
      throw dbErr;
    }

    // 10. Return clean, sanitized response
    return res.status(201).json({
      data: {
        subscriptionId: newSubscription.id,
        status: newSubscription.status, // "pending"
        billingMethod: 'autopay',
        razorpaySubscriptionId: newSubscription.razorpaySubscriptionId,
        razorpayKeyId: config.keyId,
        plan: {
          id: plan.id,
          code: plan.code,
          name: plan.name,
          price: plan.price,
          currency: plan.currency,
          billingInterval: plan.billingInterval,
        },
        checkout: {
          subscriptionId: newSubscription.razorpaySubscriptionId,
          key: config.keyId,
          name: 'CloudForms',
          description: `CloudForms ${plan.name} Subscription`,
          amount: plan.price,
          currency: plan.currency,
          notes: {
            subscriptionId: newSubscription.razorpaySubscriptionId,
            planCode: plan.code,
            userId: String(userId),
            billingMethod: 'autopay',
          },
        },
      },
      message: 'Subscription initiated successfully. Please complete payment authorization to activate your Pro subscription.',
    });
  } catch (error) {
    console.error('Error creating subscription:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while initiating subscription',
      error: 'INTERNAL_ERROR',
    });
  }
};

// POST /api/subscriptions/verify - Verify Razorpay payment signature & activate subscription
const verifySubscriptionPayment = async (req, res) => {
  const userId = req.user.id;
  const {
    razorpay_payment_id,
    razorpay_subscription_id,
    razorpay_signature,
  } = req.body || {};

  // 1. Parameter presence validation
  if (!razorpay_payment_id || !razorpay_subscription_id || !razorpay_signature) {
    return res.status(400).json({
      data: null,
      message: 'Missing required payment verification parameters (razorpay_payment_id, razorpay_subscription_id, razorpay_signature)',
      error: 'INVALID_PARAMETERS',
    });
  }

  // 2. Cryptographic signature verification using HMAC-SHA256 & timingSafeEqual
  const secretOverride = req.razorpaySecretOverride || req.app.get('razorpaySecretOverride') || null;
  const isSignatureValid = verifySubscriptionPaymentSignature({
    razorpayPaymentId: razorpay_payment_id,
    razorpaySubscriptionId: razorpay_subscription_id,
    razorpaySignature: razorpay_signature,
    secret: secretOverride,
  });

  if (!isSignatureValid) {
    return res.status(400).json({
      data: null,
      message: 'Invalid payment signature. Payment verification failed.',
      error: 'INVALID_SIGNATURE',
    });
  }

  try {
    // 3. Database lookup for subscription
    const subscription = await Subscription.findOne({
      where: { razorpaySubscriptionId: razorpay_subscription_id.trim() },
      include: [{ model: Plan, as: 'plan' }],
    });

    if (!subscription) {
      return res.status(404).json({
        data: null,
        message: 'Subscription record not found for the provided subscription ID.',
        error: 'SUBSCRIPTION_NOT_FOUND',
      });
    }

    // 4. Tenant isolation: verify user ownership
    if (subscription.userId !== userId) {
      return res.status(403).json({
        data: null,
        message: 'Unauthorized. You do not own this subscription.',
        error: 'FORBIDDEN',
      });
    }

    // 5. Replay & lifecycle checks on payment ID and subscription state
    const cleanPaymentId = razorpay_payment_id.trim();
    const existingPayment = await Payment.findOne({
      where: { razorpayPaymentId: cleanPaymentId },
    });

    if (existingPayment && existingPayment.status === 'captured') {
      if (existingPayment.userId !== userId) {
        return res.status(403).json({
          data: null,
          message: 'Unauthorized. This payment belongs to another user.',
          error: 'FORBIDDEN',
        });
      }

      if (subscription.status === 'active') {
        return res.status(200).json({
          data: {
            subscriptionId: subscription.id,
            status: subscription.status,
            billingMethod: subscription.billingMethod || 'autopay',
            isPro: true,
            currentPeriodStart: subscription.currentPeriodStart,
            currentPeriodEnd: subscription.currentPeriodEnd,
            plan: {
              id: subscription.plan.id,
              code: subscription.plan.code,
              name: subscription.plan.name,
            },
          },
          message: 'Subscription is already active.',
        });
      }

      return res.status(409).json({
        data: null,
        message: 'This payment was already captured previously. Please authorize a new payment to activate or recover your subscription.',
        error: 'PAYMENT_ALREADY_PROCESSED',
      });
    }

    if (subscription.status === 'cancelled' || subscription.status === 'expired') {
      return res.status(400).json({
        data: null,
        message: `Cannot verify payment for a ${subscription.status} subscription.`,
        error: subscription.status === 'expired' ? 'SUBSCRIPTION_EXPIRED' : 'SUBSCRIPTION_CANCELLED',
      });
    }

    // Idempotent return if subscription is already active
    if (subscription.status === 'active') {
      return res.status(200).json({
        data: {
          subscriptionId: subscription.id,
          status: subscription.status,
          billingMethod: subscription.billingMethod || 'autopay',
          isPro: true,
          currentPeriodStart: subscription.currentPeriodStart,
          currentPeriodEnd: subscription.currentPeriodEnd,
          plan: {
            id: subscription.plan.id,
            code: subscription.plan.code,
            name: subscription.plan.name,
          },
        },
        message: 'Subscription is already active.',
      });
    }

    // 5b. Gateway payment verification when live/mock client supports payments.fetch
    const client = req.razorpayClient || req.app.get('razorpayClient') || null;
    if (client && typeof client.payments?.fetch === 'function') {
      try {
        const gatewayPayment = await client.payments.fetch(cleanPaymentId);
        if (gatewayPayment) {
          if (
            gatewayPayment.status &&
            !['captured', 'authorized'].includes(gatewayPayment.status)
          ) {
            return res.status(400).json({
              data: null,
              message: `Payment is in "${gatewayPayment.status}" state and cannot activate subscription.`,
              error: 'PAYMENT_NOT_CAPTURED',
            });
          }
          if (subscription.plan?.price && gatewayPayment.amount && gatewayPayment.amount < subscription.plan.price) {
            return res.status(400).json({
              data: null,
              message: `Payment amount (${gatewayPayment.amount}) is less than plan price (${subscription.plan.price}).`,
              error: 'AMOUNT_MISMATCH',
            });
          }
        }
      } catch (fetchErr) {
        console.warn('[AutoPay Verify] Gateway payment fetch check bypassed:', fetchErr.message);
      }
    }

    // 6. Centralized activation & payment recording
    const { subscription: activatedSub, payment } = await activateSubscriptionFromPayment({
      subscription,
      razorpayPaymentId: cleanPaymentId,
      razorpaySignature: razorpay_signature.trim(),
      billingMethod: 'autopay',
    });

    return res.status(200).json({
      data: {
        subscriptionId: activatedSub.id,
        status: activatedSub.status,
        billingMethod: 'autopay',
        isPro: true,
        currentPeriodStart: activatedSub.currentPeriodStart,
        currentPeriodEnd: activatedSub.currentPeriodEnd,
        paymentId: payment ? payment.id : null,
        plan: {
          id: activatedSub.plan.id,
          code: activatedSub.plan.code,
          name: activatedSub.plan.name,
        },
      },
      message: 'Payment verified and Pro subscription activated successfully.',
    });
  } catch (error) {
    console.error('Error verifying subscription payment:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while verifying payment',
      error: 'INTERNAL_ERROR',
    });
  }
};

// POST /api/subscriptions/manual/create-order - Create Razorpay order for one-time manual payment
const createManualOrder = async (req, res) => {
  const userId = req.user.id;
  const { planCode, code } = req.body || {};
  const requestedCode = (planCode || code || '').trim().toLowerCase();

  // 1. Validation: Plan code presence and format
  if (!requestedCode) {
    return res.status(400).json({
      data: null,
      message: 'Plan code is required (must be "pro_monthly" or "pro_yearly")',
      error: 'MISSING_PLAN_CODE',
    });
  }

  // Reject Free plan initiation
  if (requestedCode === 'free') {
    return res.status(400).json({
      data: null,
      message: 'The Free Plan does not require payment. Every user receives 5 lifetime forms on registration.',
      error: 'FREE_PLAN_NOT_SUBSCRIBABLE',
    });
  }

  // Allowed Pro plan codes
  const allowedCodes = ['pro_monthly', 'pro_yearly'];
  if (!allowedCodes.includes(requestedCode)) {
    return res.status(400).json({
      data: null,
      message: 'Invalid plan code. Available subscription plans are "pro_monthly" and "pro_yearly"',
      error: 'INVALID_PLAN_CODE',
    });
  }

  try {
    // 2. Fetch the plan from the database
    const plan = await Plan.findOne({ where: { code: requestedCode } });
    if (!plan) {
      return res.status(404).json({
        data: null,
        message: `Plan "${requestedCode}" was not found.`,
        error: 'PLAN_NOT_FOUND',
      });
    }

    if (!plan.isActive) {
      return res.status(400).json({
        data: null,
        message: `Plan "${plan.name}" is currently inactive and cannot be purchased.`,
        error: 'PLAN_INACTIVE',
      });
    }

    // 3. Prevent duplicate active AutoPay recurring subscriptions
    const existingAutoPay = await Subscription.findOne({
      where: {
        userId,
        status: 'active',
        billingMethod: 'autopay',
      },
    });

    const now = new Date();
    if (existingAutoPay && (!existingAutoPay.currentPeriodEnd || new Date(existingAutoPay.currentPeriodEnd) > now)) {
      return res.status(409).json({
        data: null,
        message: 'You already have an active AutoPay subscription. Please cancel your recurring mandate from Dashboard before making manual renewal payments.',
        error: 'ACTIVE_AUTOPAY_EXISTS',
      });
    }

    // 4. Verify Razorpay configuration
    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        data: null,
        message: 'Payment gateway is currently not configured. Please contact support.',
        error: 'GATEWAY_NOT_CONFIGURED',
      });
    }

    const config = getRazorpayConfig();
    const client = req.razorpayClient || req.app.get('razorpayClient') || null;

    // 5. Create Razorpay Order
    let rzpOrder;
    try {
      rzpOrder = await createRazorpayOrder({
        amount: plan.price,
        currency: plan.currency || 'INR',
        receipt: `rcpt_m_${userId}_${Date.now()}`,
        notes: {
          userId: String(userId),
          planCode: plan.code,
          billingMethod: 'manual',
        },
        client,
      });
    } catch (orderErr) {
      console.error('Failed to create Razorpay order:', orderErr);
      return res.status(502).json({
        data: null,
        message: 'Payment gateway failed to create order. Please try again later.',
        error: 'GATEWAY_ERROR',
      });
    }

    // 6. Return clean, sanitized order and checkout options
    return res.status(201).json({
      data: {
        orderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        keyId: config.keyId,
        billingMethod: 'manual',
        plan: {
          id: plan.id,
          code: plan.code,
          name: plan.name,
          price: plan.price,
          currency: plan.currency,
          billingInterval: plan.billingInterval,
        },
        checkout: {
          orderId: rzpOrder.id,
          key: config.keyId,
          name: 'CloudForms',
          description: `CloudForms ${plan.name} - One-Time Payment`,
          amount: plan.price,
          currency: plan.currency,
          notes: {
            orderId: rzpOrder.id,
            planCode: plan.code,
            userId: String(userId),
            billingMethod: 'manual',
          },
        },
      },
      message: 'One-time payment order generated successfully. Please complete payment to activate your Pro workspace.',
    });
  } catch (error) {
    console.error('Error creating manual order:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while creating order',
      error: 'INTERNAL_ERROR',
    });
  }
};

// POST /api/subscriptions/manual/verify - Verify one-time manual payment signature & activate/renew Pro
const verifyManualPayment = async (req, res) => {
  const userId = req.user.id;
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    planCode,
  } = req.body || {};

  // 1. Parameter presence validation
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({
      data: null,
      message: 'Missing required payment verification parameters (razorpay_order_id, razorpay_payment_id, razorpay_signature)',
      error: 'INVALID_PARAMETERS',
    });
  }

  // 2. Cryptographic signature verification using HMAC-SHA256 & timingSafeEqual
  const secretOverride = req.razorpaySecretOverride || req.app.get('razorpaySecretOverride') || null;
  const isSignatureValid = verifyOrderPaymentSignature({
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
    razorpaySignature: razorpay_signature,
    secret: secretOverride,
  });

  if (!isSignatureValid) {
    return res.status(400).json({
      data: null,
      message: 'Invalid payment signature. Payment verification failed.',
      error: 'INVALID_SIGNATURE',
    });
  }

  try {
    // 3. Resolve plan
    const requestedCode = (planCode || '').trim().toLowerCase();
    let plan = null;
    if (requestedCode) {
      plan = await Plan.findOne({ where: { code: requestedCode } });
    }
    if (!plan) {
      plan = await Plan.findOne({ where: { code: 'pro_monthly' } });
    }

    if (!plan) {
      return res.status(404).json({
        data: null,
        message: 'Plan not found.',
        error: 'PLAN_NOT_FOUND',
      });
    }

    // 4. Check for replay/duplicate payment verification
    const existingPayment = await Payment.findOne({
      where: { razorpayPaymentId: razorpay_payment_id.trim() },
    });

    if (existingPayment && existingPayment.status === 'captured') {
      if (existingPayment.userId !== userId) {
        return res.status(403).json({
          data: null,
          message: 'Unauthorized. This payment belongs to another user.',
          error: 'FORBIDDEN',
        });
      }

      const existingSub = await Subscription.findByPk(existingPayment.subscriptionId, {
        include: [{ model: Plan, as: 'plan' }],
      });

      return res.status(200).json({
        data: {
          subscriptionId: existingSub ? existingSub.id : null,
          status: existingSub ? existingSub.status : 'active',
          billingMethod: 'manual',
          isPro: true,
          currentPeriodStart: existingSub?.currentPeriodStart,
          currentPeriodEnd: existingSub?.currentPeriodEnd,
          plan: {
            id: plan.id,
            code: plan.code,
            name: plan.name,
          },
        },
        message: 'Payment was already verified and Pro subscription is active.',
      });
    }

    // 5. Cross-tenant order ownership check via Razorpay order notes
    const client = req.razorpayClient || req.app.get('razorpayClient') || null;
    try {
      const gatewayOrder = await fetchRazorpayOrder({ orderId: razorpay_order_id.trim(), client });
      if (gatewayOrder && gatewayOrder.notes?.userId) {
        const orderUserId = parseInt(gatewayOrder.notes.userId, 10);
        if (orderUserId && orderUserId !== userId) {
          return res.status(403).json({
            data: null,
            message: 'Unauthorized. This order was created for another user.',
            error: 'FORBIDDEN',
          });
        }
      }
    } catch (orderErr) {
      console.warn('[Manual Verify] Gateway order fetch check bypassed:', orderErr.message);
    }

    if (client && typeof client.payments?.fetch === 'function') {
      try {
        const gatewayPayment = await client.payments.fetch(razorpay_payment_id.trim());
        if (gatewayPayment) {
          if (gatewayPayment.order_id && gatewayPayment.order_id !== razorpay_order_id.trim()) {
            return res.status(400).json({
              data: null,
              message: 'Order ID mismatch between signature and gateway record.',
              error: 'ORDER_MISMATCH',
            });
          }
          if (gatewayPayment.amount && gatewayPayment.amount < plan.price) {
            return res.status(400).json({
              data: null,
              message: `Payment amount (${gatewayPayment.amount}) is less than plan price (${plan.price}).`,
              error: 'AMOUNT_MISMATCH',
            });
          }
        }
      } catch (fetchErr) {
        console.warn('[Manual Verify] Gateway payment fetch check bypassed:', fetchErr.message);
      }
    }

    // 6. Find or create user's manual subscription within transaction
    const transactionOptions = {};
    if (sequelize.getDialect() === 'sqlite') {
      transactionOptions.type = sequelize.Sequelize.Transaction.TYPES.IMMEDIATE;
    }
    const transaction = await sequelize.transaction(transactionOptions);

    let activeSub;
    let paymentRecord;

    try {
      const existingManualSub = await Subscription.findOne({
        where: {
          userId,
          billingMethod: 'manual',
        },
        order: [['createdAt', 'DESC']],
        transaction,
      });

      const now = new Date();
      let newPeriodStart = now;
      let newPeriodEnd;

      const interval = plan.billingInterval || 'month';
      if (
        existingManualSub &&
        existingManualSub.status === 'active' &&
        existingManualSub.currentPeriodEnd &&
        new Date(existingManualSub.currentPeriodEnd) > now
      ) {
        // Seamless manual renewal: extend currentPeriodEnd by billing interval!
        newPeriodStart = existingManualSub.currentPeriodStart;
        const currentEnd = new Date(existingManualSub.currentPeriodEnd);
        if (interval === 'year') {
          currentEnd.setFullYear(currentEnd.getFullYear() + 1);
        } else {
          currentEnd.setMonth(currentEnd.getMonth() + 1);
        }
        newPeriodEnd = currentEnd;
      } else {
        // Fresh activation or reactivation of expired subscription
        const end = new Date(now);
        if (interval === 'year') {
          end.setFullYear(end.getFullYear() + 1);
        } else {
          end.setMonth(end.getMonth() + 1);
        }
        newPeriodEnd = end;
      }

      const manualStamp = resolveNewBillingStamp({
        razorpayPaymentId: razorpay_payment_id.trim(),
        razorpayOrderId: razorpay_order_id.trim(),
      });

      if (existingManualSub) {
        const mergedSubStamp = mergeTrustedBillingStamp(existingManualSub, manualStamp);
        existingManualSub.planId = plan.id;
        existingManualSub.status = 'active';
        existingManualSub.billingInterval = plan.billingInterval;
        existingManualSub.billingMethod = 'manual';
        existingManualSub.currentPeriodStart = newPeriodStart;
        existingManualSub.currentPeriodEnd = newPeriodEnd;
        existingManualSub.cancelAtPeriodEnd = false;
        existingManualSub.cancelledAt = null;
        existingManualSub.firstPaymentFailedAt = null;
        existingManualSub.gracePeriodEndsAt = null;
        existingManualSub.isTestRecord = mergedSubStamp.isTestRecord;
        existingManualSub.gatewayMode = mergedSubStamp.gatewayMode;
        await existingManualSub.save({ transaction });
        activeSub = existingManualSub;
      } else {
        activeSub = await Subscription.create(
          {
            userId,
            planId: plan.id,
            status: 'active',
            billingInterval: plan.billingInterval,
            billingMethod: 'manual',
            currentPeriodStart: newPeriodStart,
            currentPeriodEnd: newPeriodEnd,
            cancelAtPeriodEnd: false,
            razorpaySubscriptionId: null,
            razorpayCustomerId: null,
            isTestRecord: manualStamp.isTestRecord,
            gatewayMode: manualStamp.gatewayMode,
          },
          { transaction }
        );
      }

      // Record Payment
      paymentRecord = await Payment.create(
        {
          userId,
          subscriptionId: activeSub.id,
          razorpayOrderId: razorpay_order_id.trim(),
          razorpayPaymentId: razorpay_payment_id.trim(),
          razorpaySignature: razorpay_signature.trim(),
          amount: plan.price,
          currency: plan.currency || 'INR',
          status: 'captured',
          billingMethod: 'manual',
          method: 'Online',
          failureReason: null,
          capturedAt: now,
          isTestRecord: manualStamp.isTestRecord,
          gatewayMode: manualStamp.gatewayMode,
        },
        { transaction }
      );

      await transaction.commit();
    } catch (dbErr) {
      await transaction.rollback();
      throw dbErr;
    }

    return res.status(200).json({
      data: {
        subscriptionId: activeSub.id,
        status: activeSub.status,
        billingMethod: 'manual',
        isPro: true,
        currentPeriodStart: activeSub.currentPeriodStart,
        currentPeriodEnd: activeSub.currentPeriodEnd,
        paymentId: paymentRecord.id,
        plan: {
          id: plan.id,
          code: plan.code,
          name: plan.name,
          billingInterval: plan.billingInterval,
        },
      },
      message: 'One-time payment verified successfully. Pro workspace activated.',
    });
  } catch (error) {
    console.error('Error verifying manual payment:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while verifying payment',
      error: 'INTERNAL_ERROR',
    });
  }
};

// POST /api/subscriptions/cancel - Cancel user's active Pro subscription
const cancelSubscription = async (req, res) => {
  try {
    const userId = req.user.id;
    const { subscriptionId, cancelAtCycleEnd = true } = req.body || {};
    const shouldCancelAtPeriodEnd = cancelAtCycleEnd !== false;

    // 1. Locate the subscription to cancel
    let subscription;
    if (subscriptionId) {
      const isNumeric = !isNaN(Number(subscriptionId));
      subscription = await Subscription.findOne({
        where: isNumeric
          ? { id: Number(subscriptionId) }
          : { razorpaySubscriptionId: String(subscriptionId).trim() },
        include: [{ model: Plan, as: 'plan' }],
      });

      if (!subscription) {
        return res.status(404).json({
          data: null,
          message: 'Subscription record not found.',
          error: 'SUBSCRIPTION_NOT_FOUND',
        });
      }

      // Cross-tenant protection: verify user owns this subscription
      if (subscription.userId !== userId) {
        return res.status(403).json({
          data: null,
          message: 'Unauthorized. You do not own this subscription.',
          error: 'FORBIDDEN',
        });
      }
    } else {
      // Find active Pro subscription for this user
      subscription = await Subscription.findOne({
        where: {
          userId,
          status: 'active',
        },
        include: [
          {
            model: Plan,
            as: 'plan',
            where: { code: ['pro_monthly', 'pro_yearly'] },
          },
        ],
        order: [['createdAt', 'DESC']],
      });

      if (!subscription) {
        // Check if user has only a Free plan subscription
        const freeSub = await Subscription.findOne({
          where: { userId },
          include: [{ model: Plan, as: 'plan', where: { code: 'free' } }],
        });

        if (freeSub) {
          return res.status(400).json({
            data: null,
            message: 'Free Plan cannot be cancelled. It has no recurring billing or payment commitment.',
            error: 'FREE_PLAN_CANNOT_BE_CANCELLED',
          });
        }

        return res.status(404).json({
          data: null,
          message: 'No active Pro subscription found to cancel.',
          error: 'NO_ACTIVE_SUBSCRIPTION',
        });
      }
    }

    // 2. Validate plan type: Free plan cannot be cancelled
    if (!subscription.plan || subscription.plan.code === 'free') {
      return res.status(400).json({
        data: null,
        message: 'Free Plan cannot be cancelled. It has no recurring billing or payment commitment.',
        error: 'FREE_PLAN_CANNOT_BE_CANCELLED',
      });
    }

    // 3. Validate status
    if (subscription.status === 'pending') {
      return res.status(400).json({
        data: null,
        message: 'Pending subscriptions cannot be cancelled because they have not been activated or billed.',
        error: 'PENDING_SUBSCRIPTION_CANNOT_BE_CANCELLED',
      });
    }

    if (subscription.status === 'expired') {
      return res.status(400).json({
        data: null,
        message: 'This subscription has already expired.',
        error: 'SUBSCRIPTION_EXPIRED',
      });
    }

    if (subscription.status === 'cancelled') {
      return res.status(400).json({
        data: null,
        message: 'This subscription has already been cancelled.',
        error: 'ALREADY_CANCELLED',
      });
    }

    // 4. Prevent duplicate cancellation: check if already scheduled
    if (subscription.cancelAtPeriodEnd) {
      return res.status(409).json({
        data: {
          subscriptionId: subscription.id,
          status: subscription.status,
          cancelAtPeriodEnd: true,
          cancelledAt: subscription.cancelledAt,
          currentPeriodEnd: subscription.currentPeriodEnd,
        },
        message: 'This subscription is already scheduled for cancellation at the end of the current billing cycle.',
        error: 'ALREADY_SCHEDULED_FOR_CANCELLATION',
      });
    }

    // 5. Call Razorpay Subscriptions API if subscription has a razorpaySubscriptionId
    const client = req.razorpayClient || req.app.get('razorpayClient') || null;
    if (subscription.razorpaySubscriptionId) {
      try {
        await cancelRazorpaySubscription({
          subscriptionId: subscription.razorpaySubscriptionId,
          cancelAtCycleEnd: shouldCancelAtPeriodEnd,
          client,
        });
      } catch (rzpErr) {
        const statusCode = rzpErr.statusCode || (rzpErr.error && rzpErr.error.code);
        if (
          statusCode === 401 ||
          (rzpErr.error && String(rzpErr.error.description).includes('Subscriptions'))
        ) {
          return res.status(503).json({
            data: null,
            message: 'Payment gateway subscriptions module is unavailable. Cancellation could not be processed with gateway.',
            error: 'RAZORPAY_SUBSCRIPTIONS_UNAVAILABLE',
          });
        }

        console.error('Razorpay subscription cancellation failed:', rzpErr.message || rzpErr);
        return res.status(502).json({
          data: null,
          message: 'Payment gateway failed to process cancellation. Please try again later or contact support.',
          error: 'GATEWAY_ERROR',
        });
      }
    }

    // 6. Update database record within transaction
    const transactionOptions = {};
    if (sequelize.getDialect() === 'sqlite') {
      transactionOptions.type = sequelize.Sequelize.Transaction.TYPES.IMMEDIATE;
    }
    const transaction = await sequelize.transaction(transactionOptions);

    const now = new Date();
    try {
      if (shouldCancelAtPeriodEnd) {
        subscription.cancelAtPeriodEnd = true;
        subscription.cancelledAt = now;
        // Status remains 'active' until currentPeriodEnd expires
      } else {
        subscription.status = 'cancelled';
        subscription.cancelAtPeriodEnd = false;
        subscription.cancelledAt = now;
      }

      await subscription.save({ transaction });
      await transaction.commit();
    } catch (dbErr) {
      await transaction.rollback();
      throw dbErr;
    }

    // 7. Determine effective Pro status
    const isProActive =
      shouldCancelAtPeriodEnd &&
      (!subscription.currentPeriodEnd || new Date(subscription.currentPeriodEnd) > now);

    return res.status(200).json({
      data: {
        subscriptionId: subscription.id,
        status: subscription.status,
        cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
        cancelledAt: subscription.cancelledAt,
        currentPeriodStart: subscription.currentPeriodStart,
        currentPeriodEnd: subscription.currentPeriodEnd,
        isPro: isProActive,
        plan: {
          id: subscription.plan.id,
          code: subscription.plan.code,
          name: subscription.plan.name,
          billingInterval: subscription.plan.billingInterval,
        },
      },
      message: shouldCancelAtPeriodEnd
        ? `Subscription scheduled for cancellation. You maintain full Pro access and unlimited forms until ${
            subscription.currentPeriodEnd
              ? new Date(subscription.currentPeriodEnd).toLocaleDateString()
              : 'the end of your billing cycle'
          }. No further charges will occur.`
        : 'Subscription has been cancelled immediately.',
    });
  } catch (error) {
    console.error('Error cancelling subscription:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while cancelling subscription',
      error: 'INTERNAL_ERROR',
    });
  }
};

// GET /api/subscriptions/payment-status - Retrieve subscription payment, mandate, and retry status
const getSubscriptionPaymentStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    const statusData = await getSubscriptionPaymentStatusDetails(userId);
    return res.status(200).json({
      data: statusData,
      message: 'Subscription payment status retrieved successfully',
    });
  } catch (error) {
    console.error('Error fetching subscription payment status:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while fetching payment status',
      error: 'INTERNAL_ERROR',
    });
  }
};

// POST /api/subscriptions/retry-payment - Initiate retry checkout for a past-due subscription
const retrySubscriptionPayment = async (req, res) => {
  try {
    const userId = req.user.id;
    const { subscriptionId } = req.body || {};

    // 1. Locate the subscription to retry
    let subscription;
    if (subscriptionId) {
      const isNumeric = !isNaN(Number(subscriptionId));
      subscription = await Subscription.findOne({
        where: isNumeric
          ? { id: Number(subscriptionId) }
          : { razorpaySubscriptionId: String(subscriptionId).trim() },
        include: [{ model: Plan, as: 'plan' }],
      });

      if (!subscription) {
        return res.status(404).json({
          data: null,
          message: 'Subscription record not found.',
          error: 'SUBSCRIPTION_NOT_FOUND',
        });
      }

      // Tenant isolation: verify user ownership
      if (subscription.userId !== userId) {
        return res.status(403).json({
          data: null,
          message: 'Unauthorized. You do not own this subscription.',
          error: 'FORBIDDEN',
        });
      }
    } else {
      // Find latest non-cancelled subscription for user
      subscription = await Subscription.findOne({
        where: {
          userId,
          status: ['past_due', 'pending'],
        },
        include: [
          {
            model: Plan,
            as: 'plan',
            where: { code: ['pro_monthly', 'pro_yearly'] },
          },
        ],
        order: [['createdAt', 'DESC']],
      });
    }

    if (!subscription) {
      // Check if user has an active Pro sub with no issues
      const activeSub = await Subscription.findOne({
        where: { userId, status: 'active' },
        include: [{ model: Plan, as: 'plan', where: { code: ['pro_monthly', 'pro_yearly'] } }],
      });
      if (activeSub) {
        return res.status(400).json({
          data: null,
          message: 'Your subscription is currently active with no failed payments. Retry is not required.',
          error: 'RETRY_NOT_REQUIRED',
        });
      }

      // Check if user is only on Free
      return res.status(400).json({
        data: null,
        message: 'No past-due or failed subscription found to retry.',
        error: 'NO_RETRYABLE_SUBSCRIPTION',
      });
    }

    // Validate plan
    if (!subscription.plan || subscription.plan.code === 'free') {
      return res.status(400).json({
        data: null,
        message: 'Free Plan has no recurring payments and cannot be retried.',
        error: 'FREE_PLAN_NOT_RETRYABLE',
      });
    }

    // Validate status: cannot retry cancelled or expired
    if (subscription.status === 'cancelled') {
      return res.status(400).json({
        data: null,
        message: 'This subscription has been cancelled and cannot be retried. Please create a new subscription.',
        error: 'SUBSCRIPTION_CANCELLED',
      });
    }

    if (subscription.status === 'expired') {
      return res.status(400).json({
        data: null,
        message: 'This subscription has expired. Please create a new subscription.',
        error: 'SUBSCRIPTION_EXPIRED',
      });
    }

    // Verify subscription has genuine gateway subscription ID
    if (!subscription.razorpaySubscriptionId) {
      return res.status(503).json({
        data: null,
        message: 'Payment gateway subscription is not linked. Please contact support.',
        error: 'PLAN_NOT_LINKED',
      });
    }

    // Check gateway configuration
    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        data: null,
        message: 'Payment gateway is currently not configured.',
        error: 'GATEWAY_NOT_CONFIGURED',
      });
    }

    const config = getRazorpayConfig();

    // Find latest failure reason if any
    const latestFailure = await Payment.findOne({
      where: {
        userId,
        status: 'failed',
      },
      order: [['createdAt', 'DESC']],
    });

    return res.status(200).json({
      data: {
        subscriptionId: subscription.id,
        razorpaySubscriptionId: subscription.razorpaySubscriptionId,
        status: subscription.status,
        plan: {
          id: subscription.plan.id,
          code: subscription.plan.code,
          name: subscription.plan.name,
          price: subscription.plan.price,
          currency: subscription.plan.currency,
          billingInterval: subscription.plan.billingInterval,
        },
        failureReason: latestFailure?.failureReason || 'Previous payment attempt failed',
        checkout: {
          subscriptionId: subscription.razorpaySubscriptionId,
          key: config.keyId,
          name: 'CloudForms',
          description: `CloudForms ${subscription.plan.name} - Payment Recovery`,
          amount: subscription.plan.price,
          currency: subscription.plan.currency,
          subscriptionCardChange: true, // Official Razorpay Subscriptions Checkout parameter
          notes: {
            subscriptionId: subscription.razorpaySubscriptionId,
            planCode: subscription.plan.code,
            userId: String(userId),
            isRecovery: 'true',
          },
        },
      },
      message: 'Recovery checkout session generated successfully. Please authorize payment to restore Pro access.',
    });
  } catch (error) {
    console.error('Error initiating retry payment:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while generating payment retry session',
      error: 'INTERNAL_ERROR',
    });
  }
};

module.exports = {
  getCurrentSubscription,
  getSubscriptionHistory,
  createSubscription,
  verifySubscriptionPayment,
  createManualOrder,
  verifyManualPayment,
  cancelSubscription,
  getSubscriptionPaymentStatus,
  retrySubscriptionPayment,
};
