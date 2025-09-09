const mongoose = require('mongoose');

/**
 * DYNAMIC COMPLIANCE RULES ENGINE SCHEMA
 * 
 * Enterprise-grade compliance rule management for USDA and other regulations.
 * Supports dynamic rule creation, validation, and enforcement.
 * 
 * Your patent-worthy compliance automation system.
 */

// Schema for rule conditions
const RuleConditionSchema = new mongoose.Schema({
  field: {
    type: String,
    required: true
  },
  operator: {
    type: String,
    enum: [
      'equals', 'not_equals', 'greater_than', 'less_than', 'greater_equal', 'less_equal',
      'contains', 'not_contains', 'starts_with', 'ends_with', 'regex',
      'in', 'not_in', 'exists', 'not_exists', 'between', 'not_between'
    ],
    required: true
  },
  value: mongoose.Schema.Types.Mixed,
  valueType: {
    type: String,
    enum: ['string', 'number', 'boolean', 'date', 'array', 'object'],
    default: 'string'
  },
  caseSensitive: {
    type: Boolean,
    default: true
  }
}, { _id: true });

// Schema for rule actions
const RuleActionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: [
      'validate', 'warn', 'block', 'require_approval', 'auto_correct',
      'notify', 'log', 'escalate', 'quarantine', 'flag'
    ],
    required: true
  },
  severity: {
    type: String,
    enum: ['critical', 'high', 'medium', 'low', 'informational'],
    default: 'medium'
  },
  message: String,
  parameters: mongoose.Schema.Types.Mixed,
  autoCorrection: {
    enabled: Boolean,
    value: mongoose.Schema.Types.Mixed,
    confidence: Number
  }
}, { _id: true });

// Schema for rule execution context
const ExecutionContextSchema = new mongoose.Schema({
  formTypes: [String], // Which form types this rule applies to
  departments: [String],
  locations: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location'
  }],
  userRoles: [String],
  timeConstraints: {
    startTime: String, // HH:MM format
    endTime: String,
    daysOfWeek: [Number], // 0-6, Sunday = 0
    dateRange: {
      start: Date,
      end: Date
    }
  },
  environmentalConditions: mongoose.Schema.Types.Mixed
}, { _id: false });

// Main Compliance Rule Schema
const ComplianceRuleSchema = new mongoose.Schema({
  // Rule identification
  ruleId: {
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
  
  // Regulatory information
  regulationType: {
    type: String,
    enum: ['usda', 'fda', 'haccp', 'iso', 'internal', 'custom'],
    required: true,
    index: true
  },
  regulationReference: String,
  regulationSection: String,
  complianceLevel: {
    type: String,
    enum: ['mandatory', 'recommended', 'best_practice'],
    default: 'mandatory'
  },
  
  // Rule logic
  conditions: {
    logic: {
      type: String,
      enum: ['AND', 'OR', 'NOT', 'XOR'],
      default: 'AND'
    },
    rules: [RuleConditionSchema]
  },
  
  // Rule actions
  actions: [RuleActionSchema],
  
  // Execution context
  context: ExecutionContextSchema,
  
  // Rule metadata
  category: {
    type: String,
    enum: [
      'temperature', 'time', 'weight', 'ph', 'documentation',
      'traceability', 'sanitation', 'personnel', 'equipment',
      'storage', 'transportation', 'labeling', 'testing'
    ],
    required: true,
    index: true
  },
  
  // Priority and ordering
  priority: {
    type: Number,
    default: 100,
    index: true
  },
  executionOrder: {
    type: Number,
    default: 100
  },
  
  // Status and lifecycle
  status: {
    type: String,
    enum: ['draft', 'active', 'inactive', 'deprecated', 'testing'],
    default: 'draft',
    index: true
  },
  version: {
    type: Number,
    default: 1
  },
  
  // Effectiveness tracking
  effectiveDate: {
    type: Date,
    default: Date.now
  },
  expiryDate: Date,
  lastExecuted: Date,
  executionCount: {
    type: Number,
    default: 0
  },
  violationCount: {
    type: Number,
    default: 0
  },
  
  // Performance metrics
  averageExecutionTime: Number, // milliseconds
  successRate: {
    type: Number,
    default: 100
  },
  
  // Dependencies
  dependsOn: [String], // Other rule IDs this rule depends on
  conflicts: [String], // Rule IDs that conflict with this rule
  
  // Multi-tenant support
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant',
    required: true,
    index: true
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
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvalDate: Date,
  
  // Change history
  changeHistory: [{
    version: Number,
    changes: mongoose.Schema.Types.Mixed,
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    changeDate: {
      type: Date,
      default: Date.now
    },
    reason: String
  }],
  
  // Testing and validation
  testCases: [{
    name: String,
    input: mongoose.Schema.Types.Mixed,
    expectedOutput: mongoose.Schema.Types.Mixed,
    lastTested: Date,
    passed: Boolean
  }],
  
  // Documentation
  documentation: {
    purpose: String,
    implementation: String,
    examples: [mongoose.Schema.Types.Mixed],
    troubleshooting: String
  },
  
  // Tags and metadata
  tags: [String],
  metadata: mongoose.Schema.Types.Mixed
}, {
  timestamps: true
});

// Indexes for performance
ComplianceRuleSchema.index({ regulationType: 1, status: 1 });
ComplianceRuleSchema.index({ category: 1, priority: 1 });
ComplianceRuleSchema.index({ tenant: 1, status: 1 });
ComplianceRuleSchema.index({ effectiveDate: 1, expiryDate: 1 });
ComplianceRuleSchema.index({ 'context.formTypes': 1 });
ComplianceRuleSchema.index({ name: 1 });

// Pre-save middleware
ComplianceRuleSchema.pre('save', function(next) {
  // Update execution order based on priority
  if (this.isModified('priority')) {
    this.executionOrder = this.priority;
  }
  
  // Validate rule logic
  if (this.isModified('conditions')) {
    // Add validation logic here
  }
  
  next();
});

// Methods
ComplianceRuleSchema.methods.execute = async function(data, context = {}) {
  const startTime = Date.now();
  
  try {
    // Check if rule is applicable
    if (!this.isApplicable(context)) {
      return { applicable: false };
    }
    
    // Evaluate conditions
    const conditionResult = this.evaluateConditions(data);
    
    // Execute actions if conditions are met
    let actionResults = [];
    if (conditionResult.passed) {
      actionResults = await this.executeActions(data, context);
    }
    
    // Update metrics
    this.executionCount += 1;
    this.lastExecuted = new Date();
    this.averageExecutionTime = this.averageExecutionTime 
      ? (this.averageExecutionTime + (Date.now() - startTime)) / 2
      : Date.now() - startTime;
    
    if (!conditionResult.passed) {
      this.violationCount += 1;
    }
    
    await this.save();
    
    return {
      applicable: true,
      passed: conditionResult.passed,
      conditions: conditionResult,
      actions: actionResults,
      executionTime: Date.now() - startTime
    };
    
  } catch (error) {
    console.error(`Error executing rule ${this.ruleId}:`, error);
    return {
      applicable: true,
      passed: false,
      error: error.message,
      executionTime: Date.now() - startTime
    };
  }
};

ComplianceRuleSchema.methods.isApplicable = function(context) {
  // Check form types
  if (this.context.formTypes && this.context.formTypes.length > 0) {
    if (!context.formType || !this.context.formTypes.includes(context.formType)) {
      return false;
    }
  }
  
  // Check time constraints
  if (this.context.timeConstraints) {
    const now = new Date();
    const constraints = this.context.timeConstraints;
    
    // Check date range
    if (constraints.dateRange) {
      if (constraints.dateRange.start && now < constraints.dateRange.start) return false;
      if (constraints.dateRange.end && now > constraints.dateRange.end) return false;
    }
    
    // Check days of week
    if (constraints.daysOfWeek && constraints.daysOfWeek.length > 0) {
      if (!constraints.daysOfWeek.includes(now.getDay())) return false;
    }
    
    // Check time of day
    if (constraints.startTime && constraints.endTime) {
      const currentTime = now.toTimeString().substr(0, 5);
      if (currentTime < constraints.startTime || currentTime > constraints.endTime) {
        return false;
      }
    }
  }
  
  return true;
};

ComplianceRuleSchema.methods.evaluateConditions = function(data) {
  if (!this.conditions || !this.conditions.rules || this.conditions.rules.length === 0) {
    return { passed: true, details: [] };
  }
  
  const results = this.conditions.rules.map(rule => this.evaluateCondition(rule, data));
  const logic = this.conditions.logic || 'AND';
  
  let passed;
  switch (logic) {
    case 'AND':
      passed = results.every(r => r.passed);
      break;
    case 'OR':
      passed = results.some(r => r.passed);
      break;
    case 'NOT':
      passed = !results.every(r => r.passed);
      break;
    case 'XOR':
      passed = results.filter(r => r.passed).length === 1;
      break;
    default:
      passed = results.every(r => r.passed);
  }
  
  return { passed, details: results, logic };
};

ComplianceRuleSchema.methods.evaluateCondition = function(condition, data) {
  const fieldValue = this.getFieldValue(data, condition.field);
  const conditionValue = condition.value;
  const operator = condition.operator;
  
  let passed = false;
  
  switch (operator) {
    case 'equals':
      passed = fieldValue === conditionValue;
      break;
    case 'not_equals':
      passed = fieldValue !== conditionValue;
      break;
    case 'greater_than':
      passed = Number(fieldValue) > Number(conditionValue);
      break;
    case 'less_than':
      passed = Number(fieldValue) < Number(conditionValue);
      break;
    case 'greater_equal':
      passed = Number(fieldValue) >= Number(conditionValue);
      break;
    case 'less_equal':
      passed = Number(fieldValue) <= Number(conditionValue);
      break;
    case 'contains':
      passed = String(fieldValue).includes(String(conditionValue));
      break;
    case 'not_contains':
      passed = !String(fieldValue).includes(String(conditionValue));
      break;
    case 'in':
      passed = Array.isArray(conditionValue) && conditionValue.includes(fieldValue);
      break;
    case 'not_in':
      passed = Array.isArray(conditionValue) && !conditionValue.includes(fieldValue);
      break;
    case 'exists':
      passed = fieldValue !== undefined && fieldValue !== null;
      break;
    case 'not_exists':
      passed = fieldValue === undefined || fieldValue === null;
      break;
    case 'regex':
      try {
        const regex = new RegExp(conditionValue, condition.caseSensitive ? 'g' : 'gi');
        passed = regex.test(String(fieldValue));
      } catch (e) {
        passed = false;
      }
      break;
    default:
      passed = false;
  }
  
  return {
    passed,
    condition: condition.field,
    operator,
    expected: conditionValue,
    actual: fieldValue
  };
};

ComplianceRuleSchema.methods.getFieldValue = function(data, fieldPath) {
  return fieldPath.split('.').reduce((obj, key) => obj && obj[key], data);
};

ComplianceRuleSchema.methods.executeActions = async function(data, context) {
  const results = [];
  
  for (const action of this.actions) {
    try {
      const result = await this.executeAction(action, data, context);
      results.push(result);
    } catch (error) {
      results.push({
        type: action.type,
        success: false,
        error: error.message
      });
    }
  }
  
  return results;
};

ComplianceRuleSchema.methods.executeAction = async function(action, data, context) {
  // Implementation would depend on your specific action handlers
  // This is a placeholder for the action execution logic
  
  return {
    type: action.type,
    success: true,
    message: action.message,
    severity: action.severity
  };
};

// Static methods
ComplianceRuleSchema.statics.getActiveRules = function(filters = {}) {
  const query = { status: 'active', ...filters };
  
  // Check effective dates
  const now = new Date();
  query.effectiveDate = { $lte: now };
  query.$or = [
    { expiryDate: { $exists: false } },
    { expiryDate: null },
    { expiryDate: { $gt: now } }
  ];
  
  return this.find(query).sort({ priority: 1, executionOrder: 1 });
};

ComplianceRuleSchema.statics.executeRulesForForm = async function(formType, data, context = {}) {
  const rules = await this.getActiveRules({ 
    'context.formTypes': formType,
    tenant: context.tenantId 
  });
  
  const results = [];
  
  for (const rule of rules) {
    const result = await rule.execute(data, { ...context, formType });
    if (result.applicable) {
      results.push({
        ruleId: rule.ruleId,
        ruleName: rule.name,
        ...result
      });
    }
  }
  
  return results;
};

module.exports = mongoose.model('ComplianceRule', ComplianceRuleSchema);