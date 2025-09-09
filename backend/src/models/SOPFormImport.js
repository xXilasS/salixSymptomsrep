const mongoose = require('mongoose');

/**
 * Schema for tracking SOP Form import processes
 * This model keeps track of the import and conversion process from HTML templates to SOP templates
 */
const SOPFormImportSchema = new mongoose.Schema({
  originalFile: {
    name: {
      type: String,
      required: true
    },
    path: {
      type: String
    },
    size: {
      type: Number
    },
    type: {
      type: String
    },
    uploadDate: {
      type: Date,
      default: Date.now
    }
  },
  formTemplate: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SOPFormTemplate'
  },
  sopTemplate: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SOPTemplate'
  },
  status: {
    type: String,
    enum: ['pending', 'parsing', 'parsed', 'converting', 'converted', 'failed'],
    default: 'pending'
  },
  importedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  completionDate: Date,
  error: {
    message: String,
    stack: String,
    code: String
  },
  logs: [{
    timestamp: {
      type: Date,
      default: Date.now
    },
    level: {
      type: String,
      enum: ['info', 'warning', 'error', 'debug'],
      default: 'info'
    },
    message: String,
    data: mongoose.Schema.Types.Mixed
  }],
  parsingDetails: {
    detectedFields: Number,
    detectedTables: Number,
    detectedSections: Number,
    complexity: {
      type: String,
      enum: ['simple', 'medium', 'complex'],
      default: 'medium'
    },
    parseTime: Number, // in milliseconds
    metadata: mongoose.Schema.Types.Mixed
  },
  conversionDetails: {
    fieldsConverted: Number,
    tablesConverted: Number,
    sectionsCreated: Number,
    conversionTime: Number, // in milliseconds
    metadata: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

// Create indexes for efficient querying
SOPFormImportSchema.index({ status: 1 });
SOPFormImportSchema.index({ importedBy: 1 });
SOPFormImportSchema.index({ 'originalFile.name': 1 });
SOPFormImportSchema.index({ formTemplate: 1 });
SOPFormImportSchema.index({ sopTemplate: 1 });
SOPFormImportSchema.index({ startDate: -1 });

/**
 * Add a log entry to the import process
 */
SOPFormImportSchema.methods.addLog = function(level, message, data = {}) {
  this.logs.push({
    timestamp: new Date(),
    level,
    message,
    data
  });
  return this.save();
};

/**
 * Mark the import as failed with an error
 */
SOPFormImportSchema.methods.markFailed = function(error) {
  this.status = 'failed';
  this.error = {
    message: error.message,
    stack: error.stack,
    code: error.code
  };
  this.completionDate = new Date();

  this.logs.push({
    timestamp: new Date(),
    level: 'error',
    message: `Import failed: ${error.message}`,
    data: { error }
  });

  return this.save();
};

/**
 * Mark the import as completed successfully
 */
SOPFormImportSchema.methods.markCompleted = function(sopTemplateId, conversionDetails = {}) {
  this.status = 'converted';
  this.sopTemplate = sopTemplateId;
  this.completionDate = new Date();
  this.conversionDetails = {
    ...this.conversionDetails,
    ...conversionDetails,
    conversionTime: new Date() - this.startDate
  };

  this.logs.push({
    timestamp: new Date(),
    level: 'info',
    message: 'Import completed successfully',
    data: { sopTemplateId, conversionDetails }
  });

  return this.save();
};

/**
 * Update the parsing details
 */
SOPFormImportSchema.methods.updateParsingDetails = function(details) {
  this.status = 'parsed';
  this.parsingDetails = {
    ...this.parsingDetails,
    ...details,
    parseTime: new Date() - this.startDate
  };

  this.logs.push({
    timestamp: new Date(),
    level: 'info',
    message: 'Parsing completed',
    data: { details }
  });

  return this.save();
};

module.exports = mongoose.model('SOPFormImport', SOPFormImportSchema);
