const mongoose = require('mongoose');

/**
 * Schema for SOP Form Templates imported from HTML files
 * This model is specifically designed to store and track the original HTML templates
 * that were exported from Google Sheets
 */
const SOPFormTemplateSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide a title for the SOP form template'],
    trim: true,
    maxlength: [200, 'Title cannot be more than 200 characters']
  },
  description: {
    type: String,
    maxlength: [1000, 'Description cannot be more than 1000 characters']
  },
  filename: {
    type: String,
    required: [true, 'Please provide the original filename'],
    trim: true
  },
  htmlContent: {
    type: String,
    required: [true, 'HTML content is required']
  },
  cssContent: {
    type: String
  },
  formType: {
    type: String,
    enum: ['standard', 'table', 'grid', 'dynamic', 'complex'],
    default: 'standard'
  },
  category: {
    type: String,
    enum: ['sanitation', 'haccp', 'receiving', 'processing', 'packaging', 'shipping', 'other'],
    default: 'other'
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
  isActive: {
    type: Boolean,
    default: true
  },
  isImported: {
    type: Boolean,
    default: false
  },
  importedTemplateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SOPTemplate'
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
  importedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  importDate: {
    type: Date
  },
  structure: {
    type: mongoose.Schema.Types.Mixed,
    description: 'Parsed structure of the form for easier processing'
  },
  fields: [{
    name: String,
    type: String,
    label: String,
    required: Boolean,
    options: [mongoose.Schema.Types.Mixed],
    position: {
      row: Number,
      column: Number
    }
  }],
  metadata: mongoose.Schema.Types.Mixed
}, {
  timestamps: true
});

// Create indexes for efficient querying
SOPFormTemplateSchema.index({ documentNumber: 1, version: 1 }, { unique: true });
SOPFormTemplateSchema.index({ title: 1 });
SOPFormTemplateSchema.index({ category: 1 });
SOPFormTemplateSchema.index({ formType: 1 });
SOPFormTemplateSchema.index({ isActive: 1 });
SOPFormTemplateSchema.index({ isImported: 1 });
SOPFormTemplateSchema.index({ filename: 1 });

/**
 * Method to parse HTML content and extract form structure
 * This will analyze the HTML and identify form elements, tables, etc.
 */
SOPFormTemplateSchema.methods.parseStructure = function() {
  // This would be implemented with HTML parsing logic
  // For now, we'll just set a placeholder
  this.structure = {
    parsed: true,
    timestamp: new Date()
  };
  return this.save();
};

/**
 * Method to convert this HTML template to a proper SOPTemplate
 * This creates a new SOPTemplate based on the structure of this HTML form
 */
SOPFormTemplateSchema.methods.convertToSOPTemplate = async function(userId) {
  // Ensure we have parsed the structure first
  if (!this.structure || !this.structure.parsed) {
    await this.parseStructure();
  }

  // This would create a new SOPTemplate with proper sections and fields
  // based on the parsed structure
  const SOPTemplate = mongoose.model('SOPTemplate');

  // Create a basic template structure
  const template = new SOPTemplate({
    title: this.title,
    description: this.description || `Imported from ${this.filename}`,
    documentNumber: this.documentNumber,
    version: 1,
    category: this.category,
    formType: this.formType,
    createdBy: userId || this.createdBy,
    sections: [
      {
        title: 'Main Section',
        description: 'Imported from HTML template',
        fields: this.fields.map(field => ({
          name: field.name,
          label: field.label,
          type: field.type,
          required: field.required,
          options: field.options
        }))
      }
    ],
    originalHtmlTemplate: this._id
  });

  // Save the new template
  const savedTemplate = await template.save();

  // Update this record to mark it as imported
  this.isImported = true;
  this.importedTemplateId = savedTemplate._id;
  this.importedBy = userId || this.createdBy;
  this.importDate = new Date();
  await this.save();

  return savedTemplate;
};

module.exports = mongoose.model('SOPFormTemplate', SOPFormTemplateSchema);
