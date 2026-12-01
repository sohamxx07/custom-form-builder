const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Plan = sequelize.define(
  'Plan',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    code: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: { msg: 'Plan code is required' },
      },
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Plan name is required' },
      },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    price: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      comment: 'Price stored in lowest currency denomination (paise for INR)',
    },
    currency: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'INR',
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
    formLimit: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 5,
      comment: '-1 represents unlimited; positive integer represents finite limit',
    },
    features: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: null,
      get() {
        const rawValue = this.getDataValue('features');
        if (!rawValue) return null;
        if (typeof rawValue === 'object') return rawValue;
        try {
          return JSON.parse(rawValue);
        } catch (e) {
          return rawValue;
        }
      },
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    razorpayPlanId: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: null,
      comment: 'Associated Razorpay Plan ID (e.g. plan_xxxx) for recurring subscriptions',
    },
  },
  {
    tableName: 'plans',
    timestamps: true,
  }
);

Plan.associate = (models) => {
  Plan.hasMany(models.Subscription, { foreignKey: 'planId', as: 'subscriptions' });
};

module.exports = Plan;
