const { Op } = require('sequelize');
const { User, UserUsage, Form, Plan, Subscription, Payment, WebhookEvent } = require('../models');
const { generateReceiptNumber } = require('../utils/invoiceGenerator');
const {
  formatPaise,
  resolveSubscriptionBillingMethod,
  resolvePaymentBillingMethod,
  resolvePaymentPlanMeta,
  resolveEffectiveSubscriptionStatus,
  resolveUserPlanSnapshot,
  sanitizeWebhookSummary,
} = require('../utils/adminStatsService');

function parsePagination(query, defaultLimit = 15) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, offset: (page - 1) * limit };
}

function paginateArray(items, page, limit) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  return {
    items: items.slice(start, start + limit),
    pagination: {
      total,
      page: safePage,
      limit,
      totalPages,
    },
  };
}

function buildDateRange(startDate, endDate) {
  let start = null;
  let end = null;
  if (startDate) {
    const d = new Date(startDate);
    if (!Number.isNaN(d.getTime())) start = d;
  }
  if (endDate) {
    const raw = String(endDate).trim();
    const d = /^\d{4}-\d{2}-\d{2}$/.test(raw)
      ? new Date(`${raw}T23:59:59.999Z`)
      : new Date(raw);
    if (!Number.isNaN(d.getTime())) end = d;
  }
  return { start, end };
}

/**
 * GET /api/admin/overview
 * Real database-backed platform statistics and revenue summaries for Super Admin.
 */
const getOverview = async (req, res) => {
  try {
    const now = new Date();
    const [users, subscriptions, payments, webhooks] = await Promise.all([
      User.findAll({ attributes: ['id', 'role'], raw: true }),
      Subscription.findAll({
        include: [{ model: Plan, as: 'plan', attributes: ['id', 'code', 'name', 'billingInterval', 'price'] }],
      }),
      Payment.findAll({
        include: [
          { model: User, as: 'user', attributes: ['id', 'name', 'email'] },
          {
            model: Subscription,
            as: 'subscription',
            include: [{ model: Plan, as: 'plan', attributes: ['id', 'code', 'name', 'billingInterval'] }],
          },
        ],
        order: [['createdAt', 'DESC']],
      }),
      WebhookEvent.findAll({ attributes: ['id', 'status'], raw: true }),
    ]);

    // 1. User metrics (strictly read-only effective plan resolution)
    const subsByUser = new Map();
    for (const sub of subscriptions) {
      const list = subsByUser.get(sub.userId) || [];
      list.push(sub);
      subsByUser.set(sub.userId, list);
    }

    let totalFreeUsers = 0;
    let totalProSubscribers = 0;
    let superAdminCount = 0;
    for (const u of users) {
      if (u.role === 'superadmin') superAdminCount++;
      const snap = resolveUserPlanSnapshot(subsByUser.get(u.id) || [], now);
      if (snap.isPro) totalProSubscribers++;
      else totalFreeUsers++;
    }

    // 2. Paid/Pro Subscription metrics
    let activeSubscriptions = 0;
    let expiredSubscriptions = 0;
    let cancelledSubscriptions = 0;
    let pastDueSubscriptions = 0;
    let pendingSubscriptions = 0;
    let manualProSubscriptions = 0;
    let autopayProSubscriptions = 0;
    let totalProSubscriptionRecords = 0;

    for (const sub of subscriptions) {
      if (!sub.plan || sub.plan.code === 'free') continue;
      totalProSubscriptionRecords++;

      const resolved = resolveEffectiveSubscriptionStatus(sub, now);
      const bm = resolveSubscriptionBillingMethod(sub);

      if (bm === 'manual') manualProSubscriptions++;
      else if (bm === 'autopay') autopayProSubscriptions++;

      if (resolved.effectiveStatus === 'active') activeSubscriptions++;
      else if (resolved.effectiveStatus === 'expired') expiredSubscriptions++;
      else if (resolved.effectiveStatus === 'cancelled') cancelledSubscriptions++;
      else if (resolved.effectiveStatus === 'past_due') {
        pastDueSubscriptions++;
        if (resolved.isExpiredEffective) expiredSubscriptions++;
      } else if (resolved.effectiveStatus === 'pending') {
        pendingSubscriptions++;
      }
    }

    // 3. Payment & Revenue metrics (strictly captured === collected revenue)
    let totalSuccessfulPayments = 0;
    let totalFailedPayments = 0;
    let totalPendingPayments = 0;
    let totalRefundedPayments = 0;
    let manualRenewalPurchases = 0;
    let autopayCapturedPayments = 0;

    let grossCollectedPaise = 0;
    let refundedAmountPaise = 0;
    let monthlyRevenuePaise = 0;
    let yearlyRevenuePaise = 0;
    let manualRevenuePaise = 0;
    let autopayRevenuePaise = 0;

    for (const p of payments) {
      const amount = Number(p.amount || 0);
      const bm = resolvePaymentBillingMethod(p);
      const planMeta = resolvePaymentPlanMeta(p);

      if (p.status === 'captured') {
        totalSuccessfulPayments++;
        grossCollectedPaise += amount;

        if (bm === 'manual') {
          manualRenewalPurchases++;
          manualRevenuePaise += amount;
        } else if (bm === 'autopay') {
          autopayCapturedPayments++;
          autopayRevenuePaise += amount;
        }

        if (planMeta.billingInterval === 'year' || planMeta.code === 'pro_yearly') {
          yearlyRevenuePaise += amount;
        } else {
          monthlyRevenuePaise += amount;
        }
      } else if (p.status === 'failed') {
        totalFailedPayments++;
      } else if (p.status === 'created' || p.status === 'authorized') {
        totalPendingPayments++;
      } else if (p.status === 'refunded') {
        totalRefundedPayments++;
        refundedAmountPaise += amount;
      }
    }

    const netRevenuePaise = grossCollectedPaise - refundedAmountPaise;

    // Recent transactions (latest 10, sanitized — no razorpaySignature)
    const recentTransactions = payments.slice(0, 10).map((p) => {
      const planMeta = resolvePaymentPlanMeta(p);
      return {
        id: p.id,
        user: p.user ? { id: p.user.id, name: p.user.name, email: p.user.email } : null,
        planName: planMeta.name,
        planCode: planMeta.code,
        billingInterval: planMeta.billingInterval,
        billingMethod: resolvePaymentBillingMethod(p),
        amount: p.amount,
        formattedAmount: formatPaise(p.amount),
        currency: p.currency,
        status: p.status,
        razorpayPaymentId: p.razorpayPaymentId || null,
        receiptNumber: generateReceiptNumber(p),
        createdAt: p.createdAt,
      };
    });

    // 4. Webhook counts
    let processedWebhooks = 0;
    let failedWebhooks = 0;
    let ignoredWebhooks = 0;
    for (const w of webhooks) {
      if (w.status === 'processed') processedWebhooks++;
      else if (w.status === 'failed') failedWebhooks++;
      else if (w.status === 'ignored') ignoredWebhooks++;
    }

    return res.status(200).json({
      data: {
        users: {
          totalUsers: users.length,
          totalFreeUsers,
          totalProSubscribers,
          superAdminCount,
        },
        subscriptions: {
          totalProSubscriptionRecords,
          activeSubscriptions,
          expiredSubscriptions,
          cancelledSubscriptions,
          pastDueSubscriptions,
          pendingSubscriptions,
          manualSubscriptions: manualProSubscriptions,
          autopaySubscriptions: autopayProSubscriptions,
        },
        payments: {
          totalSuccessfulPayments,
          totalFailedPayments,
          totalPendingPayments,
          totalRefundedPayments,
          manualRenewalPurchases,
          autopayCapturedPayments,
        },
        revenue: {
          grossCollectedPaise,
          formattedGrossCollected: formatPaise(grossCollectedPaise),
          refundedAmountPaise,
          formattedRefundedAmount: formatPaise(refundedAmountPaise),
          netRevenuePaise,
          formattedNetRevenue: formatPaise(netRevenuePaise),
          monthlyRevenuePaise,
          formattedMonthlyRevenue: formatPaise(monthlyRevenuePaise),
          yearlyRevenuePaise,
          formattedYearlyRevenue: formatPaise(yearlyRevenuePaise),
          manualRevenuePaise,
          formattedManualRevenue: formatPaise(manualRevenuePaise),
          autopayRevenuePaise,
          formattedAutopayRevenue: formatPaise(autopayRevenuePaise),
        },
        webhooks: {
          total: webhooks.length,
          processed: processedWebhooks,
          failed: failedWebhooks,
          ignored: ignoredWebhooks,
        },
        recentTransactions,
      },
      message: 'Super Admin overview metrics retrieved successfully',
    });
  } catch (error) {
    console.error('[Admin] Error computing overview:', error.message);
    return res.status(500).json({
      data: null,
      message: 'Failed to retrieve administrator overview metrics.',
    });
  }
};

/**
 * GET /api/admin/users
 * Paginated, searchable user directory without passwords or sensitive form submission answers.
 */
const getUsers = async (req, res) => {
  try {
    const now = new Date();
    const { page, limit } = parsePagination(req.query, 15);
    const search = String(req.query.search || '').trim().toLowerCase();
    const planFilter = String(req.query.plan || 'all').trim().toLowerCase();
    const roleFilter = String(req.query.role || 'all').trim().toLowerCase();

    const users = await User.findAll({
      attributes: ['id', 'name', 'email', 'role', 'authProvider', 'createdAt'],
      include: [
        { model: UserUsage, as: 'usage', attributes: ['lifetimeFormsCreated', 'activeFormsCount', 'lastFormCreatedAt'] },
        {
          model: Subscription,
          as: 'subscriptions',
          include: [{ model: Plan, as: 'plan', attributes: ['id', 'code', 'name', 'billingInterval'] }],
        },
      ],
      order: [['createdAt', 'DESC']],
    });

    const mapped = users.map((u) => {
      const snap = resolveUserPlanSnapshot(u.subscriptions || [], now);
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role || 'user',
        authProvider: u.authProvider || 'local',
        accountStatus: 'Active',
        createdAt: u.createdAt,
        currentPlanCode: snap.planCode,
        currentPlanName: snap.planName,
        isPro: snap.isPro,
        subscriptionStatus: snap.subscriptionStatus,
        billingMethod: snap.billingMethod,
        lifetimeFormsCreated: u.usage?.lifetimeFormsCreated ?? 0,
        activeFormsCount: u.usage?.activeFormsCount ?? 0,
      };
    });

    const filtered = mapped.filter((item) => {
      if (search) {
        const hay = `${item.name || ''} ${item.email || ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      if (planFilter === 'pro' && !item.isPro) return false;
      if (planFilter === 'free' && item.isPro) return false;
      if ((roleFilter === 'user' || roleFilter === 'superadmin') && item.role !== roleFilter) return false;
      return true;
    });

    const paged = paginateArray(filtered, page, limit);

    return res.status(200).json({
      data: {
        users: paged.items,
        pagination: paged.pagination,
      },
      message: 'Admin user list retrieved successfully',
    });
  } catch (error) {
    console.error('[Admin] Error listing users:', error.message);
    return res.status(500).json({
      data: null,
      message: 'Failed to retrieve users.',
    });
  }
};

/**
 * GET /api/admin/users/:userId
 * Read-only sanitized detail view for a single user (no passwords, no decrypted PAN/Aadhaar, no responses).
 */
const getUserDetails = async (req, res) => {
  try {
    const userId = parseInt(req.params.userId, 10);
    if (!userId || Number.isNaN(userId)) {
      return res.status(400).json({ data: null, message: 'Invalid user ID.' });
    }

    const user = await User.findByPk(userId, {
      attributes: ['id', 'name', 'email', 'role', 'authProvider', 'createdAt', 'updatedAt'],
      include: [
        { model: UserUsage, as: 'usage', attributes: ['lifetimeFormsCreated', 'activeFormsCount', 'lastFormCreatedAt'] },
        {
          model: Subscription,
          as: 'subscriptions',
          include: [{ model: Plan, as: 'plan', attributes: ['id', 'code', 'name', 'billingInterval', 'price'] }],
        },
        {
          model: Payment,
          as: 'payments',
          attributes: ['id', 'amount', 'currency', 'status', 'billingMethod', 'razorpayPaymentId', 'razorpayOrderId', 'razorpaySubscriptionId', 'capturedAt', 'createdAt'],
          include: [
            {
              model: Subscription,
              as: 'subscription',
              include: [{ model: Plan, as: 'plan', attributes: ['code', 'name', 'billingInterval'] }],
            },
          ],
        },
      ],
    });

    if (!user) {
      return res.status(404).json({ data: null, message: 'User not found.' });
    }

    const formsCount = await Form.count({ where: { userId } });
    const now = new Date();
    const snap = resolveUserPlanSnapshot(user.subscriptions || [], now);

    const subscriptions = (user.subscriptions || [])
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((s) => {
        const eff = resolveEffectiveSubscriptionStatus(s, now);
        return {
          id: s.id,
          planName: s.plan?.name || 'Unknown Plan',
          planCode: s.plan?.code || 'unknown',
          billingInterval: s.billingInterval,
          status: s.status,
          effectiveStatus: eff.effectiveStatus,
          billingMethod: resolveSubscriptionBillingMethod(s),
          currentPeriodStart: s.currentPeriodStart,
          currentPeriodEnd: s.currentPeriodEnd,
          cancelAtPeriodEnd: s.cancelAtPeriodEnd,
          cancelledAt: s.cancelledAt,
          razorpaySubscriptionId: s.razorpaySubscriptionId || null,
          createdAt: s.createdAt,
        };
      });

    const payments = (user.payments || [])
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((p) => {
        const planMeta = resolvePaymentPlanMeta(p);
        return {
          id: p.id,
          planName: planMeta.name,
          billingInterval: planMeta.billingInterval,
          amount: p.amount,
          formattedAmount: formatPaise(p.amount),
          currency: p.currency,
          status: p.status,
          billingMethod: resolvePaymentBillingMethod(p),
          razorpayPaymentId: p.razorpayPaymentId || null,
          razorpayOrderId: p.razorpayOrderId || null,
          razorpaySubscriptionId: p.razorpaySubscriptionId || null,
          receiptNumber: generateReceiptNumber(p),
          capturedAt: p.capturedAt,
          createdAt: p.createdAt,
        };
      });

    return res.status(200).json({
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role || 'user',
          authProvider: user.authProvider || 'local',
          accountStatus: 'Active',
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
        usage: {
          lifetimeFormsCreated: user.usage?.lifetimeFormsCreated ?? formsCount,
          activeFormsCount: user.usage?.activeFormsCount ?? formsCount,
          lastFormCreatedAt: user.usage?.lastFormCreatedAt || null,
          currentFormsInDb: formsCount,
        },
        effectivePlan: {
          isPro: snap.isPro,
          planCode: snap.planCode,
          planName: snap.planName,
          subscriptionStatus: snap.subscriptionStatus,
          billingMethod: snap.billingMethod,
        },
        subscriptions,
        payments,
      },
      message: 'User details retrieved successfully',
    });
  } catch (error) {
    console.error('[Admin] Error retrieving user details:', error.message);
    return res.status(500).json({
      data: null,
      message: 'Failed to retrieve user details.',
    });
  }
};

/**
 * GET /api/admin/subscriptions
 * Read-only paginated subscription explorer supporting status, billing method, and plan filters.
 */
const getSubscriptions = async (req, res) => {
  try {
    const now = new Date();
    const { page, limit } = parsePagination(req.query, 15);
    const search = String(req.query.search || '').trim().toLowerCase();
    const statusFilter = String(req.query.status || 'all').trim().toLowerCase();
    const methodFilter = String(req.query.billingMethod || 'all').trim().toLowerCase();
    const planFilter = String(req.query.planCode || 'all').trim().toLowerCase();

    const rows = await Subscription.findAll({
      include: [
        { model: User, as: 'user', attributes: ['id', 'name', 'email'] },
        { model: Plan, as: 'plan', attributes: ['id', 'code', 'name', 'billingInterval', 'price'] },
      ],
      order: [['createdAt', 'DESC']],
    });

    const mapped = rows.map((sub) => {
      const eff = resolveEffectiveSubscriptionStatus(sub, now);
      const bm = resolveSubscriptionBillingMethod(sub);
      return {
        id: sub.id,
        user: sub.user ? { id: sub.user.id, name: sub.user.name, email: sub.user.email } : null,
        planName: sub.plan?.name || 'Unknown Plan',
        planCode: sub.plan?.code || 'unknown',
        billingInterval: sub.billingInterval || sub.plan?.billingInterval || 'month',
        persistedStatus: sub.status,
        effectiveStatus: eff.effectiveStatus,
        isProActive: eff.isPro,
        inGracePeriod: eff.inGracePeriod,
        billingMethod: bm,
        currentPeriodStart: sub.currentPeriodStart,
        currentPeriodEnd: sub.currentPeriodEnd,
        cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
        cancelledAt: sub.cancelledAt,
        gracePeriodEndsAt: sub.gracePeriodEndsAt,
        razorpaySubscriptionId: sub.razorpaySubscriptionId || null,
        createdAt: sub.createdAt,
      };
    });

    const filtered = mapped.filter((item) => {
      if (planFilter === 'pro_only' && item.planCode === 'free') return false;
      if (planFilter !== 'all' && planFilter !== 'pro_only' && item.planCode !== planFilter) return false;
      if (methodFilter !== 'all' && item.billingMethod !== methodFilter) return false;
      if (statusFilter !== 'all') {
        if (item.effectiveStatus !== statusFilter && item.persistedStatus !== statusFilter) return false;
      }
      if (search) {
        const hay = `${item.user?.name || ''} ${item.user?.email || ''} ${item.razorpaySubscriptionId || ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const paged = paginateArray(filtered, page, limit);

    return res.status(200).json({
      data: {
        subscriptions: paged.items,
        pagination: paged.pagination,
      },
      message: 'Admin subscriptions retrieved successfully',
    });
  } catch (error) {
    console.error('[Admin] Error listing subscriptions:', error.message);
    return res.status(500).json({
      data: null,
      message: 'Failed to retrieve subscriptions.',
    });
  }
};

/**
 * GET /api/admin/payments
 * Read-only paginated Payment explorer & filtered revenue summary.
 * Only status === 'captured' payments contribute to collected revenue.
 */
const getPayments = async (req, res) => {
  try {
    const { page, limit } = parsePagination(req.query, 15);
    const search = String(req.query.search || '').trim().toLowerCase();
    const statusFilter = String(req.query.status || 'all').trim().toLowerCase();
    const methodFilter = String(req.query.billingMethod || 'all').trim().toLowerCase();
    const intervalFilter = String(req.query.interval || 'all').trim().toLowerCase();
    const { start, end } = buildDateRange(req.query.startDate, req.query.endDate);

    const rows = await Payment.findAll({
      include: [
        { model: User, as: 'user', attributes: ['id', 'name', 'email'] },
        {
          model: Subscription,
          as: 'subscription',
          include: [{ model: Plan, as: 'plan', attributes: ['id', 'code', 'name', 'billingInterval'] }],
        },
      ],
      order: [['createdAt', 'DESC']],
    });

    const mapped = rows.map((p) => {
      const planMeta = resolvePaymentPlanMeta(p);
      const bm = resolvePaymentBillingMethod(p);
      return {
        id: p.id,
        user: p.user ? { id: p.user.id, name: p.user.name, email: p.user.email } : null,
        planName: planMeta.name,
        planCode: planMeta.code,
        billingInterval: planMeta.billingInterval,
        amount: Number(p.amount || 0),
        formattedAmount: formatPaise(p.amount),
        currency: p.currency,
        status: p.status,
        billingMethod: bm,
        method: p.method || 'Online',
        razorpayPaymentId: p.razorpayPaymentId || null,
        razorpayOrderId: p.razorpayOrderId || null,
        razorpaySubscriptionId: p.razorpaySubscriptionId || null,
        failureReason: p.failureReason || null,
        capturedAt: p.capturedAt,
        createdAt: p.createdAt,
        receiptNumber: generateReceiptNumber(p),
      };
    });

    const filtered = mapped.filter((item) => {
      if (statusFilter === 'pending') {
        if (item.status !== 'created' && item.status !== 'authorized') return false;
      } else if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false;
      }

      if (methodFilter !== 'all' && item.billingMethod !== methodFilter) return false;
      if ((intervalFilter === 'month' || intervalFilter === 'year') && item.billingInterval !== intervalFilter) {
        return false;
      }

      if (start || end) {
        const createdMs = new Date(item.createdAt).getTime();
        if (start && createdMs < start.getTime()) return false;
        if (end && createdMs > end.getTime()) return false;
      }

      if (search) {
        const hay = [
          item.user?.name,
          item.user?.email,
          item.razorpayPaymentId,
          item.razorpayOrderId,
          item.razorpaySubscriptionId,
          item.receiptNumber,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(search)) return false;
      }

      return true;
    });

    // Calculate verified revenue strictly on status === 'captured'
    let filteredCapturedCount = 0;
    let filteredCapturedRevenuePaise = 0;
    let filteredRefundedAmountPaise = 0;
    for (const item of filtered) {
      if (item.status === 'captured') {
        filteredCapturedCount++;
        filteredCapturedRevenuePaise += item.amount;
      } else if (item.status === 'refunded') {
        filteredRefundedAmountPaise += item.amount;
      }
    }

    const paged = paginateArray(filtered, page, limit);

    return res.status(200).json({
      data: {
        payments: paged.items,
        pagination: paged.pagination,
        summary: {
          matchingRecords: filtered.length,
          capturedCount: filteredCapturedCount,
          capturedRevenuePaise: filteredCapturedRevenuePaise,
          formattedCapturedRevenue: formatPaise(filteredCapturedRevenuePaise),
          refundedAmountPaise: filteredRefundedAmountPaise,
          formattedRefundedAmount: formatPaise(filteredRefundedAmountPaise),
        },
      },
      message: 'Admin payments retrieved successfully',
    });
  } catch (error) {
    console.error('[Admin] Error listing payments:', error.message);
    return res.status(500).json({
      data: null,
      message: 'Failed to retrieve payments.',
    });
  }
};

/**
 * GET /api/admin/webhooks
 * Paginated, sanitized view of WebhookEvent records without secrets or raw customer payloads.
 */
const getWebhookEvents = async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query, 15);
    const statusFilter = String(req.query.status || 'all').trim().toLowerCase();
    const eventTypeFilter = String(req.query.eventType || 'all').trim().toLowerCase();
    const search = String(req.query.search || '').trim().toLowerCase();

    const where = {};
    if (['processed', 'ignored', 'failed'].includes(statusFilter)) {
      where.status = statusFilter;
    }
    if (eventTypeFilter !== 'all' && eventTypeFilter) {
      where.eventType = eventTypeFilter;
    }
    if (search) {
      where[Op.or] = [
        { eventId: { [Op.like]: `%${search}%` } },
        { eventType: { [Op.like]: `%${search}%` } },
      ];
    }

    const { count, rows } = await WebhookEvent.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      limit,
      offset,
    });

    const distinctTypes = await WebhookEvent.findAll({
      attributes: ['eventType'],
      group: ['eventType'],
      raw: true,
    });

    const events = rows.map((ev) => ({
      id: ev.id,
      eventId: ev.eventId,
      eventType: ev.eventType,
      status: ev.status,
      receivedAt: ev.createdAt,
      updatedAt: ev.updatedAt,
      processingResult: sanitizeWebhookSummary(ev),
    }));

    return res.status(200).json({
      data: {
        events,
        availableEventTypes: distinctTypes.map((r) => r.eventType).filter(Boolean).sort(),
        pagination: {
          total: count,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(count / limit)),
        },
      },
      message: 'Admin webhook events retrieved successfully',
    });
  } catch (error) {
    console.error('[Admin] Error listing webhook events:', error.message);
    return res.status(500).json({
      data: null,
      message: 'Failed to retrieve webhook events.',
    });
  }
};

module.exports = {
  getOverview,
  getUsers,
  getUserDetails,
  getSubscriptions,
  getPayments,
  getWebhookEvents,
};
