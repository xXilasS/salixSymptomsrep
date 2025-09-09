const mongoose = require('mongoose');

/**
 * Role Model for RBAC (Role-Based Access Control)
 * Defines roles and their associated permissions
 */
const roleSchema = new mongoose.Schema({
  // Basic role information
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    maxlength: 50
  },
  
  displayName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  
  description: {
    type: String,
    maxlength: 500
  },

  // Tenant reference for multi-tenant support
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant',
    required: true
  },

  // Role hierarchy and type
  level: {
    type: Number,
    required: true,
    min: 1,
    max: 10,
    default: 5
  },
  
  type: {
    type: String,
    enum: ['system', 'tenant', 'custom'],
    default: 'custom'
  },

  // Role status
  isActive: {
    type: Boolean,
    default: true
  },
  
  isDefault: {
    type: Boolean,
    default: false
  },

  // Permissions array
  permissions: [{
    resource: {
      type: String,
      required: true,
      enum: [
        // User Management
        'users', 'roles', 'permissions',
        
        // SOP Management
        'sop-templates', 'sop-submissions', 'sop-forms',
        
        // Data & Analytics
        'dashboard', 'reports', 'analytics', 'audit-logs',
        
        // System Administration
        'tenant-settings', 'system-settings', 'integrations',
        
        // Security
        'mfa', 'security-events', 'access-logs',
        
        // Notifications & Communication
        'notifications', 'messages', 'announcements',
        
        // File Management
        'files', 'documents', 'exports'
      ]
    },
    actions: [{
      type: String,
      enum: ['create', 'read', 'update', 'delete', 'execute', 'approve', 'export', 'import']
    }],
    conditions: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  }],

  // Inherited roles (role hierarchy)
  inheritsFrom: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Role'
  }],

  // Role restrictions
  restrictions: {
    maxUsers: {
      type: Number,
      default: null // null = unlimited
    },
    ipWhitelist: [String],
    timeRestrictions: {
      allowedHours: {
        start: { type: String, default: '00:00' },
        end: { type: String, default: '23:59' }
      },
      allowedDays: [{
        type: String,
        enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
      }],
      timezone: { type: String, default: 'UTC' }
    },
    sessionTimeout: {
      type: Number,
      default: 480 // minutes
    }
  },

  // Audit information
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  },
  
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for performance
roleSchema.index({ tenant: 1, name: 1 }, { unique: true });
roleSchema.index({ tenant: 1, displayName: 1 });
roleSchema.index({ tenant: 1, isActive: 1 });
roleSchema.index({ level: 1 });
roleSchema.index({ type: 1 });

// Update timestamp on save
roleSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Methods
roleSchema.methods.hasPermission = function(resource, action, conditions = {}) {
  // Check direct permissions
  const permission = this.permissions.find(p => p.resource === resource);
  
  if (!permission) {
    return false;
  }
  
  // Check if action is allowed
  if (!permission.actions.includes(action)) {
    return false;
  }
  
  // Check conditions (simplified - can be expanded)
  if (permission.conditions && Object.keys(permission.conditions).length > 0) {
    // Implement condition checking logic here
    // For now, return true if conditions exist
    return true;
  }
  
  return true;
};

roleSchema.methods.getAllPermissions = function() {
  // Get all permissions including inherited ones
  let allPermissions = [...this.permissions];
  
  // Add inherited permissions (simplified - would need population in real implementation)
  // This would require recursive permission resolution
  
  return allPermissions;
};

roleSchema.methods.canAccessResource = function(resource) {
  return this.permissions.some(p => p.resource === resource);
};

roleSchema.methods.getResourceActions = function(resource) {
  const permission = this.permissions.find(p => p.resource === resource);
  return permission ? permission.actions : [];
};

// Static methods
roleSchema.statics.getSystemRoles = function() {
  return this.find({ type: 'system', isActive: true });
};

roleSchema.statics.getTenantRoles = function(tenantId) {
  return this.find({ 
    tenant: tenantId, 
    type: { $in: ['tenant', 'custom'] }, 
    isActive: true 
  });
};

roleSchema.statics.createDefaultRoles = async function(tenantId) {
  const defaultRoles = [
    {
      name: 'super_admin',
      displayName: 'Super Administrator',
      description: 'Full system access with all permissions',
      tenant: tenantId,
      level: 1,
      type: 'system',
      isDefault: true,
      permissions: [
        { resource: 'users', actions: ['create', 'read', 'update', 'delete'] },
        { resource: 'roles', actions: ['create', 'read', 'update', 'delete'] },
        { resource: 'permissions', actions: ['create', 'read', 'update', 'delete'] },
        { resource: 'sop-templates', actions: ['create', 'read', 'update', 'delete', 'approve'] },
        { resource: 'sop-submissions', actions: ['create', 'read', 'update', 'delete', 'approve'] },
        { resource: 'dashboard', actions: ['read'] },
        { resource: 'reports', actions: ['create', 'read', 'export'] },
        { resource: 'analytics', actions: ['read'] },
        { resource: 'audit-logs', actions: ['read', 'export'] },
        { resource: 'tenant-settings', actions: ['read', 'update'] },
        { resource: 'system-settings', actions: ['read', 'update'] },
        { resource: 'mfa', actions: ['read', 'update'] },
        { resource: 'security-events', actions: ['read'] },
        { resource: 'notifications', actions: ['create', 'read', 'update', 'delete'] }
      ]
    },
    {
      name: 'admin',
      displayName: 'Administrator',
      description: 'Administrative access with most permissions',
      tenant: tenantId,
      level: 2,
      type: 'tenant',
      isDefault: true,
      permissions: [
        { resource: 'users', actions: ['create', 'read', 'update'] },
        { resource: 'roles', actions: ['read'] },
        { resource: 'sop-templates', actions: ['create', 'read', 'update', 'approve'] },
        { resource: 'sop-submissions', actions: ['create', 'read', 'update', 'approve'] },
        { resource: 'dashboard', actions: ['read'] },
        { resource: 'reports', actions: ['create', 'read', 'export'] },
        { resource: 'analytics', actions: ['read'] },
        { resource: 'audit-logs', actions: ['read'] },
        { resource: 'tenant-settings', actions: ['read', 'update'] },
        { resource: 'notifications', actions: ['create', 'read', 'update'] }
      ]
    },
    {
      name: 'manager',
      displayName: 'Manager',
      description: 'Management access with approval permissions',
      tenant: tenantId,
      level: 3,
      type: 'tenant',
      isDefault: true,
      permissions: [
        { resource: 'users', actions: ['read'] },
        { resource: 'sop-templates', actions: ['read', 'approve'] },
        { resource: 'sop-submissions', actions: ['create', 'read', 'update', 'approve'] },
        { resource: 'dashboard', actions: ['read'] },
        { resource: 'reports', actions: ['read', 'export'] },
        { resource: 'analytics', actions: ['read'] },
        { resource: 'notifications', actions: ['read'] }
      ]
    },
    {
      name: 'supervisor',
      displayName: 'Supervisor',
      description: 'Supervisory access with limited approval permissions',
      tenant: tenantId,
      level: 4,
      type: 'tenant',
      isDefault: true,
      permissions: [
        { resource: 'sop-submissions', actions: ['create', 'read', 'update'] },
        { resource: 'dashboard', actions: ['read'] },
        { resource: 'reports', actions: ['read'] },
        { resource: 'notifications', actions: ['read'] }
      ]
    },
    {
      name: 'user',
      displayName: 'Standard User',
      description: 'Basic user access for SOP operations',
      tenant: tenantId,
      level: 5,
      type: 'tenant',
      isDefault: true,
      permissions: [
        { resource: 'sop-submissions', actions: ['create', 'read'] },
        { resource: 'dashboard', actions: ['read'] },
        { resource: 'notifications', actions: ['read'] }
      ]
    },
    {
      name: 'viewer',
      displayName: 'Viewer',
      description: 'Read-only access to SOP data',
      tenant: tenantId,
      level: 6,
      type: 'tenant',
      isDefault: true,
      permissions: [
        { resource: 'sop-submissions', actions: ['read'] },
        { resource: 'dashboard', actions: ['read'] }
      ]
    }
  ];

  const createdRoles = [];
  for (const roleData of defaultRoles) {
    const existingRole = await this.findOne({ 
      name: roleData.name, 
      tenant: tenantId 
    });
    
    if (!existingRole) {
      const role = new this(roleData);
      await role.save();
      createdRoles.push(role);
    }
  }

  return createdRoles;
};

module.exports = mongoose.model('Role', roleSchema);
