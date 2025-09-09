const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect routes
exports.protect = async(req, res, next) => {
  console.log('🛡️ Protect middleware called for:', req.method, req.originalUrl);
  let token;

  // Check if token exists in cookies or headers
  if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  // Check if token exists
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route (no token)'
    });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Handle development and test environments
    if (process.env.NODE_ENV !== 'production') {
      if (decoded.id === 'dev-admin-id') {
        req.user = {
          _id: 'dev-admin-id',
          name: 'Admin User',
          email: 'admin@salix.com',
          role: 'admin',
          legacyRole: 'admin'
        };
        next();
        return;
      }

      // Handle test tokens for security testing
      if (decoded.id && decoded.id.startsWith('test-')) {
        req.user = {
          _id: decoded.id,
          name: `Test ${decoded.role} User`,
          email: `test-${decoded.role}@example.com`,
          role: decoded.role || 'qa',
          legacyRole: decoded.legacyRole || decoded.role || 'qa',
          tenant: decoded.tenant || 'test-tenant',
          isActive: true
        };
        next();
        return;
      }
    }

    // Get user from token (normal database lookup)
    req.user = await User.findById(decoded.id).populate('role').select('-password');
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if user is active
    if (!req.user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'User account is inactive'
      });
    }
    next();
  } catch (error) {
    // Check if it's a JWT error or database error
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route (invalid token)'
      });
    }

    // Database or other server errors
    console.error('Auth middleware error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during authentication'
    });
  }
};

// Grant access to specific roles
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route'
      });
    }

    // Check if user has a role (prioritize RBAC role over legacy role)
    let userRoleName = null;

    // If role is populated (object), get the name - PRIORITY 1
    if (req.user.role && typeof req.user.role === 'object' && req.user.role.name) {
      userRoleName = req.user.role.name;
    }
    // Use legacy role as fallback - PRIORITY 2
    else if (req.user.legacyRole) {
      userRoleName = req.user.legacyRole;
    }
    // If role is ObjectId string, we can't determine the role name without populating - PRIORITY 3
    else if (req.user.role && typeof req.user.role === 'string') {
      userRoleName = req.user.role;
    }



    if (!userRoleName) {
      return res.status(403).json({
        success: false,
        message: 'User has no role assigned'
      });
    }

    // Make role comparison case-insensitive
    const userRoleLower = userRoleName.toLowerCase();
    const allowedRoles = roles.map(role => role.toLowerCase());

    if (!allowedRoles.includes(userRoleLower)) {
      return res.status(403).json({
        success: false,
        message: `User role ${userRoleName} is not authorized to access this route`
      });
    }
    next();
  };
};

// Check if user is owner or admin
exports.checkOwnership = (model) => {
  return async(req, res, next) => {
    try {
      // Get the resource
      const resource = await model.findById(req.params.id);

      if (!resource) {
        return res.status(404).json({
          success: false,
          message: `Resource not found with id of ${req.params.id}`
        });
      }

      // Check if user is admin or owner (check both RBAC role and legacy role)
      const userRole = req.user.role || req.user.legacyRole;
      const isAdmin = userRole && userRole.toString().toLowerCase() === 'admin';

      if (isAdmin ||
          (resource.submittedBy && resource.submittedBy.toString() === req.user._id.toString()) ||
          (resource.createdBy && resource.createdBy.toString() === req.user._id.toString())) {
        next();
      } else {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to access this resource'
        });
      }
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Server Error',
        error: error.message
      });
    }
  };
};
