const rbacService = require('../services/rbac.service');
const Role = require('../models/Role');
const { logger } = require('../utils/logger');

// Simple response helpers
const sendSuccess = (res, data, message = 'Success') => {
  res.status(200).json({
    success: true,
    message,
    data
  });
};

const sendError = (res, message, statusCode = 500) => {
  res.status(statusCode).json({
    success: false,
    message
  });
};

/**
 * @desc    Get all roles for tenant
 * @route   GET /api/rbac/roles
 * @access  Private (Admin)
 */
exports.getRoles = async (req, res) => {
  try {
    const tenantId = req.user.tenant;
    const result = await rbacService.getTenantRoles(tenantId);

    if (result.success) {
      sendSuccess(res, result.roles, 'Roles retrieved successfully');
    } else {
      sendError(res, result.message, 400);
    }
  } catch (error) {
    logger.error('Get roles error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to get roles', 500);
  }
};

/**
 * @desc    Create new role
 * @route   POST /api/rbac/roles
 * @access  Private (Super Admin)
 */
exports.createRole = async (req, res) => {
  try {
    const { name, displayName, description, level, permissions } = req.body;
    const tenantId = req.user.tenant;
    const createdBy = req.user.id;

    // Validate required fields
    if (!name || !displayName || !level) {
      return sendError(res, 'Name, display name, and level are required', 400);
    }

    // Validate permissions
    if (permissions && permissions.length > 0) {
      const validation = rbacService.validatePermissions(permissions);
      if (!validation.isValid) {
        return sendError(res, `Invalid permissions: ${validation.errors.join(', ')}`, 400);
      }
    }

    const roleData = {
      name,
      displayName,
      description,
      level,
      permissions: permissions || [],
      tenant: tenantId,
      type: 'custom'
    };

    const result = await rbacService.createRole(roleData, createdBy);

    if (result.success) {
      sendSuccess(res, result.role, 'Role created successfully');
    } else {
      sendError(res, result.message, 400);
    }
  } catch (error) {
    logger.error('Create role error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to create role', 500);
  }
};

/**
 * @desc    Update role
 * @route   PUT /api/rbac/roles/:roleId
 * @access  Private (Super Admin)
 */
exports.updateRole = async (req, res) => {
  try {
    const { roleId } = req.params;
    const { displayName, description, level, permissions } = req.body;
    const updatedBy = req.user.id;

    // Validate permissions if provided
    if (permissions && permissions.length > 0) {
      const validation = rbacService.validatePermissions(permissions);
      if (!validation.isValid) {
        return sendError(res, `Invalid permissions: ${validation.errors.join(', ')}`, 400);
      }
    }

    const updateData = {};
    if (displayName) updateData.displayName = displayName;
    if (description) updateData.description = description;
    if (level) updateData.level = level;
    if (permissions) updateData.permissions = permissions;

    const result = await rbacService.updateRole(roleId, updateData, updatedBy);

    if (result.success) {
      sendSuccess(res, result.role, 'Role updated successfully');
    } else {
      sendError(res, result.message, 400);
    }
  } catch (error) {
    logger.error('Update role error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to update role', 500);
  }
};

/**
 * @desc    Delete role
 * @route   DELETE /api/rbac/roles/:roleId
 * @access  Private (Super Admin)
 */
exports.deleteRole = async (req, res) => {
  try {
    const { roleId } = req.params;

    const result = await rbacService.deleteRole(roleId);

    if (result.success) {
      sendSuccess(res, null, result.message);
    } else {
      sendError(res, result.message, 400);
    }
  } catch (error) {
    logger.error('Delete role error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to delete role', 500);
  }
};

/**
 * @desc    Get role hierarchy
 * @route   GET /api/rbac/hierarchy
 * @access  Private (Admin)
 */
exports.getRoleHierarchy = async (req, res) => {
  try {
    const tenantId = req.user.tenant;
    const result = await rbacService.getRoleHierarchy(tenantId);

    if (result.success) {
      sendSuccess(res, result.hierarchy, 'Role hierarchy retrieved successfully');
    } else {
      sendError(res, result.message, 400);
    }
  } catch (error) {
    logger.error('Get role hierarchy error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to get role hierarchy', 500);
  }
};

/**
 * @desc    Assign role to user
 * @route   POST /api/rbac/assign-role
 * @access  Private (Admin)
 */
exports.assignRole = async (req, res) => {
  try {
    const { userId, roleId } = req.body;
    const assignedBy = req.user.id;

    if (!userId || !roleId) {
      return sendError(res, 'User ID and Role ID are required', 400);
    }

    const result = await rbacService.assignRole(userId, roleId, assignedBy);

    if (result.success) {
      sendSuccess(res, result.user, 'Role assigned successfully');
    } else {
      sendError(res, result.message, 400);
    }
  } catch (error) {
    logger.error('Assign role error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to assign role', 500);
  }
};

/**
 * @desc    Get user permissions
 * @route   GET /api/rbac/user-permissions/:userId
 * @access  Private
 */
exports.getUserPermissions = async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Users can only view their own permissions unless they have admin rights
    if (userId !== req.user.id) {
      const hasPermission = await rbacService.hasPermission(req.user.id, 'users', 'read');
      if (!hasPermission) {
        return sendError(res, 'Access denied', 403);
      }
    }

    const permissions = await rbacService.getUserPermissions(userId);
    const resources = await rbacService.getUserResources(userId);

    sendSuccess(res, { permissions, resources }, 'User permissions retrieved successfully');
  } catch (error) {
    logger.error('Get user permissions error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to get user permissions', 500);
  }
};

/**
 * @desc    Check user permission
 * @route   POST /api/rbac/check-permission
 * @access  Private
 */
exports.checkPermission = async (req, res) => {
  try {
    const { resource, action, conditions = {} } = req.body;
    const userId = req.user.id;

    if (!resource || !action) {
      return sendError(res, 'Resource and action are required', 400);
    }

    const hasPermission = await rbacService.hasPermission(userId, resource, action, conditions);

    sendSuccess(res, { hasPermission, resource, action }, 'Permission check completed');
  } catch (error) {
    logger.error('Check permission error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to check permission', 500);
  }
};

/**
 * @desc    Get role permission summary
 * @route   GET /api/rbac/roles/:roleId/permissions
 * @access  Private (Admin)
 */
exports.getRolePermissions = async (req, res) => {
  try {
    const { roleId } = req.params;

    const result = await rbacService.getRolePermissionSummary(roleId);

    if (result.success) {
      sendSuccess(res, result.summary, 'Role permissions retrieved successfully');
    } else {
      sendError(res, result.message, 400);
    }
  } catch (error) {
    logger.error('Get role permissions error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to get role permissions', 500);
  }
};

/**
 * @desc    Initialize default roles for tenant
 * @route   POST /api/rbac/initialize-defaults
 * @access  Private (Super Admin)
 */
exports.initializeDefaultRoles = async (req, res) => {
  try {
    const tenantId = req.user.tenant;

    const result = await rbacService.initializeDefaultRoles(tenantId);

    if (result.success) {
      sendSuccess(res, result.roles, 'Default roles initialized successfully');
    } else {
      sendError(res, result.message, 400);
    }
  } catch (error) {
    logger.error('Initialize default roles error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to initialize default roles', 500);
  }
};

/**
 * @desc    Get available resources and actions
 * @route   GET /api/rbac/resources
 * @access  Private (Admin)
 */
exports.getAvailableResources = async (req, res) => {
  try {
    const resources = {
      'users': {
        description: 'User management',
        actions: ['create', 'read', 'update', 'delete']
      },
      'roles': {
        description: 'Role management',
        actions: ['create', 'read', 'update', 'delete']
      },
      'permissions': {
        description: 'Permission management',
        actions: ['create', 'read', 'update', 'delete']
      },
      'sop-templates': {
        description: 'SOP template management',
        actions: ['create', 'read', 'update', 'delete', 'approve']
      },
      'sop-submissions': {
        description: 'SOP submission management',
        actions: ['create', 'read', 'update', 'delete', 'approve']
      },
      'sop-forms': {
        description: 'SOP form management',
        actions: ['create', 'read', 'update', 'delete']
      },
      'dashboard': {
        description: 'Dashboard access',
        actions: ['read']
      },
      'reports': {
        description: 'Report management',
        actions: ['create', 'read', 'export']
      },
      'analytics': {
        description: 'Analytics access',
        actions: ['read']
      },
      'audit-logs': {
        description: 'Audit log access',
        actions: ['read', 'export']
      },
      'tenant-settings': {
        description: 'Tenant settings management',
        actions: ['read', 'update']
      },
      'system-settings': {
        description: 'System settings management',
        actions: ['read', 'update']
      },
      'integrations': {
        description: 'Integration management',
        actions: ['create', 'read', 'update', 'delete']
      },
      'mfa': {
        description: 'Multi-factor authentication',
        actions: ['read', 'update']
      },
      'security-events': {
        description: 'Security event monitoring',
        actions: ['read']
      },
      'access-logs': {
        description: 'Access log monitoring',
        actions: ['read']
      },
      'notifications': {
        description: 'Notification management',
        actions: ['create', 'read', 'update', 'delete']
      },
      'messages': {
        description: 'Message management',
        actions: ['create', 'read', 'update', 'delete']
      },
      'announcements': {
        description: 'Announcement management',
        actions: ['create', 'read', 'update', 'delete']
      },
      'files': {
        description: 'File management',
        actions: ['create', 'read', 'update', 'delete']
      },
      'documents': {
        description: 'Document management',
        actions: ['create', 'read', 'update', 'delete']
      },
      'exports': {
        description: 'Data export',
        actions: ['create', 'read']
      }
    };

    sendSuccess(res, resources, 'Available resources retrieved successfully');
  } catch (error) {
    logger.error('Get available resources error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to get available resources', 500);
  }
};
