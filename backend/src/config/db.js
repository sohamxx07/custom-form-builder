const { Sequelize } = require('sequelize');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

const { resolveDatabaseConfig, instantiateSequelize } = require('./dbConfig');

const resolvedConfig = resolveDatabaseConfig(process.env, {
  backendRoot: path.resolve(__dirname, '../../'),
});

const sequelize = instantiateSequelize(Sequelize, resolvedConfig);
sequelize.safeConfigSummary = resolvedConfig.safeSummary;

module.exports = sequelize;
