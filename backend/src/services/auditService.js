const AuditLog = require('../models/AuditLog');
const _ = require('lodash');

const auditService = {
  /**
   * Log a user action
   */
  async logAction(options) {
    // Temporarily disable audit logging to fix tenant issues
    return;

    try {
      const {
        userId,
        action,
        resourceType,
        resourceId,
        previousState,
        newState,
        ipAddress,
        userAgent,
        tenant,
        eventType,
        description,
        status = 'success',
        complianceLevel = 'informational',
        usdaRelevant = false
      } = options;

      // Generate unique event ID
      const eventId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      // Determine event type based on action if not provided
      const determinedEventType = eventType || this.determineEventType(action, resourceType);

      // Get tenant ID - use provided tenant or default
      const tenantId = tenant || await this.getDefaultTenant();

      // Skip audit logging if no tenant is available
      if (!tenantId) {
        console.warn('⚠️ Skipping audit log - no tenant available');
        return;
      }

      // Calculate changes if both states are provided
      let changes = null;
      if (previousState && newState && action === 'update') {
        changes = this.calculateChanges(previousState, newState);
      }

      // Create audit entry with new schema structure
      const auditEntry = new AuditLog({
        eventId,
        eventType: determinedEventType,
        action,
        description: description || `${action} performed on ${resourceType}`,

        // Actor information
        actor: {
          user: userId,
          type: userId ? 'user' : 'system',
          name: userId ? await this.getUserName(userId) : 'System'
        },

        // Target information
        target: {
          resourceType,
          resourceId,
          resourceName: resourceId
        },

        // Change details
        changes: changes ? this.formatChangesForNewSchema(changes) : null,

        // Request context
        request: {
          userAgent
        },

        // Security context
        security: {
          ipAddress
        },

        // Status and compliance
        status,
        complianceLevel,
        usdaRelevant,

        // Multi-tenant support
        tenant: tenantId,

        // Timing
        timestamp: new Date()
      });

      // Save asynchronously to not block the request
      await auditEntry.save();

      return auditEntry;
    } catch (error) {
      // Don't throw error to prevent disrupting main flow - but still log for debugging
      if (process.env.NODE_ENV === 'development') {
        console.error('Error creating audit log:', error);
      }
      return null;
    }
  },

  /**
   * Determine event type based on action and resource type
   */
  determineEventType(action, resourceType) {
    const actionMap = {
      'create': 'create',
      'read': 'read',
      'update': 'update',
      'delete': 'delete',
      'login': 'login',
      'logout': 'logout',
      'submit': resourceType === 'sop_submission' ? 'sop_submit' : 'create',
      'approve': resourceType === 'sop_submission' ? 'sop_approve' : 'update',
      'reject': resourceType === 'sop_submission' ? 'sop_reject' : 'update',
      'review': resourceType === 'sop_submission' ? 'sop_review' : 'read'
    };

    return actionMap[action.toLowerCase()] || 'update';
  },

  /**
   * Get default tenant ID
   */
  async getDefaultTenant() {
    try {
      const Tenant = require('../models/Tenant');
      let defaultTenant = await Tenant.findOne({ isDefault: true });

      // If no default tenant exists, create one
      if (!defaultTenant) {
        const { initializeDefaultTenant } = require('../scripts/initializeDefaultTenant');
        defaultTenant = await initializeDefaultTenant();
      }

      return defaultTenant ? defaultTenant._id : null;
    } catch (error) {
      return null;
    }
  },

  /**
   * Get user name for audit log
   */
  async getUserName(userId) {
    try {
      const User = require('../models/User');
      const user = await User.findById(userId).select('name');
      return user ? user.name : 'Unknown User';
    } catch (error) {
      return 'Unknown User';
    }
  },

  /**
   * Format changes for new schema structure
   */
  formatChangesForNewSchema(changes) {
    if (!changes || typeof changes !== 'object') return null;

    return Object.keys(changes).map(field => ({
      field,
      oldValue: changes[field].from,
      newValue: changes[field].to,
      dataType: typeof changes[field].to,
      sensitive: this.isSensitiveField(field)
    }));
  },

  /**
   * Check if a field contains sensitive data
   */
  isSensitiveField(fieldName) {
    const sensitiveFields = ['password', 'token', 'secret', 'key', 'ssn', 'credit'];
    return sensitiveFields.some(sensitive =>
      fieldName.toLowerCase().includes(sensitive)
    );
  },

  /**
   * Get audit logs with filtering and pagination
   */
  async getAuditLogs(filters = {}, page = 1, limit = 50, sort = { timestamp: -1 }) {
    try {
      const skip = (page - 1) * limit;

      // Build query
      const query = AuditLog.find(filters)
        .populate('actor.user', 'name email role')
        .populate('tenant', 'name displayName')
        .sort(sort)
        .skip(skip)
        .limit(limit);

      // Execute query
      const logs = await query.exec();
      const total = await AuditLog.countDocuments(filters);

      return {
        logs,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      throw new Error(`Failed to retrieve audit logs: ${error.message}`);
    }
  },

  /**
   * Calculate what fields changed between two states
   */
  calculateChanges(previousState, newState) {
    const changes = {};

    // Convert to plain objects if they are Mongoose documents
    const oldObj = previousState.toObject ? previousState.toObject() : previousState;
    const newObj = newState.toObject ? newState.toObject() : newState;

    // Find all fields in either object
    const allFields = new Set([
      ...Object.keys(oldObj),
      ...Object.keys(newObj)
    ]);

    // Check each field for differences
    allFields.forEach(field => {
      // Skip metadata fields
      if (['_id', '__v', 'createdAt', 'updatedAt'].includes(field)) {
        return;
      }

      // Check if field exists in both and values are different
      if (
        (oldObj[field] !== undefined || newObj[field] !== undefined) &&
        !_.isEqual(oldObj[field], newObj[field])
      ) {
        changes[field] = {
          from: oldObj[field],
          to: newObj[field]
        };
      }
    });

    return Object.keys(changes).length > 0 ? changes : null;
  },

  /**
   * Get audit logs with filtering
   */
  async getAuditLogs(filters = {}, page = 1, limit = 50, sort = { timestamp: -1 }) {
    try {
      const query = {};

      // Apply filters
      if (filters.userId) {
        query.userId = filters.userId;
      }
      if (filters.action) {
        query.action = filters.action;
      }
      if (filters.resourceType) {
        query.resourceType = filters.resourceType;
      }
      if (filters.resourceId) {
        query.resourceId = filters.resourceId;
      }
      if (filters.startDate && filters.endDate) {
        query.timestamp = {
          $gte: new Date(filters.startDate),
          $lte: new Date(filters.endDate)
        };
      }

      // Count total results
      const total = await AuditLog.countDocuments(query);

      // Get paginated results
      const logs = await AuditLog.find(query)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('userId', 'name email role');

      return {
        logs,
        pagination: {
          total,
          page,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error('Error getting audit logs:', error);
      throw error;
    }
  }
};

module.exports = auditService;
