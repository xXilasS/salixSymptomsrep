const { AbilityBuilder, Ability } = require('@casl/ability');
const { logSecurityEvent } = require('../utils/logger');

// Define all possible actions
const ACTIONS = {
  // CRUD operations
  CREATE: 'create',
  READ: 'read',
  UPDATE: 'update',
  DELETE: 'delete',
  
  // SOP-specific actions
  SUBMIT: 'submit',
  APPROVE: 'approve',
  REJECT: 'reject',
  REVIEW: 'review',
  
  // Administrative actions
  MANAGE: 'manage',
  EXPORT: 'export',
  AUDIT: 'audit',
  
  // System actions
  CONFIGURE: 'configure',
  BACKUP: 'backup'
};

// Define all possible subjects (resources)
const SUBJECTS = {
  // Core entities
  USER: 'User',
  SOP_TEMPLATE: 'SOPTemplate',
  SOP_SUBMISSION: 'SOPSubmission',
  
  // Files and documents
  FILE: 'File',
  DOCUMENT: 'Document',
  
  // Reports and analytics
  REPORT: 'Report',
  ANALYTICS: 'Analytics',
  
  // System resources
  SYSTEM: 'System',
  AUDIT_LOG: 'AuditLog',
  
  // Special subjects
  ALL: 'all'
};

// Role definitions with hierarchical permissions
const ROLE_PERMISSIONS = {
  // Quality Assurance - Basic SOP operations
  qa: (user) => {
    const { can, cannot, build } = new AbilityBuilder(Ability);
    
    // SOP Template permissions
    can(ACTIONS.READ, SUBJECTS.SOP_TEMPLATE);
    can(ACTIONS.CREATE, SUBJECTS.SOP_SUBMISSION);
    can(ACTIONS.READ, SUBJECTS.SOP_SUBMISSION, { createdBy: user.id });
    can(ACTIONS.UPDATE, SUBJECTS.SOP_SUBMISSION, { 
      createdBy: user.id, 
      status: { $in: ['draft', 'pending'] } 
    });
    
    // File permissions
    can(ACTIONS.CREATE, SUBJECTS.FILE);
    can(ACTIONS.READ, SUBJECTS.FILE, { uploadedBy: user.id });
    
    // Basic reporting
    can(ACTIONS.READ, SUBJECTS.REPORT, { scope: 'personal' });
    
    // Cannot delete or manage system resources
    cannot(ACTIONS.DELETE, SUBJECTS.ALL);
    cannot(ACTIONS.MANAGE, SUBJECTS.SYSTEM);
    
    return build();
  },

  // Supervisor - Enhanced SOP management
  supervisor: (user) => {
    const { can, cannot, build } = new AbilityBuilder(Ability);
    
    // Inherit QA permissions
    const qaAbility = ROLE_PERMISSIONS.qa(user);
    can(qaAbility.rules);
    
    // Enhanced SOP permissions
    can(ACTIONS.READ, SUBJECTS.SOP_SUBMISSION); // Can read all submissions
    can(ACTIONS.REVIEW, SUBJECTS.SOP_SUBMISSION);
    can(ACTIONS.APPROVE, SUBJECTS.SOP_SUBMISSION, { status: 'pending' });
    can(ACTIONS.REJECT, SUBJECTS.SOP_SUBMISSION, { status: 'pending' });
    
    // Template management
    can(ACTIONS.CREATE, SUBJECTS.SOP_TEMPLATE);
    can(ACTIONS.UPDATE, SUBJECTS.SOP_TEMPLATE, { createdBy: user.id });
    
    // Enhanced reporting
    can(ACTIONS.READ, SUBJECTS.REPORT, { scope: { $in: ['personal', 'department'] } });
    can(ACTIONS.EXPORT, SUBJECTS.REPORT, { scope: 'department' });
    
    // User management (limited)
    can(ACTIONS.READ, SUBJECTS.USER, { role: 'qa' });
    can(ACTIONS.UPDATE, SUBJECTS.USER, { role: 'qa', department: user.department });
    
    return build();
  },

  // Manager - Department-wide management
  manager: (user) => {
    const { can, cannot, build } = new AbilityBuilder(Ability);
    
    // Inherit supervisor permissions
    const supervisorAbility = ROLE_PERMISSIONS.supervisor(user);
    can(supervisorAbility.rules);
    
    // Full SOP management
    can(ACTIONS.MANAGE, SUBJECTS.SOP_TEMPLATE);
    can(ACTIONS.MANAGE, SUBJECTS.SOP_SUBMISSION);
    can(ACTIONS.DELETE, SUBJECTS.SOP_SUBMISSION, { status: 'draft' });
    
    // User management
    can(ACTIONS.CREATE, SUBJECTS.USER, { role: { $in: ['qa', 'supervisor'] } });
    can(ACTIONS.UPDATE, SUBJECTS.USER, { department: user.department });
    can(ACTIONS.DELETE, SUBJECTS.USER, { 
      role: { $in: ['qa', 'supervisor'] }, 
      department: user.department 
    });
    
    // Advanced reporting and analytics
    can(ACTIONS.READ, SUBJECTS.ANALYTICS, { scope: 'department' });
    can(ACTIONS.EXPORT, SUBJECTS.REPORT);
    
    // Audit access (read-only)
    can(ACTIONS.READ, SUBJECTS.AUDIT_LOG, { department: user.department });
    
    return build();
  },

  // Admin - System-wide administration
  admin: (user) => {
    const { can, cannot, build } = new AbilityBuilder(Ability);
    
    // Full system access
    can(ACTIONS.MANAGE, SUBJECTS.ALL);
    
    // Specific restrictions for safety
    cannot(ACTIONS.DELETE, SUBJECTS.AUDIT_LOG); // Audit logs are immutable
    cannot(ACTIONS.UPDATE, SUBJECTS.AUDIT_LOG);
    
    return build();
  },

  // System - For automated processes
  system: (user) => {
    const { can, build } = new AbilityBuilder(Ability);
    
    // System processes can do everything
    can(ACTIONS.MANAGE, SUBJECTS.ALL);
    
    return build();
  }
};

// Create ability for user
function createAbilityFor(user) {
  if (!user || !user.role) {
    throw new Error('User role is required for permission check');
  }

  const rolePermissions = ROLE_PERMISSIONS[user.role];
  if (!rolePermissions) {
    throw new Error(`Unknown role: ${user.role}`);
  }

  return rolePermissions(user);
}

// Middleware to check permissions
function requirePermission(action, subject, conditions = {}) {
  return (req, res, next) => {
    try {
      if (!req.user) {
        logSecurityEvent('unauthorized_access_attempt', {
          ip: req.ip,
          userAgent: req.get('User-Agent'),
          path: req.path,
          method: req.method
        });
        
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const ability = createAbilityFor(req.user);
      
      // Resolve dynamic conditions
      const resolvedConditions = typeof conditions === 'function' 
        ? conditions(req) 
        : conditions;

      if (ability.can(action, subject, resolvedConditions)) {
        next();
      } else {
        logSecurityEvent('permission_denied', {
          userId: req.user.id,
          userRole: req.user.role,
          action,
          subject,
          conditions: resolvedConditions,
          ip: req.ip,
          path: req.path,
          method: req.method
        });

        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions'
        });
      }
    } catch (error) {
      logSecurityEvent('permission_check_error', {
        userId: req.user?.id,
        error: error.message,
        ip: req.ip,
        path: req.path
      });

      return res.status(500).json({
        success: false,
        message: 'Permission check failed'
      });
    }
  };
}

// Helper function to check permissions in controllers
function checkPermission(user, action, subject, conditions = {}) {
  const ability = createAbilityFor(user);
  return ability.can(action, subject, conditions);
}

// Middleware to attach user abilities to request
function attachAbilities(req, res, next) {
  if (req.user) {
    req.ability = createAbilityFor(req.user);
  }
  next();
}

module.exports = {
  ACTIONS,
  SUBJECTS,
  createAbilityFor,
  requirePermission,
  checkPermission,
  attachAbilities
};
