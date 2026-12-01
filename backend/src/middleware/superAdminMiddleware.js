const { User } = require('../models');

/**
 * Authorization middleware ensuring the authenticated user is a verified database Super Admin.
 * Must always run AFTER authMiddleware. Never trusts client headers or cached frontend flags.
 */
const requireSuperAdmin = async (req, res, next) => {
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

    if (user.role !== 'superadmin') {
      return res.status(403).json({
        data: null,
        message: 'Forbidden: Super Admin privileges are required to access this resource.',
      });
    }

    req.adminUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    return next();
  } catch (error) {
    console.error('[SuperAdminAuth] Authorization check failed:', error.message);
    return res.status(500).json({
      data: null,
      message: 'Failed to verify administrator privileges.',
    });
  }
};

module.exports = requireSuperAdmin;
