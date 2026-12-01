const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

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
  },
  {
    tableName: 'payments',
    timestamps: true,
  }
);

Payment.associate = (models) => {
  Payment.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  Payment.belongsTo(models.Subscription, { foreignKey: 'subscriptionId', as: 'subscription' });
};

module.exports = Payment;
