const { Op } = require('sequelize');
const { Payment, Subscription, Plan, User } = require('../models');
const { generateInvoicePdfBuffer, generateReceiptNumber } = require('../utils/invoiceGenerator');

/**
 * GET /api/payments/history - Retrieve paginated payment history for authenticated user
 */
const getPaymentHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const offset = (page - 1) * limit;

    const { status, startDate, endDate } = req.query;

    // Strict tenant isolation: user can ONLY query their own payments
    const whereClause = { userId };

    // Status filter
    if (status && typeof status === 'string') {
      const sanitizedStatus = status.trim().toLowerCase();
      const allowedStatuses = ['captured', 'failed', 'refunded', 'authorized', 'created', 'pending'];
      if (allowedStatuses.includes(sanitizedStatus)) {
        whereClause.status = sanitizedStatus;
      }
    }

    // Billing period / Date range filter
    if (startDate || endDate) {
      whereClause.createdAt = {};
      if (startDate) {
        const start = new Date(startDate);
        if (!isNaN(start.getTime())) {
          whereClause.createdAt[Op.gte] = start;
        }
      }
      if (endDate) {
        const end = new Date(endDate);
        if (!isNaN(end.getTime())) {
          whereClause.createdAt[Op.lte] = end;
        }
      }
    }

    const { count, rows } = await Payment.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Subscription,
          as: 'subscription',
          include: [
            {
              model: Plan,
              as: 'plan',
              attributes: ['id', 'code', 'name', 'billingInterval', 'price', 'currency'],
            },
          ],
        },
      ],
      order: [['createdAt', 'DESC']],
      limit,
      offset,
    });

    const payments = rows.map((payment) => {
      const plan = payment.subscription?.plan || null;
      const planName = plan?.name || (payment.amount >= 299900 ? 'Pro Yearly' : 'Pro Monthly');
      const planCode = plan?.code || (payment.amount >= 299900 ? 'pro_yearly' : 'pro_monthly');
      const billingInterval = plan?.billingInterval || (payment.amount >= 299900 ? 'year' : 'month');

      return {
        id: payment.id,
        amount: payment.amount,
        formattedAmount: `₹${(payment.amount / 100).toFixed(2)}`,
        currency: payment.currency,
        status: payment.status,
        method: payment.method || 'Online',
        billingMethod:
          payment.billingMethod ||
          (payment.razorpayOrderId ? 'manual' : (payment.razorpaySubscriptionId ? 'autopay' : 'manual')),
        razorpayPaymentId: payment.razorpayPaymentId,
        razorpayOrderId: payment.razorpayOrderId || null,
        razorpaySubscriptionId: payment.razorpaySubscriptionId,
        failureReason: payment.failureReason || null,
        capturedAt: payment.capturedAt,
        createdAt: payment.createdAt,
        receiptNumber: generateReceiptNumber(payment),
        invoiceAvailable: payment.status === 'captured',
        plan: {
          name: planName,
          code: planCode,
          billingInterval,
        },
      };
    });

    return res.status(200).json({
      data: {
        payments,
        pagination: {
          total: count,
          page,
          limit,
          totalPages: Math.ceil(count / limit) || 1,
        },
      },
      message: 'Payment history retrieved successfully',
    });
  } catch (error) {
    console.error('Error fetching payment history:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while fetching payment history',
      error: 'INTERNAL_ERROR',
    });
  }
};

/**
 * GET /api/payments/:paymentId/invoice - Download PDF payment receipt / invoice
 */
const downloadInvoice = async (req, res) => {
  try {
    const userId = req.user.id;
    const { paymentId } = req.params;

    const numericPaymentId = parseInt(paymentId, 10);
    if (!numericPaymentId || isNaN(numericPaymentId)) {
      return res.status(400).json({
        data: null,
        message: 'Invalid payment ID parameter. Expected a numeric payment ID.',
        error: 'INVALID_PAYMENT_ID',
      });
    }

    const payment = await Payment.findOne({
      where: { id: numericPaymentId },
      include: [
        {
          model: Subscription,
          as: 'subscription',
          include: [
            {
              model: Plan,
              as: 'plan',
              attributes: ['id', 'code', 'name', 'billingInterval', 'price', 'currency'],
            },
          ],
        },
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email'],
        },
      ],
    });

    if (!payment) {
      return res.status(404).json({
        data: null,
        message: 'Payment record not found.',
        error: 'PAYMENT_NOT_FOUND',
      });
    }

    // Tenant isolation: verify user ownership
    if (payment.userId !== userId) {
      return res.status(403).json({
        data: null,
        message: 'Unauthorized. You do not have permission to view or download this invoice.',
        error: 'FORBIDDEN',
      });
    }

    // Eligibility check: Only captured/successful payments have receipts
    if (payment.status !== 'captured') {
      return res.status(400).json({
        data: null,
        message: `Invoices can only be generated for successful, captured payments. Current payment status is "${payment.status}".`,
        error: 'INELIGIBLE_PAYMENT_STATUS',
      });
    }

    const user = payment.user || req.user;
    const plan = payment.subscription?.plan || null;

    const pdfBuffer = await generateInvoicePdfBuffer({ payment, user, plan });
    const receiptNo = generateReceiptNumber(payment);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="CloudForms-Receipt-${receiptNo}.pdf"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');

    return res.end(pdfBuffer);
  } catch (error) {
    console.error('Error generating invoice PDF:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while generating payment receipt',
      error: 'INTERNAL_ERROR',
    });
  }
};

module.exports = {
  getPaymentHistory,
  downloadInvoice,
};
