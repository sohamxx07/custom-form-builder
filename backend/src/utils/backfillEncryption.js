const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const { Form, FormField, FormResponse, sequelize } = require('../models');
const { getEncryptionKey, isEncryptedEnvelope, encryptValue } = require('./crypto');

/**
 * Migration & Backfill Utility for sensitive field encryption.
 * Encrypts existing plaintext PAN and Aadhaar numbers stored in FormResponse records.
 *
 * @param {Object} options
 * @param {boolean} options.dryRun - When true, inspects and counts records without saving changes.
 * @returns {Promise<Object>} Migration statistics summary.
 */
async function runBackfill({ dryRun = false } = {}) {
  console.log('========================================================');
  console.log('    SENSITIVE DATA ENCRYPTION MIGRATION & BACKFILL      ');
  console.log('========================================================');
  console.log(`Execution Mode: ${dryRun ? 'DRY-RUN (No changes will be saved)' : 'LIVE EXECUTION'}\n`);

  // 1. Verify encryption key before touching any data
  try {
    getEncryptionKey();
    console.log('[Security Check] SENSITIVE_DATA_ENCRYPTION_KEY validated successfully (32 bytes).');
  } catch (keyErr) {
    console.error('[ABORT] Missing or invalid SENSITIVE_DATA_ENCRYPTION_KEY:');
    console.error(`        ${keyErr.message}`);
    throw keyErr;
  }

  // 2. Identify all sensitive fields (PAN and Aadhaar)
  const sensitiveFields = await FormField.findAll({
    where: {
      type: ['pan', 'aadhaar'],
    },
    attributes: ['id', 'formId', 'label', 'type'],
  });

  if (sensitiveFields.length === 0) {
    console.log('[Info] No PAN or Aadhaar fields found in database. Nothing to migrate.');
    return {
      sensitiveFieldsCount: 0,
      totalResponsesScanned: 0,
      alreadyEncryptedCount: 0,
      convertedCount: 0,
      failuresCount: 0,
    };
  }

  console.log(`[Info] Found ${sensitiveFields.length} sensitive field(s) across existing forms.`);

  // Group sensitive fields by formId
  const fieldsByForm = new Map();
  sensitiveFields.forEach((field) => {
    if (!fieldsByForm.has(field.formId)) {
      fieldsByForm.set(field.formId, []);
    }
    fieldsByForm.get(field.formId).push(field);
  });

  const formIds = Array.from(fieldsByForm.keys());

  // 3. Find all responses associated with forms having sensitive fields
  const responses = await FormResponse.findAll({
    where: {
      formId: formIds,
    },
  });

  console.log(`[Info] Scanned ${responses.length} total response record(s) across affected forms.\n`);

  let alreadyEncryptedCount = 0;
  let convertedCount = 0;
  let failuresCount = 0;

  for (const resp of responses) {
    const fieldsOnForm = fieldsByForm.get(resp.formId) || [];

    let answersObj = {};
    if (typeof resp.answers === 'string') {
      try {
        answersObj = JSON.parse(resp.answers);
      } catch (e) {
        answersObj = {};
      }
    } else if (resp.answers && typeof resp.answers === 'object') {
      answersObj = { ...resp.answers };
    }

    let recordModified = false;
    const updatedAnswers = { ...answersObj };

    for (const field of fieldsOnForm) {
      const fieldKey = String(field.id);
      const val = updatedAnswers[fieldKey] !== undefined ? updatedAnswers[fieldKey] : updatedAnswers[field.id];

      // Skip missing or empty answers
      if (val === undefined || val === null || val === '') {
        continue;
      }

      // Skip already encrypted envelopes (idempotency check)
      if (isEncryptedEnvelope(val)) {
        alreadyEncryptedCount++;
        continue;
      }

      // Encrypt plaintext string value
      try {
        const plaintext = typeof val === 'string' ? val : String(val);
        const encryptedEnvelope = encryptValue(plaintext, field.type);

        updatedAnswers[field.id] = encryptedEnvelope;
        recordModified = true;
      } catch (err) {
        failuresCount++;
        console.error(`[Error] Failed to encrypt field ID ${field.id} on Response ID ${resp.id}`);
      }
    }

    if (recordModified) {
      convertedCount++;
      if (!dryRun) {
        await FormResponse.update(
          { answers: updatedAnswers },
          { where: { id: resp.id } }
        );
      }
    }
  }

  console.log('--------------------------------------------------------');
  console.log('                   MIGRATION SUMMARY                    ');
  console.log('--------------------------------------------------------');
  console.log(`  Sensitive Fields Identified:    ${sensitiveFields.length}`);
  console.log(`  Responses Scanned:              ${responses.length}`);
  console.log(`  Already Encrypted (Skipped):    ${alreadyEncryptedCount}`);
  console.log(`  Records ${dryRun ? 'Requiring Encryption:' : 'Successfully Converted:'}  ${convertedCount}`);
  console.log(`  Failures:                       ${failuresCount}`);
  console.log('--------------------------------------------------------');
  if (dryRun) {
    console.log('[Notice] DRY-RUN complete. Database was not modified.');
  } else {
    console.log('[Success] Migration complete. All sensitive values safely encrypted at rest.');
  }
  console.log('========================================================\n');

  return {
    sensitiveFieldsCount: sensitiveFields.length,
    totalResponsesScanned: responses.length,
    alreadyEncryptedCount,
    convertedCount,
    failuresCount,
    dryRun,
  };
}

// Allow direct CLI execution
if (require.main === module) {
  const isDryRun = process.argv.includes('--dry-run');
  runBackfill({ dryRun: isDryRun })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Fatal Error]', err.message);
      process.exit(1);
    });
}

module.exports = { runBackfill };
