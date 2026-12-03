const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const { VALID_GATEWAY_MODES, resolveNewBillingStamp, preventSyntheticDowngradeHook } = require('../utils/gatewayEnvironment');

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
    tableName: 'webhook_events',
    timestamps: true,
    indexes: [
      { name: 'idx_webhook_events_env_scope', fields: ['gatewayMode', 'isTestRecord'] },
    ],
    hooks: {
      beforeCreate: (ev) => {
        if (ev.gatewayMode === 'unknown' || ev.isTestRecord === undefined) {
          const stamp = resolveNewBillingStamp({
            eventId: ev.eventId,
            payload: ev.payload,
          });
          if (ev.gatewayMode === 'unknown') ev.gatewayMode = stamp.gatewayMode;
          if (ev.isTestRecord === undefined || ev.isTestRecord === null) {
            ev.isTestRecord = stamp.isTestRecord;
          }
        }
      },
      beforeUpdate: (ev, options) => {
        preventSyntheticDowngradeHook(ev, options);
      },
    },
  }
);

module.exports = WebhookEvent;
