const { OAuth2Client } = require('google-auth-library');

let googleOAuthClient = null;

/**
 * Returns the singleton OAuth2Client instance for Google token verification
 * @returns {OAuth2Client}
 */
function getGoogleOAuthClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw new Error('GOOGLE_CLIENT_ID environment variable is not configured');
  }
  if (!googleOAuthClient) {
    googleOAuthClient = new OAuth2Client(clientId);
  }
  return googleOAuthClient;
}

/**
 * Reset OAuth client (used in testing)
 */
function resetGoogleOAuthClient() {
  googleOAuthClient = null;
}

/**
 * Verifies a Google ID token from frontend
 * Validates:
 * 1. Signature & Audience (GOOGLE_CLIENT_ID)
 * 2. Issuer (accounts.google.com or https://accounts.google.com)
 * 3. Expiration timestamp
 * 4. Email verification status
 *
 * @param {string} idToken - The Google JWT credential from Google Identity Services
 * @param {Object} [clientOverride] - Optional client override for testing/mocking
 * @returns {Promise<{
 *   googleId: string,
 *   email: string,
 *   emailVerified: boolean,
 *   name: string,
 *   picture: string|null,
 *   givenName: string|null,
 *   familyName: string|null
 * }>}
 */
async function verifyGoogleIdToken(idToken, clientOverride = null) {
  if (!idToken || typeof idToken !== 'string') {
    const error = new Error('Google ID token is required');
    error.code = 'MISSING_TOKEN';
    throw error;
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const client = clientOverride || getGoogleOAuthClient();

  let ticket;
  try {
    ticket = await client.verifyIdToken({
      idToken: idToken.trim(),
      audience: clientId,
    });
  } catch (verifyErr) {
    const error = new Error(`Google token verification failed: ${verifyErr.message}`);
    error.code = 'INVALID_GOOGLE_TOKEN';
    error.originalError = verifyErr;
    throw error;
  }

  const payload = ticket.getPayload();
  if (!payload) {
    const error = new Error('Empty payload returned from Google token verification');
    error.code = 'INVALID_GOOGLE_TOKEN';
    throw error;
  }

  // 1. Validate audience
  const audienceMatches =
    payload.aud === clientId ||
    (Array.isArray(payload.aud) && payload.aud.includes(clientId));

  if (!audienceMatches) {
    const error = new Error('Google token audience does not match GOOGLE_CLIENT_ID');
    error.code = 'AUDIENCE_MISMATCH';
    throw error;
  }

  // 2. Validate issuer
  const validIssuers = ['accounts.google.com', 'https://accounts.google.com'];
  if (!validIssuers.includes(payload.iss)) {
    const error = new Error(`Invalid token issuer: ${payload.iss}`);
    error.code = 'INVALID_ISSUER';
    throw error;
  }

  // 3. Validate expiration
  const nowInSeconds = Math.floor(Date.now() / 1000);
  if (payload.exp && payload.exp < nowInSeconds) {
    const error = new Error('Google token has expired');
    error.code = 'TOKEN_EXPIRED';
    throw error;
  }

  // 4. Validate email presence & verification
  if (!payload.email) {
    const error = new Error('Google token payload is missing an email address');
    error.code = 'MISSING_EMAIL';
    throw error;
  }

  const emailVerified = Boolean(payload.email_verified);

  return {
    googleId: payload.sub,
    email: payload.email.trim().toLowerCase(),
    emailVerified,
    name: payload.name || payload.given_name || 'Google User',
    picture: payload.picture || null,
    givenName: payload.given_name || null,
    familyName: payload.family_name || null,
  };
}

module.exports = {
  getGoogleOAuthClient,
  resetGoogleOAuthClient,
  verifyGoogleIdToken,
};
