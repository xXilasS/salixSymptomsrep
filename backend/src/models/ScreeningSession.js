const mongoose = require('mongoose');

/**
 * Answer Response Schema
 * Stores user's response to a specific question
 */
const AnswerResponseSchema = new mongoose.Schema({
  questionId: {
    type: String,
    required: [true, 'Question ID is required'],
    trim: true
  },
  questionPrompt: {
    type: String,
    required: [true, 'Question prompt is required'],
    trim: true
  },
  selectedAnswer: {
    label: {
      type: String,
      required: [true, 'Answer label is required'],
      trim: true
    },
    value: {
      type: String,
      trim: true
    },
    dispositionTag: {
      type: String,
      trim: true
    }
  },
  textResponse: {
    type: String,
    trim: true,
    maxlength: [1000, 'Text response cannot exceed 1000 characters']
  },
  numericResponse: {
    type: Number
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
});

/**
 * Patient Information Schema
 * Basic patient/subject information for the screening
 */
const PatientInfoSchema = new mongoose.Schema({
  // For healthcare screening
  patientId: {
    type: String,
    trim: true
  },
  firstName: {
    type: String,
    trim: true,
    maxlength: [50, 'First name cannot exceed 50 characters']
  },
  lastName: {
    type: String,
    trim: true,
    maxlength: [50, 'Last name cannot exceed 50 characters']
  },
  dateOfBirth: {
    type: Date
  },
  age: {
    type: Number,
    min: 0,
    max: 150
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other', 'prefer-not-to-say']
  },
  
  // For Salix SOP integration
  facilityId: {
    type: String,
    trim: true
  },
  facilityName: {
    type: String,
    trim: true
  },
  operatorId: {
    type: String,
    trim: true
  },
  operatorName: {
    type: String,
    trim: true
  },
  shift: {
    type: String,
    enum: ['morning', 'afternoon', 'evening', 'night']
  },
  department: {
    type: String,
    trim: true
  },
  
  // Contact information
  phoneNumber: {
    type: String,
    trim: true
  },
  email: {
    type: String,
    trim: true,
    lowercase: true
  },
  
  // Additional metadata
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
});

/**
 * Screening Session Schema
 * Represents a complete screening session from start to finish
 */
const ScreeningSessionSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: [true, 'Session ID is required'],
    unique: true,
    trim: true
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
  guideVersion: {
    type: String,
    default: '1.0.0',
    trim: true
  },
  
  // Session status
  status: {
    type: String,
    enum: ['started', 'in-progress', 'completed', 'abandoned', 'cancelled'],
    default: 'started'
  },
  
  // Patient/Subject information
  patientInfo: PatientInfoSchema,
  
  // Screening responses
  responses: [AnswerResponseSchema],
  
  // Current state
  currentQuestionId: {
    type: String,
    trim: true
  },
  currentQuestionIndex: {
    type: Number,
    default: 0
  },
  
  // Final outcome
  finalDisposition: {
    tag: {
      type: String,
      trim: true
    },
    description: {
      type: String,
      trim: true
    },
    priority: {
      type: Number,
      min: 0,
      max: 10
    },
    recommendations: [{
      type: String,
      trim: true
    }],
    followUpRequired: {
      type: Boolean,
      default: false
    },
    followUpDate: {
      type: Date
    }
  },
  
  // Timing information
  startTime: {
    type: Date,
    default: Date.now
  },
  endTime: {
    type: Date
  },
  duration: {
    type: Number // in seconds
  },
  
  // User who conducted the screening
  conductedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Location/facility information
  location: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location'
  },
  
  // Multi-tenant support
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant'
  },
  
  // Quality assurance
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewDate: {
    type: Date
  },
  reviewNotes: {
    type: String,
    trim: true,
    maxlength: [500, 'Review notes cannot exceed 500 characters']
  },
  qualityScore: {
    type: Number,
    min: 0,
    max: 100
  },
  
  // Compliance and audit
  complianceFlags: [{
    flag: {
      type: String,
      trim: true
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical']
    },
    description: {
      type: String,
      trim: true
    }
  }],
  
  // Integration with other systems
  externalReferences: {
    sopSubmissionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SOPSubmission'
    },
    ticketNumber: {
      type: String,
      trim: true
    },
    caseNumber: {
      type: String,
      trim: true
    }
  },
  
  // Notes and comments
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
ScreeningSessionSchema.index({ sessionId: 1 });
ScreeningSessionSchema.index({ guideId: 1, status: 1 });
ScreeningSessionSchema.index({ conductedBy: 1, createdAt: -1 });
ScreeningSessionSchema.index({ tenant: 1, status: 1 });
ScreeningSessionSchema.index({ location: 1, createdAt: -1 });
ScreeningSessionSchema.index({ 'finalDisposition.tag': 1 });
ScreeningSessionSchema.index({ startTime: -1 });

// Virtual for response count
ScreeningSessionSchema.virtual('responseCount').get(function() {
  return this.responses ? this.responses.length : 0;
});

// Virtual for completion percentage
ScreeningSessionSchema.virtual('completionPercentage').get(function() {
  if (!this.responses || this.responses.length === 0) return 0;
  // This would need to be calculated based on total questions in the guide
  return Math.min(100, (this.responses.length / 10) * 100); // Assuming max 10 questions
});

// Virtual for session duration in minutes
ScreeningSessionSchema.virtual('durationMinutes').get(function() {
  if (this.duration) {
    return Math.round(this.duration / 60);
  }
  if (this.startTime && this.endTime) {
    return Math.round((this.endTime - this.startTime) / (1000 * 60));
  }
  return 0;
});

// Pre-save middleware
ScreeningSessionSchema.pre('save', function(next) {
  // Calculate duration if session is completed
  if (this.status === 'completed' && this.startTime && this.endTime && !this.duration) {
    this.duration = Math.round((this.endTime - this.startTime) / 1000);
  }
  
  // Set end time if status changed to completed
  if (this.isModified('status') && this.status === 'completed' && !this.endTime) {
    this.endTime = new Date();
  }
  
  next();
});

// Static methods
ScreeningSessionSchema.statics.findByGuide = function(guideId, tenantId = null) {
  const query = { guideId };
  if (tenantId) query.tenant = tenantId;
  return this.find(query).sort({ startTime: -1 });
};

ScreeningSessionSchema.statics.findByUser = function(userId, tenantId = null) {
  const query = { conductedBy: userId };
  if (tenantId) query.tenant = tenantId;
  return this.find(query).sort({ startTime: -1 });
};

ScreeningSessionSchema.statics.findByDisposition = function(dispositionTag, tenantId = null) {
  const query = { 'finalDisposition.tag': dispositionTag };
  if (tenantId) query.tenant = tenantId;
  return this.find(query).sort({ startTime: -1 });
};

// Instance methods
ScreeningSessionSchema.methods.addResponse = function(questionId, questionPrompt, selectedAnswer, textResponse = null, numericResponse = null) {
  const response = {
    questionId,
    questionPrompt,
    selectedAnswer,
    textResponse,
    numericResponse,
    timestamp: new Date()
  };
  
  this.responses.push(response);
  this.currentQuestionId = questionId;
  this.currentQuestionIndex = this.responses.length;
  
  return this.save();
};

ScreeningSessionSchema.methods.completeSession = function(finalDisposition) {
  this.status = 'completed';
  this.endTime = new Date();
  this.finalDisposition = finalDisposition;
  
  if (this.startTime && this.endTime) {
    this.duration = Math.round((this.endTime - this.startTime) / 1000);
  }
  
  return this.save();
};

ScreeningSessionSchema.methods.abandonSession = function(reason = null) {
  this.status = 'abandoned';
  this.endTime = new Date();
  
  if (reason) {
    this.notes = (this.notes || '') + `\nSession abandoned: ${reason}`;
  }
  
  return this.save();
};

module.exports = mongoose.model('ScreeningSession', ScreeningSessionSchema);
