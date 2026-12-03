const sequelize = require('./db');

async function initSaaSFoundation() {
  const { User, Form, Plan, UserUsage, Subscription } = require('../models');

  // 1. Safe Initialization of Free Plan (Idempotent)
  const [freePlan, freePlanCreated] = await Plan.findOrCreate({
    where: { code: 'free' },
    defaults: {
      code: 'free',
      name: 'Free Plan',
      description: 'Get started with CloudForms with up to 5 lifetime forms.',
      price: 0,
      currency: 'INR',
      billingInterval: 'lifetime',
      formLimit: 5,
      features: [
        '5 Lifetime Form Creations',
        'Standard Form Fields',
        'Public Form Links',
        'Responses Dashboard',
        'Basic Theme Customization',
      ],
      isActive: true,
    },
  });

  if (freePlanCreated) {
    console.log('[Migration] Successfully initialized Free Plan in database.');
  } else {
    console.log('[Migration] Free Plan already initialized. Skipped duplicate creation.');
  }

  // 1b. Safe Initialization of Pro Plans (Idempotent)
  const [proMonthlyPlan, proMonthlyCreated] = await Plan.findOrCreate({
    where: { code: 'pro_monthly' },
    defaults: {
      code: 'pro_monthly',
      name: 'Pro Monthly',
      description: 'Full access to CloudForms with unlimited forms, billed monthly.',
      price: 29900,
      currency: 'INR',
      billingInterval: 'month',
      formLimit: -1,
      features: [
        'Unlimited Form Creations',
        'Unlimited Form Responses',
        'Advanced Field Types (PAN & Aadhaar)',
        'Priority Email Support',
        'Custom Branding & Themes',
      ],
      isActive: true,
      razorpayPlanId: null,
    },
  });

  if (proMonthlyCreated) {
    console.log('[Migration] Successfully initialized Pro Monthly Plan in database.');
  }

  const [proYearlyPlan, proYearlyCreated] = await Plan.findOrCreate({
    where: { code: 'pro_yearly' },
    defaults: {
      code: 'pro_yearly',
      name: 'Pro Yearly',
      description: 'Full access to CloudForms with unlimited forms, billed annually (save 16%).',
      price: 299900,
      currency: 'INR',
      billingInterval: 'year',
      formLimit: -1,
      features: [
        'Unlimited Form Creations',
        'Unlimited Form Responses',
        'Advanced Field Types (PAN & Aadhaar)',
        'Priority 24/7 Support',
        'Custom Branding & Themes',
        '2 Months Free Included',
      ],
      isActive: true,
      razorpayPlanId: null,
    },
  });

  if (proYearlyCreated) {
    console.log('[Migration] Successfully initialized Pro Yearly Plan in database.');
  }

  // 2. Safe Grandfathering of Existing Users (Legacy Baseline)
  const existingUsers = await User.findAll({
    attributes: ['id', 'email', 'name', 'isTestRecord', 'gatewayMode', 'createdAt'],
  });

  let usersMigrated = 0;
  let usersSkipped = 0;

  for (const user of existingUsers) {
    const existingUsage = await UserUsage.findOne({ where: { userId: user.id } });
    if (existingUsage) {
      usersSkipped++;
      continue;
    }

    // Count currently existing forms for legacy baseline
    const existingFormsCount = await Form.count({ where: { userId: user.id } });
    const latestForm = await Form.findOne({
      where: { userId: user.id },
      order: [['createdAt', 'DESC']],
      attributes: ['createdAt'],
    });

    await UserUsage.create({
      userId: user.id,
      lifetimeFormsCreated: existingFormsCount,
      activeFormsCount: existingFormsCount,
      lastFormCreatedAt: latestForm ? latestForm.createdAt : null,
    });

    // Ensure user has an active Free subscription
    const existingSub = await Subscription.findOne({
      where: { userId: user.id, status: 'active' },
    });
    if (!existingSub) {
      await Subscription.create({
        userId: user.id,
        planId: freePlan.id,
        status: 'active',
        billingInterval: 'lifetime',
        currentPeriodStart: user.createdAt || new Date(),
        currentPeriodEnd: null,
        isTestRecord: user.isTestRecord ?? null,
        gatewayMode: user.gatewayMode || 'unknown',
      });
    }

    usersMigrated++;
  }

  if (usersMigrated > 0) {
    console.log(`[Migration] Grandfathered ${usersMigrated} existing user(s) with legacy usage baseline.`);
  } else {
    console.log(`[Migration] All existing users (${usersSkipped}) already have usage records.`);
  }

  return {
    freePlanId: freePlan.id,
    usersMigrated,
    usersSkipped,
  };
}

async function runMigration() {
  try {
    // 1. SQLite-specific schema maintenance for existing tables
    if (sequelize.getDialect() === 'sqlite') {
      const [tables] = await sequelize.query(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='forms';"
      );

      if (tables && tables.length > 0) {
        const [cols] = await sequelize.query("PRAGMA table_info('forms');");
        const names = (cols || []).map((c) => c.name);

        if (!names.includes('status')) {
          await sequelize.query("ALTER TABLE forms ADD COLUMN status VARCHAR(255) DEFAULT 'draft';");
          console.log('[Migration] Added "status" column to forms table.');
        }
        if (!names.includes('slug')) {
          await sequelize.query("ALTER TABLE forms ADD COLUMN slug VARCHAR(255);");
          console.log('[Migration] Added "slug" column to forms table.');
        }
        if (!names.includes('publishedAt')) {
          await sequelize.query("ALTER TABLE forms ADD COLUMN publishedAt DATETIME;");
          console.log('[Migration] Added "publishedAt" column to forms table.');
        }
        if (!names.includes('theme')) {
          await sequelize.query("ALTER TABLE forms ADD COLUMN theme TEXT;");
          console.log('[Migration] Added "theme" column to forms table.');
        }
      }

      // Check plans table for razorpayPlanId column
      const [planTables] = await sequelize.query(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='plans';"
      );
      if (planTables && planTables.length > 0) {
        const [planCols] = await sequelize.query("PRAGMA table_info('plans');");
        const planColNames = (planCols || []).map((c) => c.name);

        if (!planColNames.includes('razorpayPlanId')) {
          await sequelize.query("ALTER TABLE plans ADD COLUMN razorpayPlanId VARCHAR(255);");
          console.log('[Migration] Added "razorpayPlanId" column to plans table.');
        }
      }

      // Check users table for googleId, authProvider, and avatar columns
      const [userTables] = await sequelize.query(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='users';"
      );
      if (userTables && userTables.length > 0) {
        const [userCols] = await sequelize.query("PRAGMA table_info('users');");
        const userColNames = (userCols || []).map((c) => c.name);

        if (!userColNames.includes('googleId')) {
          await sequelize.query("ALTER TABLE users ADD COLUMN googleId VARCHAR(255);");
          console.log('[Migration] Added "googleId" column to users table.');
        }
        if (!userColNames.includes('authProvider')) {
          await sequelize.query("ALTER TABLE users ADD COLUMN authProvider VARCHAR(50) DEFAULT 'local';");
          console.log('[Migration] Added "authProvider" column to users table.');
        }
        if (!userColNames.includes('avatar')) {
          await sequelize.query("ALTER TABLE users ADD COLUMN avatar VARCHAR(500);");
          console.log('[Migration] Added "avatar" column to users table.');
        }
        if (!userColNames.includes('role')) {
          await sequelize.query("ALTER TABLE users ADD COLUMN role VARCHAR(50) NOT NULL DEFAULT 'user';");
          console.log('[Migration] Added "role" column to users table.');
        }
      }

      // Check payments table for razorpaySubscriptionId and billingMethod columns
      const [paymentTables] = await sequelize.query(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='payments';"
      );
      if (paymentTables && paymentTables.length > 0) {
        const [paymentCols] = await sequelize.query("PRAGMA table_info('payments');");
        const paymentColNames = (paymentCols || []).map((c) => c.name);

        if (!paymentColNames.includes('razorpaySubscriptionId')) {
          await sequelize.query("ALTER TABLE payments ADD COLUMN razorpaySubscriptionId VARCHAR(255);");
          console.log('[Migration] Added "razorpaySubscriptionId" column to payments table.');
        }
        if (!paymentColNames.includes('billingMethod')) {
          await sequelize.query("ALTER TABLE payments ADD COLUMN billingMethod VARCHAR(255);");
          console.log('[Migration] Added "billingMethod" column to payments table.');
        }
      }

      // Check subscriptions table for billingMethod, gracePeriodEndsAt, firstPaymentFailedAt columns
      const [subTables] = await sequelize.query(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='subscriptions';"
      );
      if (subTables && subTables.length > 0) {
        const [subCols] = await sequelize.query("PRAGMA table_info('subscriptions');");
        const subColNames = (subCols || []).map((c) => c.name);

        if (!subColNames.includes('billingMethod')) {
          await sequelize.query("ALTER TABLE subscriptions ADD COLUMN billingMethod VARCHAR(255);");
          console.log('[Migration] Added "billingMethod" column to subscriptions table.');
        }
        if (!subColNames.includes('gracePeriodEndsAt')) {
          await sequelize.query("ALTER TABLE subscriptions ADD COLUMN gracePeriodEndsAt DATETIME;");
          console.log('[Migration] Added "gracePeriodEndsAt" column to subscriptions table.');
        }
        if (!subColNames.includes('firstPaymentFailedAt')) {
          await sequelize.query("ALTER TABLE subscriptions ADD COLUMN firstPaymentFailedAt DATETIME;");
          console.log('[Migration] Added "firstPaymentFailedAt" column to subscriptions table.');
        }
      }

      await sequelize.query(`
        CREATE TABLE IF NOT EXISTS form_responses (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          formId INTEGER NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
          answers TEXT NOT NULL DEFAULT '{}',
          createdAt DATETIME NOT NULL,
          updatedAt DATETIME NOT NULL
        );
      `);

      // Add idempotent environment metadata columns & indexes for SQLite (safe defaults preserve unknown rows)
      for (const tbl of ['users', 'subscriptions', 'payments', 'webhook_events']) {
        const [tblExists] = await sequelize.query(
          `SELECT name FROM sqlite_master WHERE type='table' AND name='${tbl}';`
        );
        if (tblExists && tblExists.length > 0) {
          const [tblCols] = await sequelize.query(`PRAGMA table_info('${tbl}');`);
          const colNames = (tblCols || []).map((c) => c.name);
          if (!colNames.includes('isTestRecord')) {
            await sequelize.query(`ALTER TABLE ${tbl} ADD COLUMN isTestRecord TINYINT(1) DEFAULT NULL;`);
            console.log(`[Migration] Added "isTestRecord" column to ${tbl} table.`);
          }
          if (!colNames.includes('gatewayMode')) {
            await sequelize.query(`ALTER TABLE ${tbl} ADD COLUMN gatewayMode VARCHAR(32) NOT NULL DEFAULT 'unknown';`);
            console.log(`[Migration] Added "gatewayMode" column to ${tbl} table.`);
          }
          await sequelize.query(
            `CREATE INDEX IF NOT EXISTS idx_${tbl}_env_scope ON ${tbl} (gatewayMode, isTestRecord);`
          );
        }
      }
    } else if (sequelize.getDialect() === 'mysql') {
      const mysqlEnsureColumn = async (tableName, columnName, columnDefSql) => {
        const [tblExists] = await sequelize.query(`
          SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${tableName}';
        `);
        if (!tblExists || tblExists.length === 0) return;

        const [cols] = await sequelize.query(`
          SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${tableName}' AND COLUMN_NAME = '${columnName}';
        `);
        if (!cols || cols.length === 0) {
          await sequelize.query(`ALTER TABLE \`${tableName}\` ADD COLUMN \`${columnName}\` ${columnDefSql};`);
          console.log(`[Migration] Added "${columnName}" column to MySQL ${tableName} table.`);
        }
      };

      await mysqlEnsureColumn('forms', 'status', "VARCHAR(255) NOT NULL DEFAULT 'draft'");
      await mysqlEnsureColumn('forms', 'slug', 'VARCHAR(255) NULL UNIQUE');
      await mysqlEnsureColumn('forms', 'publishedAt', 'DATETIME NULL');
      await mysqlEnsureColumn('forms', 'theme', 'JSON NULL');

      await mysqlEnsureColumn('plans', 'razorpayPlanId', 'VARCHAR(255) NULL');

      await mysqlEnsureColumn('users', 'googleId', 'VARCHAR(255) NULL UNIQUE');
      await mysqlEnsureColumn('users', 'authProvider', "VARCHAR(50) NOT NULL DEFAULT 'local'");
      await mysqlEnsureColumn('users', 'avatar', 'VARCHAR(500) NULL');
      await mysqlEnsureColumn('users', 'role', "VARCHAR(50) NOT NULL DEFAULT 'user'");

      await mysqlEnsureColumn('payments', 'razorpaySubscriptionId', 'VARCHAR(255) NULL');
      await mysqlEnsureColumn('payments', 'billingMethod', 'VARCHAR(255) NULL');

      await mysqlEnsureColumn('subscriptions', 'billingMethod', 'VARCHAR(255) NULL');
      await mysqlEnsureColumn('subscriptions', 'gracePeriodEndsAt', 'DATETIME NULL');
      await mysqlEnsureColumn('subscriptions', 'firstPaymentFailedAt', 'DATETIME NULL');

      // Add idempotent environment metadata columns & indexes for MySQL (safe defaults preserve unknown rows)
      for (const tbl of ['users', 'subscriptions', 'payments', 'webhook_events']) {
        const [tblExists] = await sequelize.query(`
          SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${tbl}';
        `);
        if (tblExists && tblExists.length > 0) {
          await mysqlEnsureColumn(tbl, 'isTestRecord', 'TINYINT(1) NULL DEFAULT NULL');
          await mysqlEnsureColumn(tbl, 'gatewayMode', "VARCHAR(32) NOT NULL DEFAULT 'unknown'");
          const [idxExists] = await sequelize.query(`
            SELECT INDEX_NAME FROM INFORMATION_SCHEMA.STATISTICS
            WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${tbl}' AND INDEX_NAME = 'idx_${tbl}_env_scope';
          `);
          if (!idxExists || idxExists.length === 0) {
            await sequelize.query(
              `CREATE INDEX \`idx_${tbl}_env_scope\` ON \`${tbl}\` (\`gatewayMode\`, \`isTestRecord\`);`
            );
          }
        }
      }
    }

    // 2. Synchronize all registered models to ensure SaaS tables exist
    await sequelize.sync();

    // 3. Initialize SaaS foundation (Free plan and UserUsage grandfathering)
    await initSaaSFoundation();

    return true;
  } catch (error) {
    console.error('[Migration] Failed:', error.message || error);
    throw error;
  }
}

module.exports = runMigration;
module.exports.initSaaSFoundation = initSaaSFoundation;

if (require.main === module) {
  runMigration()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}
