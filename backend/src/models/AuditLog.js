const mongoose = require('mongoose');

/**
 * COMPREHENSIVE AUDIT LOG SCHEMA
 * 
 * Enterprise-grade audit trail for complete system accountability.
 * Supports USDA compliance, security monitoring, and forensic analysis.
 * 
 * Based on 40 years of regulatory compliance experience.
 */

// Schema for data changes
const DataChangeSchema = new mongoose.Schema({
  field: String,
  oldValue: mongoose.Schema.Types.Mixed,
  newValue: mongoose.Schema.Types.Mixed,
  dataType: String,
  sensitive: {
    type: Boolean,
    default: false
  }
}, { _id: false });

// Schema for request context
const RequestContextSchema = new mongoose.Schema({
  method: String,
  url: String,
  userAgent: String,
  referer: String,
  headers: mongoose.Schema.Types.Mixed,
  body: mongoose.Schema.Types.Mixed,
  query: mongoose.Schema.Types.Mixed,
  params: mongoose.Schema.Types.Mixed
}, { _id: false });

// Schema for security context
const SecurityContextSchema = new mongoose.Schema({
  ipAddress: String,
  geoLocation: {
    country: String,
    region: String,
    city: String,
    latitude: Number,
    longitude: Number
  },
  deviceFingerprint: String,
  sessionId: String,
  authMethod: {
    type: String,
    enum: ['password', 'mfa', 'sso', 'api-key', 'token'],
    default: 'password'
  },
  riskScore: {
    type: Number,
    min: 0,
    max: 100
  },
  threatIndicators: [String]
}, { _id: false });

// Main Audit Log Schema
const AuditLogSchema = new mongoose.Schema({
  // Event identification
  eventId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  eventType: {
    type: String,
    enum: [
      // Authentication events
      'login', 'logout', 'login_failed', 'password_change', 'mfa_enabled', 'mfa_disabled',
      
      // Data events
      'create', 'read', 'update', 'delete', 'export', 'import', 'bulk_update',
      
      // SOP specific events
      'sop_submit', 'sop_approve', 'sop_reject', 'sop_review', 'sop_sign',
      'template_create', 'template_update', 'template_activate', 'template_deactivate',
      
      // System events
      'system_start', 'system_stop', 'config_change', 'backup_create', 'backup_restore',
      
      // Security events
      'access_denied', 'privilege_escalation', 'suspicious_activity', 'data_breach',
      'security_scan', 'vulnerability_detected',
      
      // Compliance events
      'usda_inspection', 'compliance_check', 'audit_start', 'audit_complete',
      'corrective_action', 'deviation_reported',
      
      // Administrative events
      'user_create', 'user_update', 'user_delete', 'role_change', 'permission_change'
    ],
    required: true,
    index: true
  },
  
  // Event details
  action: {
    type: String,
    required: true
  },
  description: String,
  
  // Actor information
  actor: {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    type: {
      type: String,
      enum: ['user', 'system', 'api', 'scheduled_job'],
      default: 'user'
    },
    name: String,
    email: String,
    role: String
  },
  
  // Target information
  target: {
    resourceType: {
      type: String,
      enum: [
        'user', 'sop_submission', 'sop_template', 'location', 'tenant',
        'system_config', 'audit_log', 'notification', 'file', 'report'
      ]
    },
    resourceId: String,
    resourceName: String,
    parentResource: {
      type: String
    }
  },
  
  // Change details
  changes: [DataChangeSchema],
  
  // Context information
  request: RequestContextSchema,
  security: SecurityContextSchema,
  
  // Timing
  timestamp: {
    type: Date,
    default: Date.now,
    required: true,
    index: true
  },
  duration: Number, // milliseconds
  
  // Status and outcome
  status: {
    type: String,
    enum: ['success', 'failure', 'partial', 'pending'],
    default: 'success',
    index: true
  },
  errorCode: String,
  errorMessage: String,
  
  // Compliance and regulatory
  complianceLevel: {
    type: String,
    enum: ['critical', 'high', 'medium', 'low', 'informational'],
    default: 'informational',
    index: true
  },
  usdaRelevant: {
    type: Boolean,
    default: false,
    index: true
  },
  regulationReference: String,
  retentionPeriod: {
    type: Number,
    default: 2555 // 7 years in days for USDA compliance
  },
  
  // Multi-tenant support
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant',
    required: true,
    index: true
  },
  
  // Location context
  location: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location'
  },
  
  // Correlation and tracing
  correlationId: String, // For tracking related events
  traceId: String, // For distributed tracing
  parentEventId: String, // For event hierarchies
  
  // Metadata and tags
  tags: [String],
  metadata: mongoose.Schema.Types.Mixed,
  
  // Data integrity
  checksum: String, // For tamper detection
  signature: String, // Digital signature for non-repudiation
  
  // Archival
  archived: {
    type: Boolean,
    default: false,
    index: true
  },
  archiveDate: Date,
  
  // Retention management
  expiryDate: {
    type: Date,
    index: { expireAfterSeconds: 0 }
  }
}, {
  timestamps: false // We use our own timestamp field
});

// Compound indexes for efficient querying
AuditLogSchema.index({ tenant: 1, timestamp: -1 });
AuditLogSchema.index({ eventType: 1, timestamp: -1 });
AuditLogSchema.index({ action: 1, timestamp: -1 });
AuditLogSchema.index({ 'actor.user': 1, timestamp: -1 });
AuditLogSchema.index({ 'target.resourceType': 1, 'target.resourceId': 1 });
AuditLogSchema.index({ correlationId: 1 });
AuditLogSchema.index({ usdaRelevant: 1, timestamp: -1 });
AuditLogSchema.index({ complianceLevel: 1, timestamp: -1 });
AuditLogSchema.index({ status: 1, timestamp: -1 });

// Pre-save middleware
AuditLogSchema.pre('save', function(next) {
  // Generate unique event ID if not provided
  if (!this.eventId) {
    this.eventId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
  
  // Set expiry date based on retention period
  if (!this.expiryDate && this.retentionPeriod) {
    this.expiryDate = new Date(Date.now() + (this.retentionPeriod * 24 * 60 * 60 * 1000));
  }
  
  // Generate checksum for integrity
  if (!this.checksum) {
    const crypto = require('crypto');
    const data = JSON.stringify({
      eventType: this.eventType,
      action: this.action,
      actor: this.actor,
      target: this.target,
      timestamp: this.timestamp
    });
    this.checksum = crypto.createHash('sha256').update(data).digest('hex');
  }
  
  next();
});

// Static methods
AuditLogSchema.statics.logEvent = async function(eventData) {
  try {
    const auditEntry = new this(eventData);
    return await auditEntry.save();
  } catch (error) {
    console.error('Failed to create audit log entry:', error);
    // Don't throw error to avoid breaking the main operation
    return null;
  }
};

AuditLogSchema.statics.getComplianceReport = async function(tenantId, startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        tenant: mongoose.Types.ObjectId(tenantId),
        timestamp: { $gte: startDate, $lte: endDate },
        usdaRelevant: true
      }
    },
    {
      $group: {
        _id: '$eventType',
        count: { $sum: 1 },
        criticalEvents: {
          $sum: { $cond: [{ $eq: ['$complianceLevel', 'critical'] }, 1, 0] }
        },
        failedEvents: {
          $sum: { $cond: [{ $eq: ['$status', 'failure'] }, 1, 0] }
        }
      }
    },
    { $sort: { count: -1 } }
  ]);
};

AuditLogSchema.statics.getUserActivity = async function(userId, days = 30) {
  const startDate = new Date(Date.now() - (days * 24 * 60 * 60 * 1000));
  
  return this.find({
    'actor.user': userId,
    timestamp: { $gte: startDate }
  })
  .sort({ timestamp: -1 })
  .limit(1000)
  .select('eventType action timestamp status target.resourceType');
};

// Instance methods
AuditLogSchema.methods.archive = function() {
  this.archived = true;
  this.archiveDate = new Date();
  return this.save();
};

module.exports = mongoose.model('AuditLog', AuditLogSchema);