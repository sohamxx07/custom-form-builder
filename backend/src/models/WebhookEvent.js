const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const WebhookEvent = sequelize.define(
  'WebhookEvent',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    eventId: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      comment: 'Unique Razorpay event identifier (e.g. event_xxxxx)',
    },
    eventType: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Event name (e.g. subscription.charged, subscription.activated)',
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'processed',
      validate: {
        isIn: {
          args: [['processed', 'ignored', 'failed']],
          msg: 'Invalid webhook status',
        },
      },
    },
    payload: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: null,
      get() {
        const raw = this.getDataValue('payload');
        if (!raw) return null;
        if (typeof raw === 'object') return raw;
        try {
          return JSON.parse(raw);
        } catch (e) {
          return raw;
        }
      },
    },
  },
  {
    tableName: 'webhook_events',
    timestamps: true,
  }
);

module.exports = WebhookEvent;
