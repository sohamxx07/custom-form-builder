const sequelize = require('../config/db');
const User = require('./User');
const Form = require('./Form');
const FormField = require('./FormField');
const FormResponse = require('./FormResponse');
const Plan = require('./Plan');
const UserUsage = require('./UserUsage');
const Subscription = require('./Subscription');
const Payment = require('./Payment');
const WebhookEvent = require('./WebhookEvent');

const db = {
  sequelize,
  User,
  Form,
  FormField,
  FormResponse,
  Plan,
  UserUsage,
  Subscription,
  Payment,
  WebhookEvent,
};

// Run model associations if defined
Object.keys(db).forEach((modelName) => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

module.exports = db;
