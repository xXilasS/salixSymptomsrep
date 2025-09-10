const mongoose = require('mongoose');

/**
 * Answer Schema for symptom guide questions
 */
const AnswerSchema = new mongoose.Schema({
  label: {
    type: String,
    required: [true, 'Answer label is required'],
    trim: true,
    maxlength: [200, 'Answer label cannot exceed 200 characters']
  },
  value: {
    type: String,
    trim: true,
    maxlength: [100, 'Answer value cannot exceed 100 characters']
  },
  next: {
    type: String, // Question ID to navigate to next
    default: null
  },
  dispositionTag: {
    type: String,
    enum: [
      // Emergency dispositions
      'ER_NOW',
      'CALL_911',
      'URGENT_CARE_NOW',
      
      // Triage dispositions
      'NURSE_TRIAGE_IMMEDIATE',
      'NURSE_TRIAGE_WITHIN_1HR',
      'NURSE_TRIAGE_WITHIN_4HR',
      
      // Appointment dispositions
      'APPT_WITHIN_24_48H_PCP',
      'APPT_WITHIN_1_WEEK_PCP',
      'APPT_WITHIN_2_WEEKS_SPECIALIST',
      
      // Self-care dispositions
      'SELF_CARE_HOME_REMEDIES',
      'MONITOR_SYMPTOMS',
      'FOLLOW_UP_IF_WORSENS',
      
      // Information dispositions
      'HEALTH_EDUCATION',
      'PREVENTIVE_CARE_INFO',
      
      // Custom dispositions for food safety (extending for Salix integration)
      'CRITICAL_TEMP_VIOLATION',
      'TEMP_ALERT_REQUIRED',
      'SAFE_TEMPERATURE',
      'CRITICAL_MISLABELING',
      'DOCUMENTATION_REQUIRED',
      'VERIFICATION_COMPLETE',
      'IMMEDIATE_CORRECTIVE_ACTION',
      'CCP_COMPLIANT',
      'COMPLIANCE_VIOLATION',
      'COMPLIANCE_APPROVED'
    ],
    default: null
  },
  priority: {
    type: Number,
    default: 0,
    min: 0,
    max: 10
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
});

/**
 * Question Schema for symptom guides
 */
const QuestionSchema = new mongoose.Schema({
  id: {
    type: String,
    required: [true, 'Question ID is required'],
    trim: true,
    maxlength: [50, 'Question ID cannot exceed 50 characters']
  },
  prompt: {
    type: String,
    required: [true, 'Question prompt is required'],
    trim: true,
    maxlength: [500, 'Question prompt cannot exceed 500 characters']
  },
  type: {
    type: String,
    enum: ['single-choice', 'multiple-choice', 'yes-no', 'text-input', 'numeric-input'],
    default: 'single-choice'
  },
  answers: [AnswerSchema],
  required: {
    type: Boolean,
    default: true
  },
  helpText: {
    type: String,
    trim: true,
    maxlength: [300, 'Help text cannot exceed 300 characters']
  },
  validationRules: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
});

/**
 * Symptom Guide Schema
 * Represents a complete screening guide with questions and flow logic
 */
const SymptomGuideSchema = new mongoose.Schema({
  id: {
    type: String,
    required: [true, 'Guide ID is required'],
    unique: true,
    trim: true,
    maxlength: [100, 'Guide ID cannot exceed 100 characters']
  },
  title: {
    type: String,
    required: [true, 'Guide title is required'],
    trim: true,
    maxlength: [200, 'Guide title cannot exceed 200 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'Guide description cannot exceed 1000 characters']
  },
  category: {
    type: String,
    enum: [
      'general',
      'emergency',
      'pediatric',
      'geriatric',
      'mental-health',
      'chronic-conditions',
      'preventive-care',
      'food-safety', // For Salix integration
      'compliance',  // For Salix integration
      'temperature-monitoring',
      'species-verification',
      'haccp-process'
    ],
    default: 'general'
  },
  synonyms: [{
    type: String,
    trim: true,
    maxlength: [50, 'Synonym cannot exceed 50 characters']
  }],
  keywords: [{
    type: String,
    trim: true,
    maxlength: [50, 'Keyword cannot exceed 50 characters']
  }],
  questions: [QuestionSchema],
  version: {
    type: String,
    default: '1.0.0',
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isPublished: {
    type: Boolean,
    default: false
  },
  priority: {
    type: Number,
    default: 0,
    min: 0,
    max: 10
  },
  estimatedDuration: {
    type: Number, // in minutes
    default: 5,
    min: 1,
    max: 60
  },
  
  // Audit fields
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
  approvalDate: {
    type: Date
  },
  
  // Multi-tenant support
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant'
  },
  
  // Usage statistics
  usageCount: {
    type: Number,
    default: 0
  },
  lastUsed: {
    type: Date
  },
  
  // Compliance and regulatory
  regulatoryCompliance: {
    required: {
      type: Boolean,
      default: false
    },
    standards: [{
      type: String,
      enum: ['HIPAA', 'FDA', 'USDA', 'HACCP', 'ISO', 'Joint Commission']
    }],
    notes: {
      type: String,
      maxlength: [500, 'Compliance notes cannot exceed 500 characters']
    }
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
SymptomGuideSchema.index({ id: 1 });
SymptomGuideSchema.index({ category: 1, isActive: 1 });
SymptomGuideSchema.index({ tenant: 1, isActive: 1 });
SymptomGuideSchema.index({ keywords: 1 });
SymptomGuideSchema.index({ synonyms: 1 });
SymptomGuideSchema.index({ createdAt: -1 });

// Virtual for question count
SymptomGuideSchema.virtual('questionCount').get(function() {
  return this.questions ? this.questions.length : 0;
});

// Virtual for total possible answers
SymptomGuideSchema.virtual('totalAnswers').get(function() {
  if (!this.questions) return 0;
  return this.questions.reduce((total, question) => {
    return total + (question.answers ? question.answers.length : 0);
  }, 0);
});

// Pre-save middleware
SymptomGuideSchema.pre('save', function(next) {
  // Update lastUsed if usageCount increased
  if (this.isModified('usageCount')) {
    this.lastUsed = new Date();
  }
  
  // Validate question flow
  if (this.questions && this.questions.length > 0) {
    const questionIds = this.questions.map(q => q.id);
    
    // Check for duplicate question IDs
    const duplicates = questionIds.filter((id, index) => questionIds.indexOf(id) !== index);
    if (duplicates.length > 0) {
      return next(new Error(`Duplicate question IDs found: ${duplicates.join(', ')}`));
    }
    
    // Validate next question references
    for (const question of this.questions) {
      if (question.answers) {
        for (const answer of question.answers) {
          if (answer.next && !questionIds.includes(answer.next)) {
            return next(new Error(`Question "${question.id}" references non-existent question "${answer.next}"`));
          }
        }
      }
    }
  }
  
  next();
});

// Static methods
SymptomGuideSchema.statics.findByCategory = function(category, tenantId = null) {
  const query = { category, isActive: true };
  if (tenantId) query.tenant = tenantId;
  return this.find(query).sort({ priority: -1, title: 1 });
};

SymptomGuideSchema.statics.searchGuides = function(searchTerm, tenantId = null) {
  const query = {
    isActive: true,
    $or: [
      { title: { $regex: searchTerm, $options: 'i' } },
      { description: { $regex: searchTerm, $options: 'i' } },
      { keywords: { $in: [new RegExp(searchTerm, 'i')] } },
      { synonyms: { $in: [new RegExp(searchTerm, 'i')] } }
    ]
  };
  if (tenantId) query.tenant = tenantId;
  return this.find(query).sort({ priority: -1, usageCount: -1 });
};

// Instance methods
SymptomGuideSchema.methods.incrementUsage = function() {
  this.usageCount += 1;
  this.lastUsed = new Date();
  return this.save();
};

SymptomGuideSchema.methods.getFirstQuestion = function() {
  return this.questions && this.questions.length > 0 ? this.questions[0] : null;
};

SymptomGuideSchema.methods.getQuestionById = function(questionId) {
  return this.questions ? this.questions.find(q => q.id === questionId) : null;
};

module.exports = mongoose.model('SymptomGuide', SymptomGuideSchema);
