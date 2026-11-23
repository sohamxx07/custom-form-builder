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

  // 2. Safe Grandfathering of Existing Users (Legacy Baseline)
  const existingUsers = await User.findAll({
    attributes: ['id', 'email', 'name', 'createdAt'],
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

      await sequelize.query(`
        CREATE TABLE IF NOT EXISTS form_responses (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          formId INTEGER NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
          answers TEXT NOT NULL DEFAULT '{}',
          createdAt DATETIME NOT NULL,
          updatedAt DATETIME NOT NULL
        );
      `);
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
