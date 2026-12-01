const { Plan } = require('../models');
const { testConnection, getRazorpayConfig } = require('../utils/razorpay');

// GET /api/plans - Retrieve all publicly available active plans
const getActivePlans = async (req, res) => {
  try {
    const plans = await Plan.findAll({
      where: { isActive: true },
      attributes: [
        'id',
        'code',
        'name',
        'description',
        'price',
        'currency',
        'billingInterval',
        'formLimit',
        'features',
        'razorpayPlanId',
      ],
      order: [['price', 'ASC']],
    });

    return res.status(200).json({
      data: plans,
      message: 'Available plans retrieved successfully',
    });
  } catch (error) {
    console.error('Error fetching plans:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while fetching available plans',
    });
  }
};

// GET /api/plans/razorpay-status - Protected diagnostic endpoint to verify Razorpay connection
const getRazorpayStatus = async (req, res) => {
  try {
    const connection = await testConnection();
    const plans = await Plan.findAll({
      where: { code: ['pro_monthly', 'pro_yearly'] },
      attributes: ['code', 'name', 'price', 'billingInterval', 'razorpayPlanId'],
    });

    const plansLinked = {};
    plans.forEach((p) => {
      plansLinked[p.code] = {
        name: p.name,
        price: p.price,
        billingInterval: p.billingInterval,
        razorpayPlanId: p.razorpayPlanId,
      };
    });

    return res.status(200).json({
      data: {
        configured: connection.configured,
        connected: connection.authenticated,
        mode: connection.mode,
        keyId: connection.keyId,
        subscriptionsActive: connection.subscriptionsActive,
        plansLinked,
      },
      message: connection.message,
    });
  } catch (error) {
    console.error('Error checking Razorpay status:', error);
    return res.status(500).json({
      data: null,
      message: 'Failed to verify Razorpay connection status',
    });
  }
};

module.exports = {
  getActivePlans,
  getRazorpayStatus,
};
