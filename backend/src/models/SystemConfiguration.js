const mongoose = require('mongoose');

/**
 * SYSTEM CONFIGURATION SCHEMA
 * 
 * Enterprise-grade dynamic configuration management.
 * Supports runtime configuration changes without deployment.
 * 
 * Based on 40 years of system architecture experience.
 */

// Schema for configuration value with validation
const ConfigValueSchema = new mongoose.Schema({
  value: mongoose.Schema.Types.Mixed,
  dataType: {
    type: String,
    enum: ['string', 'number', 'boolean', 'object', 'array', 'date'],
    required: true
  },
  validation: {
    min: mongoose.Schema.Types.Mixed,
    max: mongoose.Schema.Types.Mixed,
    pattern: String,
    enum: [mongoose.Schema.Types.Mixed],
    required: Boolean
  },
  encrypted: {
    type: Boolean,
    default: false
  }
}, { _id: false });

// Main System Configuration Schema
const SystemConfigurationSchema = new mongoose.Schema({
  // Configuration identification
  key: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  name: {
    type: String,
    required: true
  },
  description: String,
  
  // Configuration value
  config: ConfigValueSchema,
  
  // Categorization
  category: {
    type: String,
    enum: [
      'system', 'security', 'database', 'email', 'api',
      'ui', 'compliance', 'usda', 'audit', 'performance',
      'integration', 'notification', 'backup', 'monitoring'
    ],
    required: true,
    index: true
  },
  
  // Environment specific
  environment: {
    type: String,
    enum: ['development', 'staging', 'production', 'all'],
    default: 'all'
  },
  
  // Access control
  accessLevel: {
    type: String,
    enum: ['public', 'authenticated', 'admin', 'system'],
    default: 'admin'
  },
  
  // Change management
  requiresRestart: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  
  // Audit trail
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  lastModified: {
    type: Date,
    default: Date.now
  },
  
  // Change history
  changeHistory: [{
    oldValue: mongoose.Schema.Types.Mixed,
    newValue: mongoose.Schema.Types.Mixed,
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    changeDate: {
      type: Date,
      default: Date.now
    },
    reason: String,
    ipAddress: String
  }],
  
  // Multi-tenant support
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant'
  },
  
  // Metadata
  tags: [String],
  metadata: mongoose.Schema.Types.Mixed
}, {
  timestamps: true
});

// Indexes
SystemConfigurationSchema.index({ category: 1, environment: 1 });
SystemConfigurationSchema.index({ accessLevel: 1 });
SystemConfigurationSchema.index({ tenant: 1 });
SystemConfigurationSchema.index({ isActive: 1 });

// Pre-save middleware to track changes
SystemConfigurationSchema.pre('save', function(next) {
  if (this.isModified('config.value') && !this.isNew) {
    // Add to change history
    this.changeHistory.push({
      oldValue: this._original?.config?.value,
      newValue: this.config.value,
      changedBy: this.updatedBy,
      changeDate: new Date(),
      reason: this._changeReason || 'Configuration updated'
    });
    
    // Limit history to last 50 changes
    if (this.changeHistory.length > 50) {
      this.changeHistory = this.changeHistory.slice(-50);
    }
  }
  
  this.lastModified = new Date();
  next();
});

// Methods
SystemConfigurationSchema.methods.updateValue = function(newValue, changedBy, reason) {
  this._original = this.toObject();
  this._changeReason = reason;
  this.config.value = newValue;
  this.updatedBy = changedBy;
  return this.save();
};

SystemConfigurationSchema.statics.getConfig = async function(key, defaultValue = null) {
  const config = await this.findOne({ key, isActive: true });
  return config ? config.config.value : defaultValue;
};

SystemConfigurationSchema.statics.setConfig = async function(key, value, changedBy, reason) {
  const config = await this.findOne({ key });
  if (config) {
    return config.updateValue(value, changedBy, reason);
  }
  return null;
};

module.exports = mongoose.model('SystemConfiguration', SystemConfigurationSchema);