const mongoose = require('mongoose');

/**
 * Action Item Schema
 * Represents specific actions to be taken based on screening results
 */
const ActionItemSchema = new mongoose.Schema({
  action: {
    type: String,
    required: [true, 'Action description is required'],
    trim: true,
    maxlength: [200, 'Action description cannot exceed 200 characters']
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  dueDate: {
    type: Date
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  status: {
    type: String,
    enum: ['pending', 'in-progress', 'completed', 'cancelled'],
    default: 'pending'
  },
  completedDate: {
    type: Date
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [500, 'Action notes cannot exceed 500 characters']
  }
});

/**
 * Recommendation Schema
 * Stores recommendations based on screening outcomes
 */
const RecommendationSchema = new mongoose.Schema({
  category: {
    type: String,
    enum: [
      'immediate-action',
      'follow-up',
      'monitoring',
      'education',
      'prevention',
      'compliance',
      'corrective-action',
      'documentation'
    ],
    required: true
  },
  title: {
    type: String,
    required: [true, 'Recommendation title is required'],
    trim: true,
    maxlength: [100, 'Recommendation title cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Recommendation description is required'],
    trim: true,
    maxlength: [500, 'Recommendation description cannot exceed 500 characters']
  },
  priority: {
    type: Number,
    min: 1,
    max: 10,
    default: 5
  },
  timeframe: {
    type: String,
    enum: ['immediate', 'within-1-hour', 'within-24-hours', 'within-1-week', 'within-1-month', 'ongoing'],
    default: 'within-24-hours'
  },
  resources: [{
    type: {
      type: String,
      enum: ['url', 'document', 'contact', 'procedure']
    },
    title: String,
    value: String,
    description: String
  }]
});

/**
 * Screening Result Schema
 * Comprehensive result record for completed screenings
 */
const ScreeningResultSchema = new mongoose.Schema({
  resultId: {
    type: String,
    required: [true, 'Result ID is required'],
    unique: true,
    trim: true
  },
  
  // Reference to the screening session
  sessionId: {
    type: String,
    required: [true, 'Session ID is required'],
    trim: true
  },
  session: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ScreeningSession',
    required: true
  },
  
  // Guide information
  guideId: {
    type: String,
    required: [true, 'Guide ID is required'],
    trim: true
  },
  guideTitle: {
    type: String,
    required: [true, 'Guide title is required'],
    trim: true
  },
  
  // Primary outcome
  disposition: {
    tag: {
      type: String,
      required: [true, 'Disposition tag is required'],
      trim: true
    },
    category: {
      type: String,
      enum: [
        'emergency',
        'urgent',
        'routine',
        'self-care',
        'monitoring',
        'education',
        'compliance-pass',
        'compliance-fail',
        'critical-violation',
        'corrective-action-required'
      ],
      required: true
    },
    description: {
      type: String,
      required: [true, 'Disposition description is required'],
      trim: true,
      maxlength: [300, 'Disposition description cannot exceed 300 characters']
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium'
    }
  },
  
  // Risk assessment
  riskLevel: {
    type: String,
    enum: ['minimal', 'low', 'moderate', 'high', 'critical'],
    default: 'low'
  },
  riskFactors: [{
    factor: {
      type: String,
      trim: true
    },
    weight: {
      type: Number,
      min: 0,
      max: 10
    },
    description: {
      type: String,
      trim: true
    }
  }],
  
  // Recommendations and actions
  recommendations: [RecommendationSchema],
  actionItems: [ActionItemSchema],
  
  // Follow-up requirements
  followUp: {
    required: {
      type: Boolean,
      default: false
    },
    timeframe: {
      type: String,
      enum: ['1-hour', '4-hours', '24-hours', '48-hours', '1-week', '2-weeks', '1-month']
    },
    type: {
      type: String,
      enum: ['phone-call', 'in-person', 'email', 'monitoring', 'testing', 'inspection']
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Follow-up notes cannot exceed 500 characters']
    }
  },
  
  // Quality metrics
  qualityMetrics: {
    completeness: {
      type: Number,
      min: 0,
      max: 100,
      default: 100
    },
    accuracy: {
      type: Number,
      min: 0,
      max: 100
    },
    timeliness: {
      type: Number,
      min: 0,
      max: 100
    },
    overallScore: {
      type: Number,
      min: 0,
      max: 100
    }
  },
  
  // Compliance tracking
  compliance: {
    status: {
      type: String,
      enum: ['compliant', 'non-compliant', 'partial', 'pending-review'],
      default: 'pending-review'
    },
    standards: [{
      type: String,
      enum: ['HIPAA', 'FDA', 'USDA', 'HACCP', 'ISO', 'Joint Commission', 'Internal Policy']
    }],
    violations: [{
      standard: String,
      severity: {
        type: String,
        enum: ['minor', 'major', 'critical']
      },
      description: String,
      correctiveAction: String
    }],
    auditTrail: [{
      action: String,
      performedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      timestamp: {
        type: Date,
        default: Date.now
      },
      notes: String
    }]
  },
  
  // Integration with other systems
  integrations: {
    sopSubmission: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SOPSubmission'
    },
    notificationsSent: [{
      type: {
        type: String,
        enum: ['email', 'sms', 'push', 'system']
      },
      recipient: String,
      timestamp: {
        type: Date,
        default: Date.now
      },
      status: {
        type: String,
        enum: ['sent', 'delivered', 'failed']
      }
    }],
    externalSystems: [{
      system: String,
      referenceId: String,
      status: String,
      lastSync: Date
    }]
  },
  
  // User information
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // Location and tenant
  location: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location'
  },
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant'
  },
  
  // Status tracking
  status: {
    type: String,
    enum: ['draft', 'completed', 'under-review', 'approved', 'archived'],
    default: 'completed'
  },
  
  // Timestamps
  completedAt: {
    type: Date,
    default: Date.now
  },
  reviewedAt: {
    type: Date
  },
  approvedAt: {
    type: Date
  },
  
  // Additional notes
  notes: {
    type: String,
    trim: true,
    maxlength: [2000, 'Notes cannot exceed 2000 characters']
  },
  
  // Metadata for extensibility
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
ScreeningResultSchema.index({ resultId: 1 });
ScreeningResultSchema.index({ sessionId: 1 });
ScreeningResultSchema.index({ guideId: 1, completedAt: -1 });
ScreeningResultSchema.index({ 'disposition.tag': 1 });
ScreeningResultSchema.index({ 'disposition.category': 1 });
ScreeningResultSchema.index({ riskLevel: 1 });
ScreeningResultSchema.index({ createdBy: 1, completedAt: -1 });
ScreeningResultSchema.index({ tenant: 1, status: 1 });
ScreeningResultSchema.index({ location: 1, completedAt: -1 });
ScreeningResultSchema.index({ 'compliance.status': 1 });

// Virtual for total recommendations
ScreeningResultSchema.virtual('recommendationCount').get(function() {
  return this.recommendations ? this.recommendations.length : 0;
});

// Virtual for pending action items
ScreeningResultSchema.virtual('pendingActions').get(function() {
  if (!this.actionItems) return 0;
  return this.actionItems.filter(item => item.status === 'pending' || item.status === 'in-progress').length;
});

// Virtual for overall risk score
ScreeningResultSchema.virtual('riskScore').get(function() {
  const riskLevels = { minimal: 1, low: 2, moderate: 3, high: 4, critical: 5 };
  return riskLevels[this.riskLevel] || 1;
});

// Static methods
ScreeningResultSchema.statics.findByDisposition = function(dispositionTag, tenantId = null) {
  const query = { 'disposition.tag': dispositionTag };
  if (tenantId) query.tenant = tenantId;
  return this.find(query).sort({ completedAt: -1 });
};

ScreeningResultSchema.statics.findByRiskLevel = function(riskLevel, tenantId = null) {
  const query = { riskLevel };
  if (tenantId) query.tenant = tenantId;
  return this.find(query).sort({ completedAt: -1 });
};

ScreeningResultSchema.statics.getComplianceReport = function(tenantId = null, dateRange = null) {
  const matchQuery = {};
  if (tenantId) matchQuery.tenant = new mongoose.Types.ObjectId(tenantId);
  if (dateRange) {
    matchQuery.completedAt = {
      $gte: new Date(dateRange.start),
      $lte: new Date(dateRange.end)
    };
  }
  
  return this.aggregate([
    { $match: matchQuery },
    {
      $group: {
        _id: '$compliance.status',
        count: { $sum: 1 },
        results: { $push: { resultId: '$resultId', disposition: '$disposition', completedAt: '$completedAt' } }
      }
    }
  ]);
};

// Instance methods
ScreeningResultSchema.methods.addRecommendation = function(recommendation) {
  this.recommendations.push(recommendation);
  return this.save();
};

ScreeningResultSchema.methods.addActionItem = function(actionItem) {
  this.actionItems.push(actionItem);
  return this.save();
};

ScreeningResultSchema.methods.updateComplianceStatus = function(status, notes = null) {
  this.compliance.status = status;
  if (notes) {
    this.compliance.auditTrail.push({
      action: `Compliance status updated to ${status}`,
      notes: notes,
      timestamp: new Date()
    });
  }
  return this.save();
};

module.exports = mongoose.model('ScreeningResult', ScreeningResultSchema);
