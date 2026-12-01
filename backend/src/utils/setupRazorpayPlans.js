/**
 * Standalone CLI Utility: CloudForms Razorpay Setup & Plan Synchronization
 *
 * Usage:
 *   node backend/src/utils/setupRazorpayPlans.js
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const sequelize = require('../config/db');
const runMigration = require('../config/migrate');
const {
  validateRazorpayConfig,
  getRazorpayConfig,
  testConnection,
  syncRazorpayPlans,
} = require('./razorpay');

async function main() {
  console.log('====================================================');
  console.log('   CLOUDFORMS RAZORPAY SETUP & PLAN SYNCHRONIZATION  ');
  console.log('====================================================\n');

  // 1. Validate credentials
  console.log('[1/4] Checking Razorpay Configuration...');
  const validation = validateRazorpayConfig();
  if (!validation.isValid) {
    console.error(`[ERROR] Configuration check failed: ${validation.error}`);
    console.error('Please configure RAZORPAY_KEY and RAZORPAY_SECRET in backend/.env');
    process.exit(1);
  }

  const safeConfig = getRazorpayConfig();
  console.log(`  - Key ID: ${safeConfig.keyId}`);
  console.log(`  - Mode:   ${safeConfig.isTestMode ? 'TEST MODE' : 'LIVE MODE'}`);
  console.log('  - Secret: [PROTECTED - Verified Present]');

  // 2. Initialize Database & Migrations
  console.log('\n[2/4] Connecting to Database and Running Migrations...');
  await sequelize.authenticate();
  await runMigration();
  console.log('  - Database initialized successfully');

  // 3. Test API Connectivity
  console.log('\n[3/4] Testing Razorpay API Connectivity...');
  const connResult = await testConnection();
  if (!connResult.success) {
    console.error(`[ERROR] Razorpay connection test failed: ${connResult.error}`);
    process.exit(1);
  }
  console.log(`  - Connection Status: SUCCESS`);
  console.log(`  - Message: ${connResult.message}`);
  console.log(`  - Subscriptions API Active: ${connResult.subscriptionsActive ? 'YES' : 'NO (Activation Required in Dashboard)'}`);

  // 4. Synchronize Pro Plans
  console.log('\n[4/4] Synchronizing CloudForms Pro Recurring Plans...');
  const syncResult = await syncRazorpayPlans();
  if (syncResult.synced) {
    console.log('  - Synchronization Status: COMPLETED (Plans actively linked in Razorpay)');
  } else {
    console.log('  - Synchronization Status: PENDING ACTIVATION (Subscriptions not enabled on merchant account)');
  }
  if (syncResult.warning) {
    console.log(`  - Note: ${syncResult.warning}`);
  }

  console.log('\nSynchronized Plans Summary:');
  console.table(
    syncResult.plans.map((p) => ({
      Code: p.code,
      Name: p.name,
      Price: `₹${(p.price / 100).toFixed(2)}`,
      Interval: p.billingInterval,
      'Razorpay Plan ID': p.razorpayPlanId || '[None - Subscriptions Pending]',
      Status: p.status,
    }))
  );

  if (syncResult.synced) {
    console.log('\n[SUCCESS] Razorpay setup and plan synchronization completed successfully.');
  } else {
    console.log('\n[INFO] Razorpay credentials verified successfully. Enable Subscriptions in Razorpay Dashboard to create live plans.');
  }
  process.exit(0);
}

if (require.main === module) {
  main().catch((err) => {
    console.error('\n[FATAL] Unexpected error during Razorpay setup:', err.message || err);
    process.exit(1);
  });
}

module.exports = main;
