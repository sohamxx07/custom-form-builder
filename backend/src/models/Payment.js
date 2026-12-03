const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const { VALID_GATEWAY_MODES, resolveNewBillingStamp, preventSyntheticDowngradeHook } = require('../utils/gatewayEnvironment');

const Payment = sequelize.define(
  'Payment',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    subscriptionId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      references: {
        model: 'subscriptions',
        key: 'id',
      },
    },
    razorpaySubscriptionId: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: null,
    },
    razorpayOrderId: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: null,
    },
    razorpayPaymentId: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: null,
    },
    razorpaySignature: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: null,
    },
    amount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: 'Transaction amount stored in paise',
    },
    currency: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'INR',
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'created',
      validate: {
        isIn: {
          args: [['created', 'authorized', 'captured', 'failed', 'refunded']],
          msg: 'Invalid payment status. Must be created, authorized, captured, failed, or refunded',
        },
      },
    },
    method: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: null,
    },
    billingMethod: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: null,
      validate: {
        isIn: {
          args: [['manual', 'autopay']],
          msg: 'Invalid billing method. Must be manual or autopay',
        },
      },
    },
    failureReason: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: null,
    },
    capturedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
    },
    isTestRecord: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: null,
    },
    gatewayMode: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'unknown',
      validate: {
        isIn: {
          args: [VALID_GATEWAY_MODES],
          msg: 'Invalid gatewayMode. Must be live, test, synthetic, or unknown',
        },
      },
    },
  },
  {
    tableName: 'payments',
    timestamps: true,
    indexes: [
      { name: 'idx_payments_env_scope', fields: ['gatewayMode', 'isTestRecord'] },
    ],
    hooks: {
      beforeCreate: (payment) => {
        if (payment.gatewayMode === 'unknown' || payment.isTestRecord === undefined) {
          const stamp = resolveNewBillingStamp({
            razorpayPaymentId: payment.razorpayPaymentId,
            razorpayOrderId: payment.razorpayOrderId,
            razorpaySubscriptionId: payment.razorpaySubscriptionId,
          });
          if (payment.gatewayMode === 'unknown') payment.gatewayMode = stamp.gatewayMode;
          if (payment.isTestRecord === undefined || payment.isTestRecord === null) {
            payment.isTestRecord = stamp.isTestRecord;
          }
        }
      },
      beforeUpdate: (payment, options) => {
        preventSyntheticDowngradeHook(payment, options);
      },
    },
  }
);

Payment.associate = (models) => {
  Payment.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  Payment.belongsTo(models.Subscription, { foreignKey: 'subscriptionId', as: 'subscription' });
};

module.exports = Payment;
