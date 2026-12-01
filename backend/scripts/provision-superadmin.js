/**
 * Secure CLI Provisioning Script for CloudForms Super Admin
 *
 * Server-side only — never exposed via HTTP routes or public registration.
 * Usage:
 *   Create or promote with explicit password:
 *     node backend/scripts/provision-superadmin.js --email=admin@cloudforms.io --name="Platform Admin" --password="<strong-password>"
 *   Promote an existing registered account safely without overwriting password:
 *     node backend/scripts/provision-superadmin.js --email=existing@cloudforms.io --promote
 *
 * Environment variables SUPERADMIN_EMAIL, SUPERADMIN_NAME, and SUPERADMIN_PASSWORD are also supported.
 */
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
require(path.join(ROOT, 'backend/node_modules/dotenv')).config({
  path: path.join(ROOT, 'backend/.env'),
  quiet: true,
});

const runMigration = require(path.join(ROOT, 'backend/src/config/migrate'));
const { User, UserUsage, Subscription, sequelize } = require(path.join(ROOT, 'backend/src/models'));
const { getOrCreateFreePlan } = require(path.join(ROOT, 'backend/src/utils/subscriptionService'));

function getArg(name) {
  const prefix = `--${name}=`;
  const match = process.argv.find((arg) => arg.startsWith(prefix));
  return match ? match.slice(prefix.length) : null;
}

async function provisionSuperAdmin() {
  const email = (getArg('email') || process.env.SUPERADMIN_EMAIL || '').trim().toLowerCase();
  const name = (getArg('name') || process.env.SUPERADMIN_NAME || 'CloudForms Super Admin').trim();
  const password = getArg('password') || process.env.SUPERADMIN_PASSWORD || '';
  const promoteExisting = process.argv.includes('--promote');

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('A valid --email (or SUPERADMIN_EMAIL) is required.');
  }

  await sequelize.authenticate();
  await runMigration();

  const existing = await User.findOne({ where: { email } });

  if (existing) {
    if (!promoteExisting && !password) {
      throw new Error(
        'User already exists. Pass --promote to elevate existing account safely, or provide --password (min 10 chars) to update credentials.'
      );
    }

    existing.role = 'superadmin';
    if (password) {
      if (password.length < 10) {
        throw new Error('Super Admin password must be at least 10 characters long.');
      }
      existing.password = password;
    }
    await existing.save();

    console.log(
      JSON.stringify(
        {
          action: 'promoted_existing_user',
          userId: existing.id,
          role: existing.role,
          message: 'Existing user safely elevated to superadmin.',
        },
        null,
        2
      )
    );
    return;
  }

  if (!password || password.length < 10) {
    throw new Error('New Super Admin creation requires a strong --password (at least 10 characters).');
  }

  const created = await sequelize.transaction(async (t) => {
    const adminUser = await User.create(
      {
        name,
        email,
        password,
        role: 'superadmin',
        authProvider: 'local',
      },
      { transaction: t }
    );

    await UserUsage.create(
      {
        userId: adminUser.id,
        lifetimeFormsCreated: 0,
        activeFormsCount: 0,
        lastFormCreatedAt: null,
      },
      { transaction: t }
    );

    const freePlan = await getOrCreateFreePlan(t);
    await Subscription.create(
      {
        userId: adminUser.id,
        planId: freePlan.id,
        status: 'active',
        billingInterval: 'lifetime',
        currentPeriodStart: adminUser.createdAt || new Date(),
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
      },
      { transaction: t }
    );

    return adminUser;
  });

  console.log(
    JSON.stringify(
      {
        action: 'created_superadmin',
        userId: created.id,
        role: created.role,
        message: 'Dedicated Super Admin account provisioned successfully.',
      },
      null,
      2
    )
  );
}

provisionSuperAdmin()
  .then(async () => {
    await sequelize.close();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('Provisioning failed:', err.message);
    try {
      await sequelize.close();
    } catch {}
    process.exit(1);
  });
