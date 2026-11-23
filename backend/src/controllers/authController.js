const { User, UserUsage, Subscription, sequelize } = require('../models');
const generateToken = require('../utils/generateToken');
const { getOrCreateFreePlan } = require('../utils/subscriptionService');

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

module.exports = {
  register,
  login,
};
