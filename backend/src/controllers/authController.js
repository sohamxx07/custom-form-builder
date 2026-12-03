const crypto = require('crypto');
const { User, UserUsage, Subscription, sequelize } = require('../models');
const generateToken = require('../utils/generateToken');
const { getOrCreateFreePlan } = require('../utils/subscriptionService');
const { verifyGoogleIdToken } = require('../utils/googleAuth');

const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        data: null,
        message: 'Name, email, and password are required',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        data: null,
        message: 'Password must be at least 6 characters long',
      });
    }

    if (password.length > 128) {
      return res.status(400).json({
        data: null,
        message: 'Password cannot exceed 128 characters',
      });
    }

    if (name.trim().length > 100) {
      return res.status(400).json({
        data: null,
        message: 'Name cannot exceed 100 characters',
      });
    }

    if (email.trim().length > 255) {
      return res.status(400).json({
        data: null,
        message: 'Email address cannot exceed 255 characters',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({ where: { email: normalizedEmail } });
    if (existingUser) {
      return res.status(400).json({
        data: null,
        message: 'A user with this email already exists',
      });
    }

    // Atomically create User, UserUsage, and Free Subscription in a single transaction
    const user = await sequelize.transaction(async (t) => {
      const newUser = await User.create(
        {
          name: name.trim(),
          email: normalizedEmail,
          password: password.trim(),
        },
        { transaction: t }
      );

      // Initialize usage baseline with 0 forms created and 0 active forms
      await UserUsage.create(
        {
          userId: newUser.id,
          lifetimeFormsCreated: 0,
          activeFormsCount: 0,
          lastFormCreatedAt: null,
        },
        { transaction: t }
      );

      // Ensure Free plan exists and assign active lifetime subscription
      const freePlan = await getOrCreateFreePlan(t);

      await Subscription.create(
        {
          userId: newUser.id,
          planId: freePlan.id,
          status: 'active',
          billingInterval: 'lifetime',
          currentPeriodStart: newUser.createdAt || new Date(),
          currentPeriodEnd: null,
          cancelAtPeriodEnd: false,
          isTestRecord: newUser.isTestRecord,
          gatewayMode: newUser.gatewayMode,
        },
        { transaction: t }
      );

      return newUser;
    });

    return res.status(201).json({
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      },
      message: 'User registered successfully',
    });
  } catch (error) {
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({
        data: null,
        message: error.errors[0]?.message || 'Validation failed',
      });
    }

    return res.status(500).json({
      data: null,
      message: 'An error occurred while registering the user',
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        data: null,
        message: 'Email and password are required',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({ where: { email: normalizedEmail } });
    if (!user) {
      return res.status(401).json({
        data: null,
        message: 'Invalid email or password',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        data: null,
        message: 'Invalid email or password',
      });
    }

    const token = generateToken(user.id);

    return res.status(200).json({
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role || 'user',
        },
        token,
      },
      message: 'Login successful',
    });
  } catch (error) {
    return res.status(500).json({
      data: null,
      message: 'An error occurred during login',
    });
  }
};

/**
 * POST /api/auth/google
 * Authenticates or registers a user via Google Identity Services ID token.
 */
const googleAuth = async (req, res) => {
  try {
    const { token, credential, idToken, password } = req.body || {};
    const rawToken = token || credential || idToken;

    if (!rawToken || typeof rawToken !== 'string') {
      return res.status(400).json({
        data: null,
        error: 'MISSING_TOKEN',
        message: 'Google ID token is required',
      });
    }

    // 1. Verify Google ID token via Google OAuth2Client
    let googlePayload;
    try {
      const clientOverride = req.app.get('googleAuthClient') || req.googleAuthClient || null;
      googlePayload = await verifyGoogleIdToken(rawToken, clientOverride);
    } catch (tokenErr) {
      const statusCode = tokenErr.code === 'MISSING_TOKEN' ? 400 : 401;
      return res.status(statusCode).json({
        data: null,
        error: tokenErr.code || 'INVALID_GOOGLE_TOKEN',
        message: tokenErr.message || 'Invalid or expired Google token',
      });
    }

    // 2. Enforce verified email requirement
    if (!googlePayload.emailVerified) {
      return res.status(400).json({
        data: null,
        error: 'UNVERIFIED_EMAIL',
        message: 'Google account email is not verified. Please verify your email with Google first.',
      });
    }

    const normalizedEmail = googlePayload.email.trim().toLowerCase();
    const googleId = googlePayload.googleId;

    // 3. Look up user by Google ID first
    let user = await User.findOne({ where: { googleId } });

    if (user) {
      // Existing Google user login
      if (googlePayload.picture && user.avatar !== googlePayload.picture) {
        user.avatar = googlePayload.picture;
        await user.save();
      }

      const authToken = generateToken(user.id);
      return res.status(200).json({
        data: {
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role || 'user',
            googleId: user.googleId,
            authProvider: user.authProvider || 'google',
            avatar: user.avatar,
          },
          token: authToken,
        },
        message: 'Google sign-in successful',
      });
    }

    // 4. If user not found by googleId, check if an account exists with this email
    const existingEmailUser = await User.findOne({ where: { email: normalizedEmail } });

    if (existingEmailUser) {
      // If the existing user already has a different Google ID, reject conflict
      if (existingEmailUser.googleId && existingEmailUser.googleId !== googleId) {
        return res.status(409).json({
          data: null,
          error: 'GOOGLE_ID_CONFLICT',
          message: 'This email is already associated with a different Google account.',
        });
      }

      // Existing email/password user:
      // Prevent automatic unverified linking
      const hasRealPassword =
        existingEmailUser.password &&
        !existingEmailUser.password.startsWith('$google_oauth$');

      if (hasRealPassword) {
        if (password) {
        // Safe explicit account linking: user provided their existing password to verify ownership
        const isMatch = await existingEmailUser.comparePassword(password);
        if (!isMatch) {
          return res.status(401).json({
            data: null,
            error: 'INVALID_PASSWORD',
            message: 'Incorrect password for existing account verification.',
          });
        }

        // Link Google ID securely
        existingEmailUser.googleId = googleId;
        existingEmailUser.authProvider = existingEmailUser.authProvider || 'google';
        if (googlePayload.picture && !existingEmailUser.avatar) {
          existingEmailUser.avatar = googlePayload.picture;
        }
        await existingEmailUser.save();

        const authToken = generateToken(existingEmailUser.id);
        return res.status(200).json({
          data: {
            user: {
              id: existingEmailUser.id,
              name: existingEmailUser.name,
              email: existingEmailUser.email,
              role: existingEmailUser.role || 'user',
              googleId: existingEmailUser.googleId,
              authProvider: existingEmailUser.authProvider,
              avatar: existingEmailUser.avatar,
            },
            token: authToken,
          },
          message: 'Account linked with Google and signed in successfully',
        });
      }

      // If no password provided, refuse automatic linking
      return res.status(409).json({
        data: null,
        error: 'ACCOUNT_EXISTS_WITH_PASSWORD',
        message: 'An account already exists with this email using password login. Please sign in with your email and password.',
        requiresPassword: true,
      });
    }
  }

    // 5. New Google user registration (atomically create User, UserUsage, Free Subscription)
    const disabledPassword = '$google_oauth$' + crypto.randomBytes(32).toString('hex');
    const newUser = await sequelize.transaction(async (t) => {
      const createdUser = await User.create(
        {
          name: googlePayload.name || 'Google User',
          email: normalizedEmail,
          password: disabledPassword,
          googleId,
          authProvider: 'google',
          avatar: googlePayload.picture,
        },
        { transaction: t }
      );

      // Initialize usage baseline with 0 forms created and 0 active forms
      await UserUsage.create(
        {
          userId: createdUser.id,
          lifetimeFormsCreated: 0,
          activeFormsCount: 0,
          lastFormCreatedAt: null,
        },
        { transaction: t }
      );

      // Assign active lifetime Free subscription
      const freePlan = await getOrCreateFreePlan(t);
      await Subscription.create(
        {
          userId: createdUser.id,
          planId: freePlan.id,
          status: 'active',
          billingInterval: 'lifetime',
          currentPeriodStart: new Date(),
          currentPeriodEnd: null,
          cancelAtPeriodEnd: false,
          isTestRecord: createdUser.isTestRecord,
          gatewayMode: createdUser.gatewayMode,
        },
        { transaction: t }
      );

      return createdUser;
    });

    const authToken = generateToken(newUser.id);
    return res.status(200).json({
      data: {
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          role: newUser.role || 'user',
          googleId: newUser.googleId,
          authProvider: newUser.authProvider,
          avatar: newUser.avatar,
        },
        token: authToken,
      },
      message: 'Google registration and sign-in successful',
    });
  } catch (error) {
    console.error('Error during Google authentication:', error);
    return res.status(500).json({
      data: null,
      error: 'INTERNAL_ERROR',
      message: 'An error occurred during Google authentication',
    });
  }
};

/**
 * GET /api/auth/me
 * Returns sanitized current authenticated user profile & authoritative role from DB.
 */
const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'name', 'email', 'role', 'authProvider', 'avatar', 'createdAt'],
    });
    if (!user) {
      return res.status(401).json({
        data: null,
        message: 'User account not found',
      });
    }
    return res.status(200).json({
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role || 'user',
        authProvider: user.authProvider || 'local',
        avatar: user.avatar || null,
        createdAt: user.createdAt,
      },
      message: 'Authenticated user profile retrieved',
    });
  } catch (error) {
    return res.status(500).json({
      data: null,
      message: 'Failed to retrieve current user profile',
    });
  }
};

module.exports = {
  register,
  login,
  googleAuth,
  getCurrentUser,
};
