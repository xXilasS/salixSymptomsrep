const Role = require('../models/Role');
const User = require('../models/User');

/**
 * Role-Based Access Control (RBAC) Service
 * Handles permissions, roles, and access control
 */
class RBACService {

  /**
   * Check if user has permission for a specific resource and action
   */
  async hasPermission(userId, resource, action, conditions = {}) {
    try {
      const user = await User.findById(userId).populate('role');
      
      if (!user || !user.role) {
        return false;
      }

      // Check if role has the permission
      return user.role.hasPermission(resource, action, conditions);
    } catch (error) {
      console.error('Permission check error:', error);
      return false;
    }
  }

  /**
   * Check multiple permissions at once
   */
  async hasPermissions(userId, permissions) {
    try {
      const results = {};
      
      for (const { resource, action, conditions } of permissions) {
        const key = `${resource}:${action}`;
        results[key] = await this.hasPermission(userId, resource, action, conditions);
      }
      
      return results;
    } catch (error) {
      console.error('Multiple permissions check error:', error);
      return {};
    }
  }

  /**
   * Get all permissions for a user
   */
  async getUserPermissions(userId) {
    try {
      const user = await User.findById(userId).populate('role');
      
      if (!user || !user.role) {
        return [];
      }

      return user.role.getAllPermissions();
    } catch (error) {
      console.error('Get user permissions error:', error);
      return [];
    }
  }

  /**
   * Get user's accessible resources
   */
  async getUserResources(userId) {
    try {
      const user = await User.findById(userId).populate('role');
      
      if (!user || !user.role) {
        return [];
      }

      return user.role.permissions.map(p => p.resource);
    } catch (error) {
      console.error('Get user resources error:', error);
      return [];
    }
  }

  /**
   * Get actions user can perform on a resource
   */
  async getUserResourceActions(userId, resource) {
    try {
      const user = await User.findById(userId).populate('role');
      
      if (!user || !user.role) {
        return [];
      }

      return user.role.getResourceActions(resource);
    } catch (error) {
      console.error('Get user resource actions error:', error);
      return [];
    }
  }

  /**
   * Create a new role
   */
  async createRole(roleData, createdBy) {
    try {
      const role = new Role({
        ...roleData,
        createdBy,
        updatedBy: createdBy
      });

      await role.save();
      return { success: true, role };
    } catch (error) {
      console.error('Create role error:', error);
      return { success: false, message: 'Failed to create role' };
    }
  }

  /**
   * Update a role
   */
  async updateRole(roleId, updateData, updatedBy) {
    try {
      const role = await Role.findByIdAndUpdate(
        roleId,
        { ...updateData, updatedBy },
        { new: true, runValidators: true }
      );

      if (!role) {
        return { success: false, message: 'Role not found' };
      }

      return { success: true, role };
    } catch (error) {
      console.error('Update role error:', error);
      return { success: false, message: 'Failed to update role' };
    }
  }

  /**
   * Delete a role
   */
  async deleteRole(roleId) {
    try {
      // Check if role is in use
      const usersWithRole = await User.countDocuments({ role: roleId });
      
      if (usersWithRole > 0) {
        return { 
          success: false, 
          message: `Cannot delete role. ${usersWithRole} users are assigned to this role.` 
        };
      }

      const role = await Role.findByIdAndDelete(roleId);
      
      if (!role) {
        return { success: false, message: 'Role not found' };
      }

      return { success: true, message: 'Role deleted successfully' };
    } catch (error) {
      console.error('Delete role error:', error);
      return { success: false, message: 'Failed to delete role' };
    }
  }

  /**
   * Get all roles for a tenant
   */
  async getTenantRoles(tenantId) {
    try {
      const roles = await Role.find({ 
        tenant: tenantId, 
        isActive: true 
      }).sort({ level: 1, name: 1 });

      return { success: true, roles };
    } catch (error) {
      console.error('Get tenant roles error:', error);
      return { success: false, message: 'Failed to get roles' };
    }
  }

  /**
   * Assign role to user
   */
  async assignRole(userId, roleId, assignedBy) {
    try {
      // Verify role exists and is active
      const role = await Role.findOne({ _id: roleId, isActive: true });
      
      if (!role) {
        return { success: false, message: 'Role not found or inactive' };
      }

      // Update user's role
      const user = await User.findByIdAndUpdate(
        userId,
        { 
          role: roleId,
          updatedBy: assignedBy,
          updatedAt: new Date()
        },
        { new: true }
      ).populate('role');

      if (!user) {
        return { success: false, message: 'User not found' };
      }

      return { success: true, user };
    } catch (error) {
      console.error('Assign role error:', error);
      return { success: false, message: 'Failed to assign role' };
    }
  }

  /**
   * Initialize default roles for a tenant
   */
  async initializeDefaultRoles(tenantId) {
    try {
      const roles = await Role.createDefaultRoles(tenantId);
      return { success: true, roles };
    } catch (error) {
      console.error('Initialize default roles error:', error);
      return { success: false, message: 'Failed to initialize default roles' };
    }
  }

  /**
   * Get role hierarchy for a tenant
   */
  async getRoleHierarchy(tenantId) {
    try {
      const roles = await Role.find({ 
        tenant: tenantId, 
        isActive: true 
      }).sort({ level: 1 });

      // Group by level
      const hierarchy = {};
      roles.forEach(role => {
        if (!hierarchy[role.level]) {
          hierarchy[role.level] = [];
        }
        hierarchy[role.level].push({
          id: role._id,
          name: role.name,
          displayName: role.displayName,
          description: role.description,
          type: role.type,
          permissionCount: role.permissions.length
        });
      });

      return { success: true, hierarchy };
    } catch (error) {
      console.error('Get role hierarchy error:', error);
      return { success: false, message: 'Failed to get role hierarchy' };
    }
  }

  /**
   * Check if user can perform action based on role level
   */
  async canPerformAction(userId, targetUserId, action) {
    try {
      const [user, targetUser] = await Promise.all([
        User.findById(userId).populate('role'),
        User.findById(targetUserId).populate('role')
      ]);

      if (!user || !user.role || !targetUser || !targetUser.role) {
        return false;
      }

      // Users can only perform actions on users with lower or equal role levels
      // Exception: users can always modify their own data
      if (userId === targetUserId) {
        return true;
      }

      return user.role.level <= targetUser.role.level;
    } catch (error) {
      console.error('Can perform action error:', error);
      return false;
    }
  }

  /**
   * Get permission summary for a role
   */
  async getRolePermissionSummary(roleId) {
    try {
      const role = await Role.findById(roleId);
      
      if (!role) {
        return { success: false, message: 'Role not found' };
      }

      const summary = {
        roleInfo: {
          name: role.name,
          displayName: role.displayName,
          level: role.level,
          type: role.type
        },
        permissions: role.permissions.map(p => ({
          resource: p.resource,
          actions: p.actions,
          hasConditions: Object.keys(p.conditions || {}).length > 0
        })),
        resourceCount: role.permissions.length,
        totalActions: role.permissions.reduce((sum, p) => sum + p.actions.length, 0)
      };

      return { success: true, summary };
    } catch (error) {
      console.error('Get role permission summary error:', error);
      return { success: false, message: 'Failed to get permission summary' };
    }
  }

  /**
   * Validate role permissions
   */
  validatePermissions(permissions) {
    const validResources = [
      'users', 'roles', 'permissions', 'sop-templates', 'sop-submissions', 
      'sop-forms', 'dashboard', 'reports', 'analytics', 'audit-logs',
      'tenant-settings', 'system-settings', 'integrations', 'mfa', 
      'security-events', 'access-logs', 'notifications', 'messages', 
      'announcements', 'files', 'documents', 'exports'
    ];

    const validActions = [
      'create', 'read', 'update', 'delete', 'execute', 'approve', 'export', 'import'
    ];

    const errors = [];

    permissions.forEach((permission, index) => {
      if (!validResources.includes(permission.resource)) {
        errors.push(`Invalid resource at index ${index}: ${permission.resource}`);
      }

      permission.actions.forEach(action => {
        if (!validActions.includes(action)) {
          errors.push(`Invalid action at index ${index}: ${action}`);
        }
      });
    });

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

module.exports = new RBACService();
