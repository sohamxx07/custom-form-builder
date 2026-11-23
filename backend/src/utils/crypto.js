const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH_BYTES = 12; // 96-bit IV recommended standard for AES-GCM
const AUTH_TAG_LENGTH_BYTES = 16; // 128-bit authentication tag
const CURRENT_VERSION = 'v1';

/**
 * Validates and retrieves the 32-byte (256-bit) encryption key from the environment.
 * Accepts:
 * - 64-character hexadecimal string
 * - 44-character Base64 string decoding to 32 bytes
 * - Raw 32-byte UTF-8 string
 */
function getEncryptionKey() {
  const rawKey = process.env.SENSITIVE_DATA_ENCRYPTION_KEY;
  if (!rawKey || typeof rawKey !== 'string' || !rawKey.trim()) {
    throw new Error(
      'SENSITIVE_DATA_ENCRYPTION_KEY environment variable is missing. Set a 32-byte (64 hex characters) key in your environment.'
    );
  }

  const cleanKey = rawKey.trim();

  // 1. Check if 64-character hex string (most common, recommended)
  if (/^[0-9a-fA-F]{64}$/.test(cleanKey)) {
    return Buffer.from(cleanKey, 'hex');
  }

  // 2. Check if valid base64 resolving to 32 bytes
  try {
    const b64Buf = Buffer.from(cleanKey, 'base64');
    if (b64Buf.length === 32) {
      return b64Buf;
    }
  } catch (e) {}

  // 3. Check if raw utf8 of exactly 32 bytes
  const utf8Buf = Buffer.from(cleanKey, 'utf8');
  if (utf8Buf.length === 32) {
    return utf8Buf;
  }

  throw new Error(
    `Invalid SENSITIVE_DATA_ENCRYPTION_KEY length. Expected exactly 32 bytes (64 hex characters), received ${cleanKey.length} characters.`
  );
}

/**
 * Masks a PAN card number to ABCDE****F
 */
function maskPan(val) {
  if (!val || typeof val !== 'string') return val;
  const str = val.trim();
  if (str.length === 10) {
    return `${str.slice(0, 5)}****${str.slice(9)}`;
  }
  return str.length > 5 ? `${str.slice(0, 5)}****${str.slice(-1)}` : '**********';
}

/**
 * Masks an Aadhaar number to XXXX XXXX 1234
 */
function maskAadhaar(val) {
  if (!val) return val;
  const str = String(val).trim();
  if (str.includes('XXXX')) return str;
  const digits = str.replace(/\s+/g, '');
  if (digits.length === 12) {
    return `XXXX XXXX ${digits.slice(8)}`;
  }
  return 'XXXX XXXX XXXX';
}

/**
 * Checks whether a value is a versioned encrypted envelope.
 */
function isEncryptedEnvelope(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  return (
    value._encrypted === true &&
    typeof value.version === 'string' &&
    typeof value.algorithm === 'string' &&
    typeof value.iv === 'string' &&
    typeof value.tag === 'string' &&
    typeof value.ciphertext === 'string'
  );
}

/**
 * Encrypts sensitive plaintext (PAN or Aadhaar) using AES-256-GCM.
 * Generates a unique 12-byte cryptographically random IV for every operation.
 * The original plaintext is NEVER included in the returned envelope.
 */
function encryptValue(plaintext, fieldType) {
  if (plaintext === null || plaintext === undefined || plaintext === '') {
    return plaintext;
  }

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const strVal = String(plaintext).trim();
  let ciphertext = cipher.update(strVal, 'utf8', 'hex');
  ciphertext += cipher.final('hex');

  const tag = cipher.getAuthTag().toString('hex');

  let masked = '';
  if (fieldType === 'pan') {
    masked = maskPan(strVal);
  } else if (fieldType === 'aadhaar') {
    masked = maskAadhaar(strVal);
  } else {
    masked = strVal.length > 4 ? `****${strVal.slice(-4)}` : '****';
  }

  return {
    _encrypted: true,
    version: CURRENT_VERSION,
    algorithm: ALGORITHM,
    iv: iv.toString('hex'),
    tag,
    ciphertext,
    masked,
  };
}

/**
 * Decrypts a versioned encrypted envelope back to plaintext string.
 * Verifies authentication tag to detect any tampering or corruption.
 * Fails safely if authentication fails.
 */
function decryptValue(envelope) {
  if (!envelope) return envelope;

  if (!isEncryptedEnvelope(envelope)) {
    throw new Error('Invalid encryption envelope: missing required encryption markers or fields.');
  }

  if (envelope.version !== CURRENT_VERSION) {
    throw new Error(`Unsupported encryption version: ${envelope.version}. Expected ${CURRENT_VERSION}.`);
  }

  if (envelope.algorithm !== ALGORITHM) {
    throw new Error(`Unsupported encryption algorithm: ${envelope.algorithm}. Expected ${ALGORITHM}.`);
  }

  const key = getEncryptionKey();
  const iv = Buffer.from(envelope.iv, 'hex');
  const tag = Buffer.from(envelope.tag, 'hex');

  if (iv.length !== IV_LENGTH_BYTES) {
    throw new Error(`Invalid IV length: expected ${IV_LENGTH_BYTES} bytes, got ${iv.length}.`);
  }

  if (tag.length !== AUTH_TAG_LENGTH_BYTES) {
    throw new Error(`Invalid authentication tag length: expected ${AUTH_TAG_LENGTH_BYTES} bytes, got ${tag.length}.`);
  }

  try {
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);

    let decrypted = decipher.update(envelope.ciphertext, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  } catch (err) {
    throw new Error('Authentication / Decryption failed: ciphertext may have been tampered with or corrupted.');
  }
}

/**
 * Returns the masked representation of a value without performing unnecessary decryption.
 * If value is an encrypted envelope, reads its pre-computed `masked` property directly.
 * If value is legacy plaintext, generates the appropriate mask.
 */
function getMaskedValue(value, fieldType) {
  if (value === null || value === undefined || value === '') {
    return value;
  }

  if (isEncryptedEnvelope(value)) {
    return value.masked || (fieldType === 'pan' ? 'ABCDE****F' : 'XXXX XXXX 1234');
  }

  if (typeof value === 'string') {
    if (value.includes('****') || value.includes('XXXX')) {
      return value;
    }
    if (fieldType === 'pan') {
      return maskPan(value);
    }
    if (fieldType === 'aadhaar') {
      return maskAadhaar(value);
    }
  }

  return String(value);
}

module.exports = {
  ALGORITHM,
  CURRENT_VERSION,
  getEncryptionKey,
  maskPan,
  maskAadhaar,
  isEncryptedEnvelope,
  encryptValue,
  decryptValue,
  getMaskedValue,
};
