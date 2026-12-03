const { Op } = require('sequelize');
const {
  User,
  UserUsage,
  Form,
  FormField,
  FormResponse,
  Plan,
  Subscription,
  Payment,
  WebhookEvent,
  sequelize,
} = require('../models');
const { generateReceiptNumber } = require('../utils/invoiceGenerator');
const {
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
} = require('../utils/adminStatsService');

function hasWhereConditions(whereObj) {
  return Boolean(
    whereObj &&
      (Object.keys(whereObj).length > 0 || Reflect.ownKeys(whereObj).length > 0)
  );
}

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
  let valid = true;

  if (startDate !== undefined && String(startDate).trim() !== '') {
    const d = new Date(startDate);
    if (Number.isNaN(d.getTime())) valid = false;
    else start = d;
  }
  if (endDate !== undefined && String(endDate).trim() !== '') {
    const raw = String(endDate).trim();
    const d = /^\d{4}-\d{2}-\d{2}$/.test(raw)
      ? new Date(`${raw}T23:59:59.999Z`)
      : new Date(raw);
    if (Number.isNaN(d.getTime())) valid = false;
    else end = d;
  }
  if (start && end && start.getTime() > end.getTime()) {
    valid = false;
  }
  return { start, end, valid };
}

function parseOptionalPositiveInt(rawVal) {
  if (rawVal === undefined || rawVal === null || String(rawVal).trim() === '' || String(rawVal).trim().toLowerCase() === 'all') {
    return { provided: false, value: null, valid: true };
  }
  const str = String(rawVal).trim();
  if (!/^\d+$/.test(str)) {
    return { provided: true, value: null, valid: false };
  }
  const num = parseInt(str, 10);
  if (!Number.isInteger(num) || num <= 0) {
    return { provided: true, value: null, valid: false };
  }
  return { provided: true, value: num, valid: true };
}

async function getResponseCountsByFormIds(formIds = []) {
  const countsMap = new Map();
  if (!Array.isArray(formIds) || formIds.length === 0) return countsMap;
  const rows = await FormResponse.findAll({
    where: { formId: { [Op.in]: formIds } },
    attributes: [
      'formId',
      [sequelize.fn('COUNT', sequelize.col('id')), 'responseCount'],
    ],
    group: ['formId'],
    raw: true,
  });
  for (const r of rows) {
    countsMap.set(Number(r.formId), Number(r.responseCount || 0));
  }
  return countsMap;
}

/**
 * GET /api/admin/overview
 * Real database-backed platform statistics, forms/responses counts, recent activity, and revenue summaries.
 */
const getOverview = async (req, res) => {
  try {
    const scope = parseAnalyticsScope(req.query.scope);
    if (!scope) {
      return res.status(400).json({
        data: null,
        error: 'INVALID_ANALYTICS_SCOPE',
        message: 'Invalid scope parameter. Allowed values: live, test, all.',
      });
    }

    const scopeWhere = buildScopeWhereClause(scope);
    const hasScope = hasWhereConditions(scopeWhere);
    const userScopeInclude = {
      model: User,
      as: 'user',
      attributes: ['id', 'name', 'email', 'role', 'gatewayMode', 'isTestRecord'],
      ...(hasScope ? { where: scopeWhere, required: true } : { required: true }),
    };
    const now = new Date();

    const [
      users,
      subscriptions,
      payments,
      webhooks,
      userCounts,
      subCounts,
      payCounts,
      whCounts,
      totalFormsCreated,
      publishedForms,
      recentFormRows,
      recentUserRows,
      totalResponsesCount,
      activeCreatorRows,
    ] = await Promise.all([
      User.findAll({
        where: scopeWhere,
        attributes: ['id', 'role', 'gatewayMode', 'isTestRecord'],
        raw: true,
      }),
      Subscription.findAll({
        where: scopeWhere,
        include: [{ model: Plan, as: 'plan', attributes: ['id', 'code', 'name', 'billingInterval', 'price'] }],
      }),
      Payment.findAll({
        where: scopeWhere,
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
      WebhookEvent.findAll({ where: scopeWhere, attributes: ['id', 'status'], raw: true }),
      getModelClassificationCounts(User, sequelize.fn),
      getModelClassificationCounts(Subscription, sequelize.fn),
      getModelClassificationCounts(Payment, sequelize.fn),
      getModelClassificationCounts(WebhookEvent, sequelize.fn),
      Form.count({ include: [userScopeInclude] }),
      Form.count({ where: { status: 'published' }, include: [userScopeInclude] }),
      Form.findAll({
        attributes: ['id', 'title', 'status', 'userId', 'publishedAt', 'createdAt', 'updatedAt'],
        include: [userScopeInclude],
        order: [['createdAt', 'DESC'], ['id', 'DESC']],
        limit: 5,
      }),
      User.findAll({
        where: scopeWhere,
        attributes: ['id', 'name', 'email', 'role', 'authProvider', 'gatewayMode', 'isTestRecord', 'createdAt'],
        order: [['createdAt', 'DESC'], ['id', 'DESC']],
        limit: 5,
      }),
      FormResponse.count({
        include: [
          {
            model: Form,
            as: 'form',
            attributes: [],
            required: true,
            include: [{ model: User, as: 'user', attributes: [], ...(hasScope ? { where: scopeWhere, required: true } : { required: true }) }],
          },
        ],
      }),
      Form.findAll({
        attributes: [[sequelize.fn('DISTINCT', sequelize.col('Form.userId')), 'userId']],
        include: [
          {
            model: User,
            as: 'user',
            attributes: [],
            ...(hasScope ? { where: scopeWhere, required: true } : { required: true }),
          },
        ],
        raw: true,
      }),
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

    const mapSanitizedPayment = (p) => {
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
        gatewayMode: p.gatewayMode || 'unknown',
        isTestRecord: p.isTestRecord === undefined ? null : p.isTestRecord,
        createdAt: p.createdAt,
      };
    };

    const recentTransactions = payments.slice(0, 10).map(mapSanitizedPayment);
    const recentSuccessfulPayments = payments
      .filter((p) => p.status === 'captured')
      .slice(0, 5)
      .map(mapSanitizedPayment);

    // 4. Forms & Recent Activity enrichment
    const recentFormIds = recentFormRows.map((f) => f.id);
    const recentFormRespCounts = await getResponseCountsByFormIds(recentFormIds);

    const recentForms = recentFormRows.map((f) => ({
      id: f.id,
      title: f.title,
      status: f.status,
      publishedAt: f.publishedAt,
      createdAt: f.createdAt,
      updatedAt: f.updatedAt,
      responseCount: recentFormRespCounts.get(f.id) || 0,
      creator: f.user
        ? {
            id: f.user.id,
            name: f.user.name,
            email: f.user.email,
            gatewayMode: f.user.gatewayMode || 'unknown',
          }
        : null,
    }));

    const recentUsers = recentUserRows.map((ru) => ({
      id: ru.id,
      name: ru.name,
      email: ru.email,
      role: ru.role || 'user',
      authProvider: ru.authProvider || 'local',
      gatewayMode: ru.gatewayMode || 'unknown',
      isTestRecord: ru.isTestRecord === undefined ? null : ru.isTestRecord,
      createdAt: ru.createdAt,
    }));

    // 5. Webhook counts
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
        forms: {
          totalFormsCreated,
          publishedForms,
          draftForms: Math.max(0, totalFormsCreated - publishedForms),
          totalResponses: totalResponsesCount,
          activeFormCreators: activeCreatorRows.length,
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
        recentUsers,
        recentForms,
        recentSuccessfulPayments,
        analyticsMeta: {
          ...buildAnalyticsMeta(scope, {
            users: userCounts,
            subscriptions: subCounts,
            payments: payCounts,
            webhookEvents: whCounts,
          }),
          formsScopeModel: 'inherited_from_creator',
        },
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
 * Paginated, searchable user directory enriched with creator form & response counts.
 */
const getUsers = async (req, res) => {
  try {
    const scope = parseAnalyticsScope(req.query.scope);
    if (!scope) {
      return res.status(400).json({
        data: null,
        error: 'INVALID_ANALYTICS_SCOPE',
        message: 'Invalid scope parameter. Allowed values: live, test, all.',
      });
    }

    const scopeWhere = buildScopeWhereClause(scope);
    const hasScope = hasWhereConditions(scopeWhere);
    const now = new Date();
    const { page, limit } = parsePagination(req.query, 15);
    const search = String(req.query.search || '').trim().toLowerCase();
    const planFilter = String(req.query.plan || 'all').trim().toLowerCase();
    const roleFilter = String(req.query.role || 'all').trim().toLowerCase();

    const andConditions = [];
    if (hasScope) andConditions.push(scopeWhere);
    if (roleFilter === 'user' || roleFilter === 'superadmin') {
      andConditions.push({ role: roleFilter });
    }
    if (search) {
      andConditions.push({
        [Op.or]: [
          { name: { [Op.like]: `%${search}%` } },
          { email: { [Op.like]: `%${search}%` } },
        ],
      });
    }
    const userWhere = andConditions.length > 0 ? { [Op.and]: andConditions } : {};

    const users = await User.findAll({
      where: userWhere,
      attributes: ['id', 'name', 'email', 'role', 'authProvider', 'gatewayMode', 'isTestRecord', 'createdAt'],
      include: [
        { model: UserUsage, as: 'usage', attributes: ['lifetimeFormsCreated', 'activeFormsCount', 'lastFormCreatedAt'] },
        {
          model: Subscription,
          as: 'subscriptions',
          where: hasScope ? scopeWhere : undefined,
          required: false,
          include: [{ model: Plan, as: 'plan', attributes: ['id', 'code', 'name', 'billingInterval'] }],
        },
      ],
      order: [['createdAt', 'DESC'], ['id', 'DESC']],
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
        gatewayMode: u.gatewayMode || 'unknown',
        isTestRecord: u.isTestRecord === undefined ? null : u.isTestRecord,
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
      if (planFilter === 'pro' && !item.isPro) return false;
      if (planFilter === 'free' && item.isPro) return false;
      return true;
    });

    const paged = paginateArray(filtered, page, limit);

    // Enrich only current page users with SQL aggregate form/response counts
    const pageUserIds = paged.items.map((u) => u.id);
    const formStatsByUser = new Map();
    const responseStatsByUser = new Map();

    if (pageUserIds.length > 0) {
      const [formAggs, respAggs] = await Promise.all([
        Form.findAll({
          where: { userId: { [Op.in]: pageUserIds } },
          attributes: [
            'userId',
            'status',
            [sequelize.fn('COUNT', sequelize.col('id')), 'cnt'],
          ],
          group: ['userId', 'status'],
          raw: true,
        }),
        FormResponse.findAll({
          attributes: [
            [sequelize.col('form.userId'), 'userId'],
            [sequelize.fn('COUNT', sequelize.col('FormResponse.id')), 'cnt'],
          ],
          include: [
            {
              model: Form,
              as: 'form',
              attributes: [],
              where: { userId: { [Op.in]: pageUserIds } },
              required: true,
            },
          ],
          group: ['form.userId'],
          raw: true,
        }),
      ]);

      for (const r of formAggs) {
        const uid = Number(r.userId);
        const cur = formStatsByUser.get(uid) || { total: 0, published: 0, draft: 0 };
        const cnt = Number(r.cnt || 0);
        cur.total += cnt;
        if (r.status === 'published') cur.published += cnt;
        else cur.draft += cnt;
        formStatsByUser.set(uid, cur);
      }

      for (const r of respAggs) {
        responseStatsByUser.set(Number(r.userId), Number(r.cnt || 0));
      }
    }

    const enrichedUsers = paged.items.map((u) => {
      const fs = formStatsByUser.get(u.id) || { total: 0, published: 0, draft: 0 };
      return {
        ...u,
        formsCount: fs.total,
        publishedFormsCount: fs.published,
        draftFormsCount: fs.draft,
        totalResponsesReceived: responseStatsByUser.get(u.id) || 0,
      };
    });

    return res.status(200).json({
      data: {
        users: enrichedUsers,
        pagination: paged.pagination,
        analyticsMeta: buildAnalyticsMeta(scope),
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
 * Read-only sanitized creator detail view strictly respecting the active analytics scope.
 * Enforces scope on subscriptions, payments, forms, and response summaries.
 */
const getUserDetails = async (req, res) => {
  try {
    const scope = parseAnalyticsScope(req.query.scope);
    if (!scope) {
      return res.status(400).json({
        data: null,
        error: 'INVALID_ANALYTICS_SCOPE',
        message: 'Invalid scope parameter. Allowed values: live, test, all.',
      });
    }

    const userIdCheck = parseOptionalPositiveInt(req.params.userId);
    if (!userIdCheck.provided || !userIdCheck.valid) {
      return res.status(400).json({ data: null, message: 'Invalid user ID.' });
    }
    const userId = userIdCheck.value;
    const scopeWhere = buildScopeWhereClause(scope);
    const hasScope = hasWhereConditions(scopeWhere);

    const user = await User.findByPk(userId, {
      attributes: ['id', 'name', 'email', 'role', 'authProvider', 'gatewayMode', 'isTestRecord', 'createdAt', 'updatedAt'],
      include: [
        { model: UserUsage, as: 'usage', attributes: ['lifetimeFormsCreated', 'activeFormsCount', 'lastFormCreatedAt'] },
        {
          model: Subscription,
          as: 'subscriptions',
          where: hasScope ? scopeWhere : undefined,
          required: false,
          include: [{ model: Plan, as: 'plan', attributes: ['id', 'code', 'name', 'billingInterval', 'price'] }],
        },
        {
          model: Payment,
          as: 'payments',
          where: hasScope ? scopeWhere : undefined,
          required: false,
          attributes: ['id', 'amount', 'currency', 'status', 'billingMethod', 'razorpayPaymentId', 'razorpayOrderId', 'razorpaySubscriptionId', 'gatewayMode', 'isTestRecord', 'capturedAt', 'createdAt'],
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

    const userMatchesScope = doesRecordMatchScope(user, scope);
    const now = new Date();

    // Scoped subscriptions & payments (double-filtered in JS as defense in depth)
    const scopedSubsRaw = (user.subscriptions || []).filter((s) => doesRecordMatchScope(s, scope));
    const scopedPaymentsRaw = (user.payments || []).filter((p) => doesRecordMatchScope(p, scope));

    const snap = userMatchesScope || scopedSubsRaw.length > 0
      ? resolveUserPlanSnapshot(scopedSubsRaw, now)
      : {
          isPro: false,
          planCode: 'out_of_scope',
          planName: 'Excluded from Scope',
          subscriptionStatus: 'excluded',
          billingMethod: 'none',
        };

    // Associated forms & responses (inherited from user environment scope)
    let scopedFormRows = [];
    let recentResponses = [];
    let totalResponsesReceived = 0;

    if (userMatchesScope) {
      scopedFormRows = await Form.findAll({
        where: { userId },
        attributes: ['id', 'title', 'description', 'status', 'slug', 'publishedAt', 'createdAt', 'updatedAt'],
        order: [['createdAt', 'DESC'], ['id', 'DESC']],
      });

      const formIds = scopedFormRows.map((f) => f.id);
      if (formIds.length > 0) {
        const [respCounts, recentRespRows] = await Promise.all([
          getResponseCountsByFormIds(formIds),
          FormResponse.findAll({
            where: { formId: { [Op.in]: formIds } },
            attributes: ['id', 'formId', 'createdAt', 'updatedAt'],
            include: [{ model: Form, as: 'form', attributes: ['id', 'title', 'status'] }],
            order: [['createdAt', 'DESC'], ['id', 'DESC']],
            limit: 15,
          }),
        ]);

        scopedFormRows = scopedFormRows.map((f) => {
          const rc = respCounts.get(f.id) || 0;
          totalResponsesReceived += rc;
          return {
            id: f.id,
            title: f.title,
            description: f.description,
            status: f.status,
            slug: f.slug,
            publishedAt: f.publishedAt,
            createdAt: f.createdAt,
            updatedAt: f.updatedAt,
            responseCount: rc,
          };
        });

        recentResponses = recentRespRows.map((r) => ({
          id: r.id,
          formId: r.formId,
          formTitle: r.form?.title || `Form #${r.formId}`,
          formStatus: r.form?.status || 'draft',
          submittedAt: r.createdAt,
          updatedAt: r.updatedAt,
        }));
      }
    }

    const publishedFormsCount = scopedFormRows.filter((f) => f.status === 'published').length;
    const draftFormsCount = scopedFormRows.length - publishedFormsCount;

    const subscriptions = scopedSubsRaw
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
          gatewayMode: s.gatewayMode || 'unknown',
          isTestRecord: s.isTestRecord === undefined ? null : s.isTestRecord,
          createdAt: s.createdAt,
        };
      });

    const payments = scopedPaymentsRaw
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
          gatewayMode: p.gatewayMode || 'unknown',
          isTestRecord: p.isTestRecord === undefined ? null : p.isTestRecord,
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
          gatewayMode: user.gatewayMode || 'unknown',
          isTestRecord: user.isTestRecord === undefined ? null : user.isTestRecord,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
        userMatchesScope,
        scopeNotice: userMatchesScope
          ? null
          : `This account is classified as "${user.gatewayMode || 'unknown'}" and is excluded from "${scope}" workspace analytics.`,
        usage: {
          lifetimeFormsCreated: userMatchesScope ? (user.usage?.lifetimeFormsCreated ?? scopedFormRows.length) : 0,
          activeFormsCount: userMatchesScope ? (user.usage?.activeFormsCount ?? scopedFormRows.length) : 0,
          lastFormCreatedAt: userMatchesScope ? (user.usage?.lastFormCreatedAt || null) : null,
          currentFormsInDb: scopedFormRows.length,
          publishedFormsCount,
          draftFormsCount,
          totalResponsesReceived,
        },
        effectivePlan: {
          isPro: snap.isPro,
          planCode: snap.planCode,
          planName: snap.planName,
          subscriptionStatus: snap.subscriptionStatus,
          billingMethod: snap.billingMethod,
        },
        forms: scopedFormRows,
        recentResponses,
        subscriptions,
        payments,
        analyticsMeta: {
          ...buildAnalyticsMeta(scope),
          formsScopeModel: 'inherited_from_creator',
        },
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
 * GET /api/admin/forms
 * Platform-wide Forms Explorer across all creators, strictly honoring scope, search, status, creator filter & pagination.
 */
const getAllForms = async (req, res) => {
  try {
    const scope = parseAnalyticsScope(req.query.scope);
    if (!scope) {
      return res.status(400).json({
        data: null,
        error: 'INVALID_ANALYTICS_SCOPE',
        message: 'Invalid scope parameter. Allowed values: live, test, all.',
      });
    }

    const creatorCheck = parseOptionalPositiveInt(req.query.creatorId);
    if (!creatorCheck.valid) {
      return res.status(400).json({
        data: null,
        error: 'INVALID_CREATOR_ID',
        message: 'Invalid creatorId query parameter.',
      });
    }

    const statusFilter = String(req.query.status || 'all').trim().toLowerCase();
    if (!['all', 'published', 'draft'].includes(statusFilter)) {
      return res.status(400).json({
        data: null,
        error: 'INVALID_STATUS_FILTER',
        message: 'Invalid status filter. Allowed values: all, published, draft.',
      });
    }

    const search = String(req.query.search || '').trim();
    const { page, limit, offset } = parsePagination(req.query, 15);
    const scopeWhere = buildScopeWhereClause(scope);
    const hasScope = hasWhereConditions(scopeWhere);

    const creatorInclude = {
      model: User,
      as: 'user',
      attributes: ['id', 'name', 'email', 'role', 'gatewayMode', 'isTestRecord'],
      where: hasScope ? scopeWhere : undefined,
      required: true,
    };

    const andConditions = [];
    if (statusFilter === 'published') {
      andConditions.push({ status: 'published' });
    } else if (statusFilter === 'draft') {
      andConditions.push({ status: { [Op.ne]: 'published' } });
    }
    if (creatorCheck.provided) {
      andConditions.push({ userId: creatorCheck.value });
    }
    if (search) {
      const orConds = [
        { title: { [Op.like]: `%${search}%` } },
        { '$user.name$': { [Op.like]: `%${search}%` } },
        { '$user.email$': { [Op.like]: `%${search}%` } },
      ];
      const normalizedId = search.replace(/^#/, '').trim();
      if (/^\d+$/.test(normalizedId)) {
        orConds.push({ id: parseInt(normalizedId, 10) });
      }
      andConditions.push({ [Op.or]: orConds });
    }

    const where = andConditions.length > 0 ? { [Op.and]: andConditions } : {};

    const [
      { count, rows },
      totalScopedForms,
      publishedScopedForms,
      totalScopedResponses,
      scopedCreators,
    ] = await Promise.all([
      Form.findAndCountAll({
        where,
        include: [creatorInclude],
        attributes: ['id', 'title', 'description', 'status', 'slug', 'userId', 'publishedAt', 'createdAt', 'updatedAt'],
        order: [['createdAt', 'DESC'], ['id', 'DESC']],
        limit,
        offset,
        subQuery: false,
        distinct: true,
      }),
      Form.count({
        include: [{ model: User, as: 'user', attributes: [], where: hasScope ? scopeWhere : undefined, required: true }],
      }),
      Form.count({
        where: { status: 'published' },
        include: [{ model: User, as: 'user', attributes: [], where: hasScope ? scopeWhere : undefined, required: true }],
      }),
      FormResponse.count({
        include: [
          {
            model: Form,
            as: 'form',
            attributes: [],
            required: true,
            include: [{ model: User, as: 'user', attributes: [], where: hasScope ? scopeWhere : undefined, required: true }],
          },
        ],
      }),
      User.findAll({
        where: scopeWhere,
        attributes: ['id', 'name', 'email'],
        include: [{ model: Form, as: 'forms', attributes: [], required: true }],
        group: ['User.id', 'User.name', 'User.email'],
        order: [['name', 'ASC']],
      }),
    ]);

    const formIds = rows.map((f) => f.id);
    const respCountsMap = await getResponseCountsByFormIds(formIds);

    const forms = rows.map((f) => ({
      id: f.id,
      title: f.title,
      description: f.description,
      status: f.status || 'draft',
      slug: f.slug || null,
      publishedAt: f.publishedAt,
      createdAt: f.createdAt,
      updatedAt: f.updatedAt,
      responseCount: respCountsMap.get(f.id) || 0,
      creator: f.user
        ? {
            id: f.user.id,
            name: f.user.name,
            email: f.user.email,
            role: f.user.role || 'user',
            gatewayMode: f.user.gatewayMode || 'unknown',
            isTestRecord: f.user.isTestRecord === undefined ? null : f.user.isTestRecord,
          }
        : null,
    }));

    return res.status(200).json({
      data: {
        forms,
        creators: scopedCreators.map((c) => ({ id: c.id, name: c.name, email: c.email })),
        summary: {
          totalForms: totalScopedForms,
          publishedForms: publishedScopedForms,
          draftForms: Math.max(0, totalScopedForms - publishedScopedForms),
          totalResponses: totalScopedResponses,
        },
        pagination: {
          total: count,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(count / limit)),
        },
        analyticsMeta: {
          ...buildAnalyticsMeta(scope),
          formsScopeModel: 'inherited_from_creator',
        },
      },
      message: 'Admin platform forms retrieved successfully',
    });
  } catch (error) {
    console.error('[Admin] Error listing platform forms:', error.message);
    return res.status(500).json({
      data: null,
      message: 'Failed to retrieve platform forms.',
    });
  }
};

/**
 * GET /api/admin/forms/:formId
 * Read-only sanitized form details including fields & creator metadata within active scope.
 */
const getFormDetails = async (req, res) => {
  try {
    const scope = parseAnalyticsScope(req.query.scope);
    if (!scope) {
      return res.status(400).json({
        data: null,
        error: 'INVALID_ANALYTICS_SCOPE',
        message: 'Invalid scope parameter. Allowed values: live, test, all.',
      });
    }

    const formIdCheck = parseOptionalPositiveInt(req.params.formId);
    if (!formIdCheck.provided || !formIdCheck.valid) {
      return res.status(400).json({ data: null, message: 'Invalid form ID.' });
    }

    const scopeWhere = buildScopeWhereClause(scope);
    const hasScope = hasWhereConditions(scopeWhere);

    const form = await Form.findOne({
      where: { id: formIdCheck.value },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email', 'role', 'gatewayMode', 'isTestRecord'],
          where: hasScope ? scopeWhere : undefined,
          required: true,
        },
        {
          model: FormField,
          as: 'fields',
          attributes: ['id', 'label', 'type', 'required', 'placeholder', 'sortOrder'],
        },
      ],
      order: [[{ model: FormField, as: 'fields' }, 'sortOrder', 'ASC']],
    });

    if (!form) {
      return res.status(404).json({ data: null, message: 'Form not found in the selected scope.' });
    }

    const responseCount = await FormResponse.count({ where: { formId: form.id } });

    return res.status(200).json({
      data: {
        form: {
          id: form.id,
          title: form.title,
          description: form.description,
          status: form.status || 'draft',
          slug: form.slug || null,
          publishedAt: form.publishedAt,
          createdAt: form.createdAt,
          updatedAt: form.updatedAt,
          responseCount,
          fieldsCount: (form.fields || []).length,
          fields: form.fields || [],
          creator: form.user
            ? {
                id: form.user.id,
                name: form.user.name,
                email: form.user.email,
                role: form.user.role || 'user',
                gatewayMode: form.user.gatewayMode || 'unknown',
                isTestRecord: form.user.isTestRecord === undefined ? null : form.user.isTestRecord,
              }
            : null,
        },
        analyticsMeta: {
          ...buildAnalyticsMeta(scope),
          formsScopeModel: 'inherited_from_creator',
        },
      },
      message: 'Admin form details retrieved successfully',
    });
  } catch (error) {
    console.error('[Admin] Error retrieving form details:', error.message);
    return res.status(500).json({
      data: null,
      message: 'Failed to retrieve form details.',
    });
  }
};

/**
 * GET /api/admin/responses
 * Platform-wide Responses Explorer across all creators, strictly honoring scope & masking security.
 * Search only inspects Form title, Creator name/email, and numeric Response ID (never encrypted answer payloads).
 */
const getAllResponses = async (req, res) => {
  try {
    const scope = parseAnalyticsScope(req.query.scope);
    if (!scope) {
      return res.status(400).json({
        data: null,
        error: 'INVALID_ANALYTICS_SCOPE',
        message: 'Invalid scope parameter. Allowed values: live, test, all.',
      });
    }

    const formCheck = parseOptionalPositiveInt(req.query.formId);
    if (!formCheck.valid) {
      return res.status(400).json({
        data: null,
        error: 'INVALID_FORM_ID',
        message: 'Invalid formId query parameter.',
      });
    }

    const creatorCheck = parseOptionalPositiveInt(req.query.creatorId);
    if (!creatorCheck.valid) {
      return res.status(400).json({
        data: null,
        error: 'INVALID_CREATOR_ID',
        message: 'Invalid creatorId query parameter.',
      });
    }

    const dateCheck = buildDateRange(req.query.startDate, req.query.endDate);
    if (!dateCheck.valid) {
      return res.status(400).json({
        data: null,
        error: 'INVALID_DATE_RANGE',
        message: 'Invalid startDate or endDate filter.',
      });
    }

    const search = String(req.query.search || '').trim();
    const { page, limit, offset } = parsePagination(req.query, 15);
    const scopeWhere = buildScopeWhereClause(scope);
    const hasScope = hasWhereConditions(scopeWhere);

    const formWhereConditions = [];
    if (formCheck.provided) formWhereConditions.push({ id: formCheck.value });
    if (creatorCheck.provided) formWhereConditions.push({ userId: creatorCheck.value });

    const responseAndConditions = [];
    if (dateCheck.start) {
      responseAndConditions.push({ createdAt: { [Op.gte]: dateCheck.start } });
    }
    if (dateCheck.end) {
      responseAndConditions.push({ createdAt: { [Op.lte]: dateCheck.end } });
    }
    if (search) {
      const orConds = [
        { '$form.title$': { [Op.like]: `%${search}%` } },
        { '$form.user.name$': { [Op.like]: `%${search}%` } },
        { '$form.user.email$': { [Op.like]: `%${search}%` } },
      ];
      const normalizedId = search.replace(/^#/, '').trim();
      if (/^\d+$/.test(normalizedId)) {
        orConds.push({ id: parseInt(normalizedId, 10) });
      }
      responseAndConditions.push({ [Op.or]: orConds });
    }

    const where = responseAndConditions.length > 0 ? { [Op.and]: responseAndConditions } : {};

    const [{ count, rows }, scopedFormsList, scopedCreatorsList] = await Promise.all([
      FormResponse.findAndCountAll({
        where,
        attributes: ['id', 'formId', 'createdAt', 'updatedAt'],
        include: [
          {
            model: Form,
            as: 'form',
            attributes: ['id', 'title', 'status', 'userId'],
            where: formWhereConditions.length > 0 ? { [Op.and]: formWhereConditions } : undefined,
            required: true,
            include: [
              {
                model: User,
                as: 'user',
                attributes: ['id', 'name', 'email', 'gatewayMode', 'isTestRecord'],
                where: hasScope ? scopeWhere : undefined,
                required: true,
              },
            ],
          },
        ],
        order: [['createdAt', 'DESC'], ['id', 'DESC']],
        limit,
        offset,
        subQuery: false,
        distinct: true,
      }),
      Form.findAll({
        attributes: ['id', 'title', 'userId'],
        include: [
          {
            model: User,
            as: 'user',
            attributes: [],
            where: hasScope ? scopeWhere : undefined,
            required: true,
          },
        ],
        order: [['title', 'ASC']],
      }),
      User.findAll({
        where: scopeWhere,
        attributes: ['id', 'name', 'email'],
        include: [{ model: Form, as: 'forms', attributes: [], required: true }],
        group: ['User.id', 'User.name', 'User.email'],
        order: [['name', 'ASC']],
      }),
    ]);

    const responses = rows.map((r) => ({
      id: r.id,
      formId: r.formId,
      formTitle: r.form?.title || `Form #${r.formId}`,
      formStatus: r.form?.status || 'draft',
      creator: r.form?.user
        ? {
            id: r.form.user.id,
            name: r.form.user.name,
            email: r.form.user.email,
            gatewayMode: r.form.user.gatewayMode || 'unknown',
            isTestRecord: r.form.user.isTestRecord === undefined ? null : r.form.user.isTestRecord,
          }
        : null,
      submittedAt: r.createdAt,
      updatedAt: r.updatedAt,
    }));

    return res.status(200).json({
      data: {
        responses,
        filterOptions: {
          forms: scopedFormsList.map((f) => ({ id: f.id, title: f.title, userId: f.userId })),
          creators: scopedCreatorsList.map((c) => ({ id: c.id, name: c.name, email: c.email })),
        },
        pagination: {
          total: count,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(count / limit)),
        },
        analyticsMeta: {
          ...buildAnalyticsMeta(scope),
          formsScopeModel: 'inherited_from_creator',
        },
      },
      message: 'Admin platform responses retrieved successfully',
    });
  } catch (error) {
    console.error('[Admin] Error listing platform responses:', error.message);
    return res.status(500).json({
      data: null,
      message: 'Failed to retrieve platform responses.',
    });
  }
};

/**
 * GET /api/admin/responses/:responseId
 * Read-only masked response detail view. Never decrypts PAN/Aadhaar or exposes ciphertexts.
 */
const getResponseDetails = async (req, res) => {
  try {
    const scope = parseAnalyticsScope(req.query.scope);
    if (!scope) {
      return res.status(400).json({
        data: null,
        error: 'INVALID_ANALYTICS_SCOPE',
        message: 'Invalid scope parameter. Allowed values: live, test, all.',
      });
    }

    const respIdCheck = parseOptionalPositiveInt(req.params.responseId);
    if (!respIdCheck.provided || !respIdCheck.valid) {
      return res.status(400).json({ data: null, message: 'Invalid response ID.' });
    }

    const scopeWhere = buildScopeWhereClause(scope);
    const hasScope = hasWhereConditions(scopeWhere);

    const responseRow = await FormResponse.findOne({
      where: { id: respIdCheck.value },
      include: [
        {
          model: Form,
          as: 'form',
          required: true,
          attributes: ['id', 'title', 'description', 'status', 'userId'],
          include: [
            {
              model: User,
              as: 'user',
              attributes: ['id', 'name', 'email', 'gatewayMode', 'isTestRecord'],
              where: hasScope ? scopeWhere : undefined,
              required: true,
            },
            {
              model: FormField,
              as: 'fields',
              attributes: ['id', 'label', 'type', 'placeholder', 'options', 'sortOrder'],
            },
          ],
        },
      ],
      order: [[{ model: Form, as: 'form' }, { model: FormField, as: 'fields' }, 'sortOrder', 'ASC']],
    });

    if (!responseRow) {
      return res.status(404).json({ data: null, message: 'Response not found in the selected scope.' });
    }

    const formFields = responseRow.form?.fields || [];
    const maskedAnswers = sanitizeAnswersForAdmin(responseRow.answers, formFields);

    return res.status(200).json({
      data: {
        response: {
          id: responseRow.id,
          formId: responseRow.formId,
          submittedAt: responseRow.createdAt,
          updatedAt: responseRow.updatedAt,
          answers: maskedAnswers,
        },
        form: {
          id: responseRow.form.id,
          title: responseRow.form.title,
          description: responseRow.form.description,
          status: responseRow.form.status || 'draft',
          fields: formFields,
        },
        creator: responseRow.form?.user
          ? {
              id: responseRow.form.user.id,
              name: responseRow.form.user.name,
              email: responseRow.form.user.email,
              gatewayMode: responseRow.form.user.gatewayMode || 'unknown',
              isTestRecord: responseRow.form.user.isTestRecord === undefined ? null : responseRow.form.user.isTestRecord,
            }
          : null,
        analyticsMeta: {
          ...buildAnalyticsMeta(scope),
          formsScopeModel: 'inherited_from_creator',
        },
      },
      message: 'Admin response details retrieved successfully',
    });
  } catch (error) {
    console.error('[Admin] Error retrieving response details:', error.message);
    return res.status(500).json({
      data: null,
      message: 'Failed to retrieve response details.',
    });
  }
};

/**
 * GET /api/admin/subscriptions
 * Read-only paginated subscription explorer supporting status, billing method, and plan filters.
 */
const getSubscriptions = async (req, res) => {
  try {
    const scope = parseAnalyticsScope(req.query.scope);
    if (!scope) {
      return res.status(400).json({
        data: null,
        error: 'INVALID_ANALYTICS_SCOPE',
        message: 'Invalid scope parameter. Allowed values: live, test, all.',
      });
    }

    const scopeWhere = buildScopeWhereClause(scope);
    const now = new Date();
    const { page, limit } = parsePagination(req.query, 15);
    const search = String(req.query.search || '').trim().toLowerCase();
    const statusFilter = String(req.query.status || 'all').trim().toLowerCase();
    const methodFilter = String(req.query.billingMethod || 'all').trim().toLowerCase();
    const planFilter = String(req.query.planCode || 'all').trim().toLowerCase();

    const rows = await Subscription.findAll({
      where: scopeWhere,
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
        gatewayMode: sub.gatewayMode || 'unknown',
        isTestRecord: sub.isTestRecord === undefined ? null : sub.isTestRecord,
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
        analyticsMeta: buildAnalyticsMeta(scope),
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
    const scope = parseAnalyticsScope(req.query.scope);
    if (!scope) {
      return res.status(400).json({
        data: null,
        error: 'INVALID_ANALYTICS_SCOPE',
        message: 'Invalid scope parameter. Allowed values: live, test, all.',
      });
    }

    const dateCheck = buildDateRange(req.query.startDate, req.query.endDate);
    if (!dateCheck.valid) {
      return res.status(400).json({
        data: null,
        error: 'INVALID_DATE_RANGE',
        message: 'Invalid startDate or endDate filter.',
      });
    }

    const scopeWhere = buildScopeWhereClause(scope);
    const { page, limit } = parsePagination(req.query, 15);
    const search = String(req.query.search || '').trim().toLowerCase();
    const statusFilter = String(req.query.status || 'all').trim().toLowerCase();
    const methodFilter = String(req.query.billingMethod || 'all').trim().toLowerCase();
    const intervalFilter = String(req.query.interval || 'all').trim().toLowerCase();
    const { start, end } = dateCheck;

    const rows = await Payment.findAll({
      where: scopeWhere,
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
        gatewayMode: p.gatewayMode || 'unknown',
        isTestRecord: p.isTestRecord === undefined ? null : p.isTestRecord,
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
    const filteredNetRevenuePaise = filteredCapturedRevenuePaise - filteredRefundedAmountPaise;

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
          netRevenuePaise: filteredNetRevenuePaise,
          formattedNetRevenue: formatPaise(filteredNetRevenuePaise),
        },
        analyticsMeta: buildAnalyticsMeta(scope),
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
    const scope = parseAnalyticsScope(req.query.scope);
    if (!scope) {
      return res.status(400).json({
        data: null,
        error: 'INVALID_ANALYTICS_SCOPE',
        message: 'Invalid scope parameter. Allowed values: live, test, all.',
      });
    }

    const scopeWhere = buildScopeWhereClause(scope);
    const { page, limit, offset } = parsePagination(req.query, 15);
    const statusFilter = String(req.query.status || 'all').trim().toLowerCase();
    const eventTypeFilter = String(req.query.eventType || 'all').trim().toLowerCase();
    const search = String(req.query.search || '').trim().toLowerCase();

    const andConditions = [];
    if (hasWhereConditions(scopeWhere)) {
      andConditions.push(scopeWhere);
    }
    if (['processed', 'ignored', 'failed'].includes(statusFilter)) {
      andConditions.push({ status: statusFilter });
    }
    if (eventTypeFilter !== 'all' && eventTypeFilter) {
      andConditions.push({ eventType: eventTypeFilter });
    }
    if (search) {
      andConditions.push({
        [Op.or]: [
          { eventId: { [Op.like]: `%${search}%` } },
          { eventType: { [Op.like]: `%${search}%` } },
        ],
      });
    }

    const where = andConditions.length > 0 ? { [Op.and]: andConditions } : {};

    const { count, rows } = await WebhookEvent.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      limit,
      offset,
    });

    const distinctTypes = await WebhookEvent.findAll({
      where: scopeWhere,
      attributes: ['eventType'],
      group: ['eventType'],
      raw: true,
    });

    const events = rows.map((ev) => ({
      id: ev.id,
      eventId: ev.eventId,
      eventType: ev.eventType,
      status: ev.status,
      gatewayMode: ev.gatewayMode || 'unknown',
      isTestRecord: ev.isTestRecord === undefined ? null : ev.isTestRecord,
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
        analyticsMeta: buildAnalyticsMeta(scope),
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
  getAllForms,
  getFormDetails,
  getAllResponses,
  getResponseDetails,
  getSubscriptions,
  getPayments,
  getWebhookEvents,
};
