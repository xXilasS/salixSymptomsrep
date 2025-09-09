const mongoose = require('mongoose');

// Schema for tracking changes to form data
const ChangeLogSchema = new mongoose.Schema({
  field: String,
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
  reason: String
}, { _id: true });

// Schema for critical control point (CCP) validations
const CCPValidationSchema = new mongoose.Schema({
  field: String,
  value: mongoose.Schema.Types.Mixed,
  limit: mongoose.Schema.Types.Mixed,
  status: {
    type: String,
    enum: ['pass', 'fail', 'warning'],
    required: true
  },
  validatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  validationDate: {
    type: Date,
    default: Date.now
  },
  comments: String
}, { _id: true });

// Schema for corrective actions
const CorrectiveActionSchema = new mongoose.Schema({
  description: {
    type: String,
    required: true
  },
  takenBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: Date,
    default: Date.now,
    required: true
  },
  result: String,
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verificationDate: Date,
  attachments: [{
    name: String,
    path: String,
    type: String,
    size: Number,
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    uploadDate: {
      type: Date,
      default: Date.now
    }
  }]
}, { _id: true });

const SOPSubmissionSchema = new mongoose.Schema({
  template: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SOPTemplate',
    required: true
  },
  submittedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Multi-tenant support
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant',
    required: true
  },
  status: {
    type: String,
    enum: ['draft', 'submitted', 'in-review', 'approved', 'rejected', 'requires-correction'],
    default: 'draft'
  },
  formData: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewDate: {
    type: Date
  },
  reviewComments: {
    type: String
  },
  correctionNotes: {
    type: String
  },
  resubmissionDate: {
    type: Date
  },
  correctionDeadline: {
    type: Date
  },
  version: {
    type: Number,
    required: true
  },
  documentNumber: {
    type: String,
    required: true
  },
  completionDate: {
    type: Date
  },
  submissionDate: {
    type: Date
  },
  location: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location',
    required: true
  },
  department: {
    type: String
  },
  attachments: [{
    name: String,
    path: String,
    type: String,
    size: Number,
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    uploadDate: {
      type: Date,
      default: Date.now
    }
  }],
  ccpValidations: [CCPValidationSchema],
  correctiveActions: [CorrectiveActionSchema],
  changeLog: [ChangeLogSchema],
  signatures: [{
    role: {
      type: String,
      enum: ['submitter', 'reviewer', 'approver', 'inspector'],
      required: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    date: {
      type: Date,
      default: Date.now,
      required: true
    },
    signatureData: String, // Base64 encoded signature image
    ipAddress: String,
    comments: String
  }],
  previousVersions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SOPSubmission'
  }],
  metadata: mongoose.Schema.Types.Mixed, // Additional metadata

  // AI Analysis fields
  aiAnalysis: {
    complianceScore: Number,
    riskFactors: [String],
    recommendations: [String],
    anomalyDetection: {
      isAnomaly: Boolean,
      confidenceScore: Number,
      factors: [String]
    },
    analyzedAt: Date,
    version: String,
    _analyzed: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true
});

// Create indexes for efficient querying
SOPSubmissionSchema.index({ submittedBy: 1, status: 1 });
SOPSubmissionSchema.index({ template: 1 });
SOPSubmissionSchema.index({ status: 1 });
SOPSubmissionSchema.index({ documentNumber: 1, version: 1 });
SOPSubmissionSchema.index({ completionDate: 1 });
SOPSubmissionSchema.index({ submissionDate: 1 });
SOPSubmissionSchema.index({ 'ccpValidations.status': 1 });
SOPSubmissionSchema.index({ tenant: 1 });
SOPSubmissionSchema.index({ location: 1 });

// Pre-save middleware to set submission date
SOPSubmissionSchema.pre('save', function(next) {
  if (this.isModified('status') && this.status === 'submitted' && !this.submissionDate) {
    this.submissionDate = new Date();
  }
  next();
});

// Method to create a corrective action
SOPSubmissionSchema.methods.addCorrectiveAction = function(correctionData) {
  this.correctiveActions.push(correctionData);
  if (this.status === 'rejected') {
    this.status = 'requires-correction';
  }
  return this.save();
};

// Method to validate CCPs
SOPSubmissionSchema.methods.validateCCPs = function(validations) {
  this.ccpValidations = validations;
  return this.save();
};

module.exports = mongoose.model('SOPSubmission', SOPSubmissionSchema);
