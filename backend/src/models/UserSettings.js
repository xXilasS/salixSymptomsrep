const mongoose = require('mongoose');

/**
 * USER SETTINGS & PREFERENCES SCHEMA
 * 
 * Comprehensive user customization and preference management.
 * Supports personalized workflows and UI customization.
 * 
 * Enterprise-grade user experience management.
 */

// Schema for dashboard widget configuration
const DashboardWidgetSchema = new mongoose.Schema({
  widgetId: {
    type: String,
    required: true
  },
  position: {
    x: Number,
    y: Number,
    width: Number,
    height: Number
  },
  visible: {
    type: Boolean,
    default: true
  },
  config: mongoose.Schema.Types.Mixed
}, { _id: true });

// Schema for form preferences
const FormPreferencesSchema = new mongoose.Schema({
  formType: String,
  defaultValues: mongoose.Schema.Types.Mixed,
  fieldVisibility: mongoose.Schema.Types.Mixed,
  autoSaveInterval: {
    type: Number,
    default: 30 // seconds
  },
  validationLevel: {
    type: String,
    enum: ['strict', 'normal', 'lenient'],
    default: 'normal'
  }
}, { _id: false });

// Schema for notification preferences
const NotificationPreferencesSchema = new mongoose.Schema({
  email: {
    enabled: { type: Boolean, default: true },
    frequency: {
      type: String,
      enum: ['immediate', 'hourly', 'daily', 'weekly'],
      default: 'immediate'
    },
    types: [{
      type: String,
      enum: ['submission', 'approval', 'rejection', 'reminder', 'system', 'security']
    }]
  },
  inApp: {
    enabled: { type: Boolean, default: true },
    sound: { type: Boolean, default: false },
    desktop: { type: Boolean, default: true }
  },
  sms: {
    enabled: { type: Boolean, default: false },
    emergencyOnly: { type: Boolean, default: true }
  }
}, { _id: false });

// Schema for UI theme and appearance
const UIPreferencesSchema = new mongoose.Schema({
  theme: {
    type: String,
    enum: ['light', 'dark', 'auto', 'high-contrast'],
    default: 'light'
  },
  colorScheme: {
    type: String,
    enum: ['blue', 'green', 'purple', 'orange', 'red', 'custom'],
    default: 'blue'
  },
  fontSize: {
    type: String,
    enum: ['small', 'medium', 'large', 'extra-large'],
    default: 'medium'
  },
  density: {
    type: String,
    enum: ['compact', 'comfortable', 'spacious'],
    default: 'comfortable'
  },
  sidebarCollapsed: {
    type: Boolean,
    default: false
  },
  language: {
    type: String,
    default: 'en'
  },
  timezone: {
    type: String,
    default: 'UTC'
  },
  dateFormat: {
    type: String,
    enum: ['MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD'],
    default: 'MM/DD/YYYY'
  },
  timeFormat: {
    type: String,
    enum: ['12h', '24h'],
    default: '12h'
  }
}, { _id: false });

// Schema for workflow preferences
const WorkflowPreferencesSchema = new mongoose.Schema({
  defaultLocation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location'
  },
  defaultDepartment: String,
  autoSubmit: {
    type: Boolean,
    default: false
  },
  requireSignature: {
    type: Boolean,
    default: true
  },
  showAdvancedOptions: {
    type: Boolean,
    default: false
  },
  quickActions: [String], // Array of frequently used actions
  favoriteTemplates: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SOPTemplate'
  }]
}, { _id: false });

// Main User Settings Schema
const UserSettingsSchema = new mongoose.Schema({
  // User reference
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },
  
  // Multi-tenant support
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant',
    required: true
  },
  
  // Preference categories
  ui: UIPreferencesSchema,
  notifications: NotificationPreferencesSchema,
  workflow: WorkflowPreferencesSchema,
  forms: [FormPreferencesSchema],
  
  // Dashboard configuration
  dashboard: {
    layout: {
      type: String,
      enum: ['grid', 'list', 'cards'],
      default: 'grid'
    },
    widgets: [DashboardWidgetSchema],
    refreshInterval: {
      type: Number,
      default: 300 // seconds
    }
  },
  
  // Security preferences
  security: {
    sessionTimeout: {
      type: Number,
      default: 3600 // seconds
    },
    requireMFA: {
      type: Boolean,
      default: false
    },
    passwordReminder: {
      type: Boolean,
      default: true
    }
  },
  
  // Accessibility preferences
  accessibility: {
    screenReader: {
      type: Boolean,
      default: false
    },
    keyboardNavigation: {
      type: Boolean,
      default: false
    },
    reducedMotion: {
      type: Boolean,
      default: false
    },
    highContrast: {
      type: Boolean,
      default: false
    }
  },
  
  // Custom settings (extensible)
  custom: mongoose.Schema.Types.Mixed,
  
  // Metadata
  lastLogin: Date,
  loginCount: {
    type: Number,
    default: 0
  },
  settingsVersion: {
    type: Number,
    default: 1
  }
}, {
  timestamps: true
});

// Indexes
UserSettingsSchema.index({ tenant: 1 });
UserSettingsSchema.index({ 'ui.theme': 1 });
UserSettingsSchema.index({ lastLogin: 1 });

// Pre-save middleware
UserSettingsSchema.pre('save', function(next) {
  if (this.isModified('ui') || this.isModified('notifications') || this.isModified('workflow')) {
    this.settingsVersion += 1;
  }
  next();
});

// Methods
UserSettingsSchema.methods.updatePreference = function(category, key, value) {
  if (this[category]) {
    this[category][key] = value;
    return this.save();
  }
  return Promise.reject(new Error(`Invalid preference category: ${category}`));
};

UserSettingsSchema.methods.addFavoriteTemplate = function(templateId) {
  if (!this.workflow.favoriteTemplates.includes(templateId)) {
    this.workflow.favoriteTemplates.push(templateId);
    return this.save();
  }
  return Promise.resolve(this);
};

UserSettingsSchema.methods.removeFavoriteTemplate = function(templateId) {
  this.workflow.favoriteTemplates = this.workflow.favoriteTemplates.filter(
    id => !id.equals(templateId)
  );
  return this.save();
};

UserSettingsSchema.statics.getOrCreateSettings = async function(userId, tenantId) {
  let settings = await this.findOne({ user: userId, tenant: tenantId });
  
  if (!settings) {
    settings = await this.create({
      user: userId,
      tenant: tenantId,
      ui: {},
      notifications: {},
      workflow: {},
      forms: [],
      dashboard: { widgets: [] },
      security: {},
      accessibility: {},
      custom: {}
    });
  }
  
  return settings;
};

module.exports = mongoose.model('UserSettings', UserSettingsSchema);