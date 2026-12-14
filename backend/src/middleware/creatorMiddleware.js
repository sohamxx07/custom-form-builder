const { User } = require('../models');

/**
 * Authorization middleware ensuring the authenticated user is a verified database Creator (`role === 'user'`).
 * Must always run AFTER authMiddleware. Strictly rejects `superadmin` and any non-'user' role with HTTP 403.
 */
const requireCreator = async (req, res, next) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        data: null,
        message: 'Access denied. Authentication required.',
      });
    }

    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'name', 'email', 'role'],
    });

    if (!user) {
      return res.status(401).json({
        data: null,
        message: 'Invalid authentication session.',
      });
    }

    if (user.role !== 'user') {
      return res.status(403).json({
        data: null,
        message: 'Forbidden: Creator workspace privileges are required to access this resource.',
      });
    }

    req.creatorUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    return next();
  } catch (error) {
    console.error('[CreatorAuth] Authorization check failed:', error.message);
    return res.status(500).json({
      data: null,
      message: 'Failed to verify creator privileges.',
    });
  }
};

module.exports = requireCreator;
