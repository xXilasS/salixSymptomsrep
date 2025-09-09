const mongoose = require('mongoose');

// Schema for validation rules
const ValidationSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['required', 'min', 'max', 'pattern', 'custom'],
    required: true
  },
  value: mongoose.Schema.Types.Mixed,
  message: String,
  condition: mongoose.Schema.Types.Mixed // For conditional validation
}, { _id: false });

// Schema for styling options
const StyleSchema = new mongoose.Schema({
  backgroundColor: String,
  textColor: String,
  fontWeight: String,
  fontSize: String,
  border: String,
  padding: String,
  alignment: {
    type: String,
    enum: ['left', 'center', 'right']
  },
  width: String,
  height: String,
  customClass: String
}, { _id: false });

// Enhanced field schema to support more complex form elements
const FieldSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  label: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: [
      'text', 'textarea', 'number', 'date', 'time', 'datetime',
      'checkbox', 'select', 'radio', 'temperature', 'initials',
      'signature', 'yesno', 'passfail', 'weight', 'lotNumber',
      'table', 'heading', 'divider', 'species', 'fileUpload'
    ],
    required: true
  },
  required: {
    type: Boolean,
    default: false
  },
  options: {
    type: [mongoose.Schema.Types.Mixed], // Allow objects with label, value, color
    default: []
  },
  placeholder: String,
  helpText: String,
  defaultValue: mongoose.Schema.Types.Mixed,
  validation: [ValidationSchema],
  style: StyleSchema,
  width: {
    type: Number, // Width in percentage or columns
    default: 100
  },
  colSpan: {
    type: Number,
    default: 1
  },
  rowSpan: {
    type: Number,
    default: 1
  },
  position: {
    row: Number,
    column: Number
  },
  conditionalDisplay: mongoose.Schema.Types.Mixed, // Logic for when to show this field
  isCriticalControlPoint: {
    type: Boolean,
    default: false
  },
  ccpDetails: {
    type: mongoose.Schema.Types.Mixed // Details specific to CCP fields
  }
}, { _id: true });

// Schema for table columns
const TableColumnSchema = new mongoose.Schema({
  header: String,
  field: String,
  width: String,
  type: {
    type: String,
    enum: [
      'text', 'number', 'date', 'time', 'checkbox',
      'select', 'temperature', 'initials', 'yesno'
    ],
    default: 'text'
  },
  options: [mongoose.Schema.Types.Mixed],
  validation: [ValidationSchema],
  style: StyleSchema
}, { _id: false });

// Schema for table structure
const TableSchema = new mongoose.Schema({
  columns: [TableColumnSchema],
  minRows: {
    type: Number,
    default: 1
  },
  maxRows: Number,
  defaultRows: {
    type: Number,
    default: 5
  },
  style: StyleSchema,
  allowAddRows: {
    type: Boolean,
    default: true
  },
  allowDeleteRows: {
    type: Boolean,
    default: true
  }
}, { _id: false });

// Enhanced section schema
const SectionSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  description: String,
  layout: {
    type: String,
    enum: ['standard', 'grid', 'table', 'columns', 'tabs'],
    default: 'standard'
  },
  fields: [FieldSchema],
  table: TableSchema, // For table-based sections
  columns: Number, // For multi-column layouts
  style: StyleSchema,
  conditionalDisplay: mongoose.Schema.Types.Mixed
}, { _id: true });

const SOPTemplateSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide a title for the SOP template'],
    trim: true,
    maxlength: [200, 'Title cannot be more than 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Please provide a description'],
    maxlength: [1000, 'Description cannot be more than 1000 characters']
  },
  documentNumber: {
    type: String,
    required: [true, 'Please provide a document number'],
    unique: true
  },
  version: {
    type: Number,
    default: 1
  },
  category: {
    type: String,
    enum: ['sanitation', 'haccp', 'receiving', 'processing', 'packaging', 'shipping', 'other'],
    default: 'other'
  },
  formType: {
    type: String,
    enum: ['standard', 'table', 'grid', 'dynamic', 'complex'],
    default: 'standard'
  },
  sections: [SectionSchema],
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
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvalDate: Date,
  effectiveDate: Date,
  expirationDate: Date,
  reviewFrequency: {
    type: String,
    enum: ['daily', 'weekly', 'monthly', 'quarterly', 'annually', 'as-needed'],
    default: 'as-needed'
  },
  reviewDueDate: Date,
  originalHtmlTemplate: String, // Reference to the original HTML template
  style: StyleSchema, // Global styles for the entire form
  metadata: mongoose.Schema.Types.Mixed, // Additional metadata
  usda: {
    required: {
      type: Boolean,
      default: true
    },
    regulationReference: String,
    complianceNotes: String
  }
}, {
  timestamps: true
});

// Create a compound index for version tracking
SOPTemplateSchema.index({ documentNumber: 1, version: 1 }, { unique: true });
SOPTemplateSchema.index({ title: 1 });
SOPTemplateSchema.index({ category: 1 });
SOPTemplateSchema.index({ formType: 1 });
SOPTemplateSchema.index({ isActive: 1 });

// Pre-save hook to update the updatedBy field
SOPTemplateSchema.pre('findOneAndUpdate', function(next) {
  if (this._update && this._update.updatedBy) {
    this._update.updatedAt = new Date();
  }
  next();
});

// Method to create a new version
SOPTemplateSchema.methods.createNewVersion = async function() {
  const newVersion = this.toObject();
  delete newVersion._id;
  newVersion.version = this.version + 1;
  newVersion.isActive = true;
  newVersion.createdAt = new Date();
  newVersion.updatedAt = new Date();

  // Set the current version to inactive
  this.isActive = false;
  await this.save();

  // Create and return the new version
  return mongoose.model('SOPTemplate').create(newVersion);
};

module.exports = mongoose.model('SOPTemplate', SOPTemplateSchema);
