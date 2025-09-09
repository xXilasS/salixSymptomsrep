const rbacService = require('../services/rbac.service');

/**
 * RBAC Middleware for protecting routes with role-based permissions
 */

/**
 * Check if user has permission for specific resource and action
 */
const requirePermission = (resource, action, conditions = {}) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const hasPermission = await rbacService.hasPermission(
        req.user.id,
        resource,
        action,
        conditions
      );

      if (!hasPermission) {
        return res.status(403).json({
          success: false,
          message: `Access denied. Required permission: ${action} on ${resource}`,
          required: { resource, action }
        });
      }

      next();
    } catch (error) {
      console.error('Permission check middleware error:', error);
      res.status(500).json({
        success: false,
        message: 'Permission check failed'
      });
    }
  };
};

/**
 * Check if user has any of the specified permissions
 */
const requireAnyPermission = (permissions) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      let hasAnyPermission = false;

      for (const { resource, action, conditions = {} } of permissions) {
        const hasPermission = await rbacService.hasPermission(
          req.user.id,
          resource,
          action,
          conditions
        );

        if (hasPermission) {
          hasAnyPermission = true;
          break;
        }
      }

      if (!hasAnyPermission) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Insufficient permissions.',
          required: permissions
        });
      }

      next();
    } catch (error) {
      console.error('Any permission check middleware error:', error);
      res.status(500).json({
        success: false,
        message: 'Permission check failed'
      });
    }
  };
};

/**
 * Check if user has all specified permissions
 */
const requireAllPermissions = (permissions) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const permissionResults = await rbacService.hasPermissions(
        req.user.id,
        permissions
      );

      const missingPermissions = permissions.filter(({ resource, action }) => {
        const key = `${resource}:${action}`;
        return !permissionResults[key];
      });

      if (missingPermissions.length > 0) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Missing required permissions.',
          missing: missingPermissions
        });
      }

      next();
    } catch (error) {
      console.error('All permissions check middleware error:', error);
      res.status(500).json({
        success: false,
        message: 'Permission check failed'
      });
    }
  };
};

/**
 * Check if user can access specific resource
 */
const requireResourceAccess = (resource) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const userResources = await rbacService.getUserResources(req.user.id);

      if (!userResources.includes(resource)) {
        return res.status(403).json({
          success: false,
          message: `Access denied. No access to resource: ${resource}`
        });
      }

      next();
    } catch (error) {
      console.error('Resource access middleware error:', error);
      res.status(500).json({
        success: false,
        message: 'Resource access check failed'
      });
    }
  };
};

/**
 * Check if user has minimum role level
 */
const requireMinimumLevel = (minimumLevel) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const User = require('../models/User');
      const user = await User.findById(req.user.id).populate('role');

      if (!user || !user.role) {
        return res.status(403).json({
          success: false,
          message: 'No role assigned'
        });
      }

      if (user.role.level > minimumLevel) {
        return res.status(403).json({
          success: false,
          message: `Access denied. Minimum role level required: ${minimumLevel}`,
          userLevel: user.role.level
        });
      }

      next();
    } catch (error) {
      console.error('Minimum level middleware error:', error);
      res.status(500).json({
        success: false,
        message: 'Role level check failed'
      });
    }
  };
};

/**
 * Check if user can perform action on target user
 */
const requireUserActionPermission = (action = 'update') => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const targetUserId = req.params.userId || req.params.id || req.body.userId;

      if (!targetUserId) {
        return res.status(400).json({
          success: false,
          message: 'Target user ID required'
        });
      }

      const canPerform = await rbacService.canPerformAction(
        req.user.id,
        targetUserId,
        action
      );

      if (!canPerform) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Cannot perform action on this user.'
        });
      }

      next();
    } catch (error) {
      console.error('User action permission middleware error:', error);
      res.status(500).json({
        success: false,
        message: 'User action permission check failed'
      });
    }
  };
};

/**
 * Attach user permissions to request object
 */
const attachUserPermissions = async (req, res, next) => {
  try {
    if (req.user) {
      req.userPermissions = await rbacService.getUserPermissions(req.user.id);
      req.userResources = await rbacService.getUserResources(req.user.id);
    }
    next();
  } catch (error) {
    console.error('Attach permissions middleware error:', error);
    // Don't fail the request, just continue without permissions
    next();
  }
};

/**
 * Common permission combinations for convenience
 */
const permissions = {
  // User management
  manageUsers: requirePermission('users', 'update'),
  createUsers: requirePermission('users', 'create'),
  deleteUsers: requirePermission('users', 'delete'),
  viewUsers: requirePermission('users', 'read'),

  // Role management
  manageRoles: requirePermission('roles', 'update'),
  createRoles: requirePermission('roles', 'create'),
  deleteRoles: requirePermission('roles', 'delete'),
  viewRoles: requirePermission('roles', 'read'),

  // SOP management
  manageSOP: requirePermission('sop-templates', 'update'),
  createSOP: requirePermission('sop-templates', 'create'),
  approveSOP: requirePermission('sop-templates', 'approve'),
  viewSOP: requirePermission('sop-templates', 'read'),

  // Submissions
  manageSubmissions: requirePermission('sop-submissions', 'update'),
  createSubmissions: requirePermission('sop-submissions', 'create'),
  approveSubmissions: requirePermission('sop-submissions', 'approve'),
  viewSubmissions: requirePermission('sop-submissions', 'read'),

  // Analytics and reports
  viewAnalytics: requirePermission('analytics', 'read'),
  createReports: requirePermission('reports', 'create'),
  exportReports: requirePermission('reports', 'export'),

  // System administration
  manageSystem: requirePermission('system-settings', 'update'),
  manageTenant: requirePermission('tenant-settings', 'update'),
  viewAuditLogs: requirePermission('audit-logs', 'read'),

  // Security
  manageMFA: requirePermission('mfa', 'update'),
  viewSecurityEvents: requirePermission('security-events', 'read'),

  // Admin levels
  superAdmin: requireMinimumLevel(1),
  admin: requireMinimumLevel(2),
  manager: requireMinimumLevel(3),
  supervisor: requireMinimumLevel(4)
};

module.exports = {
  requirePermission,
  requireAnyPermission,
  requireAllPermissions,
  requireResourceAccess,
  requireMinimumLevel,
  requireUserActionPermission,
  attachUserPermissions,
  permissions
};
