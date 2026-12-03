const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env'), quiet: true });

const { sanitizeDatabaseErrorMessage } = require('./src/config/dbConfig');
const sequelize = require('./src/config/db');
const app = require('./src/app');
const runMigration = require('./src/config/migrate');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // Authenticate and test the database connection
    await sequelize.authenticate();
    const summary = sequelize.safeConfigSummary || { dialect: sequelize.getDialect() };
    console.log(
      `[Database] ${String(summary.dialect || sequelize.getDialect()).toUpperCase()} connection established successfully (${summary.database || summary.storage || 'default'}).`
    );

    // Run idempotent schema migrations and model synchronization cleanly when enabled
    if (String(process.env.RUN_MIGRATIONS || '').trim().toLowerCase() !== 'false') {
      await runMigration();
      console.log('[Database] All models and schema migrations verified successfully.');
    }

    // Start Express HTTP server (listen on PORT if not managed by Vercel serverless)
    const server = app.listen(PORT, () => {
      console.log(`[Server] Server listening on port ${PORT} (http://localhost:${PORT})`);
      console.log(`[Server] Health check: http://localhost:${PORT}/api/health`);
    });

    server.on('error', (err) => {
      console.error('[Server] HTTP server error:', err.message);
      if (!process.env.VERCEL) {
        process.exit(1);
      }
    });

    // Graceful shutdown handler for container/process managers
    const shutdown = async (signal) => {
      console.log(`[Server] Received ${signal}. Closing HTTP server and database connections...`);
      server.close(async () => {
        try {
          await sequelize.close();
          console.log('[Database] Connection pool closed cleanly.');
        } catch (closeErr) {
          console.error('[Database] Error closing connection:', closeErr.message);
        }
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10000).unref();
    };

    if (!process.env.VERCEL) {
      process.on('SIGTERM', () => shutdown('SIGTERM'));
      process.on('SIGINT', () => shutdown('SIGINT'));
    }
  } catch (error) {
    console.error('[Database] Startup failed during database configuration, authentication, or migration:');
    console.error(sanitizeDatabaseErrorMessage(error.message));
    if (!process.env.VERCEL) {
      process.exit(1);
    }
  }
}

startServer();

module.exports = app;
