const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const { VALID_GATEWAY_MODES, resolveNewBillingStamp, preventSyntheticDowngradeHook } = require('../utils/gatewayEnvironment');

const Subscription = sequelize.define(
  'Subscription',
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
    planId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'plans',
        key: 'id',
      },
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'pending',
      validate: {
        isIn: {
          args: [['pending', 'active', 'past_due', 'cancelled', 'expired']],
          msg: 'Invalid subscription status. Must be pending, active, past_due, cancelled, or expired',
        },
      },
    },
    billingInterval: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'lifetime',
      validate: {
        isIn: {
          args: [['lifetime', 'month', 'year']],
          msg: 'Invalid billing interval. Must be lifetime, month, or year',
        },
      },
    },
    currentPeriodStart: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    currentPeriodEnd: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
    },
    cancelAtPeriodEnd: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    cancelledAt: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
    },
    razorpaySubscriptionId: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: null,
    },
    razorpayCustomerId: {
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
    gracePeriodEndsAt: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
    },
    firstPaymentFailedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: null,
      get() {
        const rawValue = this.getDataValue('metadata');
        if (!rawValue) return null;
        if (typeof rawValue === 'object') return rawValue;
        try {
          return JSON.parse(rawValue);
        } catch (e) {
          return rawValue;
        }
      },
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
    tableName: 'subscriptions',
    timestamps: true,
    indexes: [
      { name: 'idx_subscriptions_env_scope', fields: ['gatewayMode', 'isTestRecord'] },
    ],
    hooks: {
      beforeCreate: (sub) => {
        if (sub.gatewayMode === 'unknown' || sub.isTestRecord === undefined) {
          const stamp = resolveNewBillingStamp({
            razorpaySubscriptionId: sub.razorpaySubscriptionId,
          });
          if (sub.gatewayMode === 'unknown') sub.gatewayMode = stamp.gatewayMode;
          if (sub.isTestRecord === undefined || sub.isTestRecord === null) {
            sub.isTestRecord = stamp.isTestRecord;
          }
        }
      },
      beforeUpdate: (sub, options) => {
        preventSyntheticDowngradeHook(sub, options);
      },
    },
  }
);

Subscription.associate = (models) => {
  Subscription.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  Subscription.belongsTo(models.Plan, { foreignKey: 'planId', as: 'plan' });
  Subscription.hasMany(models.Payment, { foreignKey: 'subscriptionId', as: 'payments' });
};

module.exports = Subscription;
