const mongoose = require('mongoose');

/**
 * DYNAMIC FORM FIELD DEFINITION SCHEMA
 * 
 * Based on 40 years of enterprise system design, this schema enables
 * complete dynamic form generation with full audit trail and versioning.
 * 
 * This supports your patent-worthy SOP form innovation.
 */

// Schema for field validation rules
const ValidationRuleSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['required', 'min', 'max', 'pattern', 'custom', 'temperature', 'weight', 'usda-compliance'],
    required: true
  },
  value: mongoose.Schema.Types.Mixed,
  message: {
    type: String,
    required: true
  },
  condition: mongoose.Schema.Types.Mixed, // Conditional validation logic
  usdaReference: String, // USDA regulation reference
  complianceLevel: {
    type: String,
    enum: ['critical', 'major', 'minor', 'informational'],
    default: 'informational'
  }
}, { _id: true });

// Schema for field options (select, radio, checkbox)
const FieldOptionSchema = new mongoose.Schema({
  label: {
    type: String,
    required: true
  },
  value: {
    type: String,
    required: true
  },
  color: String,
  icon: String,
  description: String,
  usdaCompliant: {
    type: Boolean,
    default: true
  },
  sortOrder: {
    type: Number,
    default: 0
  }
}, { _id: true });

// Schema for conditional display logic
const ConditionalLogicSchema = new mongoose.Schema({
  field: String, // Field name to watch
  operator: {
    type: String,
    enum: ['equals', 'not_equals', 'contains', 'greater_than', 'less_than', 'in', 'not_in'],
    required: true
  },
  value: mongoose.Schema.Types.Mixed,
  action: {
    type: String,
    enum: ['show', 'hide', 'require', 'disable'],
    required: true
  }
}, { _id: false });

// Main Form Field Definition Schema
const FormFieldDefinitionSchema = new mongoose.Schema({
  // Basic field identification
  name: {
    type: String,
    required: true,
    index: true
  },
  label: {
    type: String,
    required: true
  },
  description: String,
  helpText: String,
  
  // Field type and behavior
  fieldType: {
    type: String,
    enum: [
      'text', 'textarea', 'number', 'email', 'phone', 'url',
      'date', 'time', 'datetime-local', 'month', 'week',
      'checkbox', 'radio', 'select', 'multiselect',
      'file', 'image', 'signature', 'barcode', 'qr-code',
      'temperature', 'weight', 'pressure', 'ph-level',
      'species-selector', 'usda-grade', 'lot-number',
      'ccp-status', 'corrective-action', 'audit-trail',
      'table', 'repeater', 'section-header', 'divider',
      'calculated', 'lookup', 'geolocation'
    ],
    required: true
  },
  
  // Field configuration
  required: {
    type: Boolean,
    default: false
  },
  readonly: {
    type: Boolean,
    default: false
  },
  placeholder: String,
  defaultValue: mongoose.Schema.Types.Mixed,
  
  // Validation rules
  validation: [ValidationRuleSchema],
  
  // Field options for select/radio/checkbox
  options: [FieldOptionSchema],
  
  // Layout and styling
  width: {
    type: String,
    default: '100%'
  },
  height: String,
  cssClass: String,
  style: mongoose.Schema.Types.Mixed,
  
  // Grid positioning
  gridColumn: Number,
  gridRow: Number,
  colSpan: {
    type: Number,
    default: 1
  },
  rowSpan: {
    type: Number,
    default: 1
  },
  
  // Conditional logic
  conditionalLogic: [ConditionalLogicSchema],
  
  // USDA/Compliance specific
  isCriticalControlPoint: {
    type: Boolean,
    default: false
  },
  ccpType: {
    type: String,
    enum: ['temperature', 'ph', 'time', 'visual', 'chemical', 'biological'],
  },
  usdaRequired: {
    type: Boolean,
    default: false
  },
  regulationReference: String,
  complianceNotes: String,
  
  // Audit and versioning
  version: {
    type: Number,
    default: 1
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // Multi-tenant support
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant'
  },
  
  // Categorization
  category: {
    type: String,
    enum: ['identification', 'measurement', 'compliance', 'audit', 'calculation', 'lookup'],
    default: 'identification'
  },
  tags: [String],
  
  // Usage tracking
  usageCount: {
    type: Number,
    default: 0
  },
  lastUsed: Date,
  
  // Metadata
  metadata: mongoose.Schema.Types.Mixed
}, {
  timestamps: true
});

// Indexes for performance
FormFieldDefinitionSchema.index({ name: 1, version: 1 });
FormFieldDefinitionSchema.index({ label: 1 });
FormFieldDefinitionSchema.index({ fieldType: 1 });
FormFieldDefinitionSchema.index({ category: 1 });
FormFieldDefinitionSchema.index({ isCriticalControlPoint: 1 });
FormFieldDefinitionSchema.index({ usdaRequired: 1 });
FormFieldDefinitionSchema.index({ tenant: 1 });
FormFieldDefinitionSchema.index({ isActive: 1 });

// Pre-save middleware
FormFieldDefinitionSchema.pre('save', function(next) {
  if (this.isModified('options')) {
    // Sort options by sortOrder
    this.options.sort((a, b) => a.sortOrder - b.sortOrder);
  }
  next();
});

// Methods
FormFieldDefinitionSchema.methods.incrementUsage = function() {
  this.usageCount += 1;
  this.lastUsed = new Date();
  return this.save();
};

FormFieldDefinitionSchema.methods.createNewVersion = async function() {
  const newVersion = this.toObject();
  delete newVersion._id;
  newVersion.version = this.version + 1;
  newVersion.createdAt = new Date();
  newVersion.updatedAt = new Date();
  
  // Set current version to inactive
  this.isActive = false;
  await this.save();
  
  return await mongoose.model('FormFieldDefinition').create(newVersion);
};

module.exports = mongoose.model('FormFieldDefinition', FormFieldDefinitionSchema);