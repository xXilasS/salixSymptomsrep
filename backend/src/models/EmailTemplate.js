const mongoose = require('mongoose');

/**
 * EMAIL TEMPLATE MODEL - Professional Email Templates
 * Supports: Dynamic content, multi-language, branding customization
 */
const emailTemplateSchema = new mongoose.Schema({
  // Template identification
  name: {
    type: String,
    required: true,
    unique: true,
    maxlength: 100
  },
  type: {
    type: String,
    required: true,
    enum: [
      'sop_submitted',
      'sop_approved',
      'sop_rejected',
      'sop_needs_correction',
      'sop_overdue',
      'daily_summary',
      'weekly_report',
      'welcome_user',
      'password_reset',
      'compliance_alert',
      'deadline_reminder',
      'system_maintenance'
    ]
  },

  // Template content
  subject: {
    type: String,
    required: true,
    maxlength: 200
  },
  htmlContent: {
    type: String,
    required: true
  },
  textContent: {
    type: String,
    required: true
  },

  // Template variables (for dynamic content)
  variables: [{
    name: String,        // {{userName}}, {{sopTitle}}, etc.
    description: String, // What this variable represents
    required: Boolean,
    defaultValue: String
  }],

  // Branding & styling
  branding: {
    logoUrl: String,
    primaryColor: { type: String, default: '#2563eb' },
    secondaryColor: { type: String, default: '#64748b' },
    fontFamily: { type: String, default: 'Arial, sans-serif' },
    companyName: String,
    footerText: String
  },

  // Multi-language support
  language: {
    type: String,
    default: 'en',
    enum: ['en', 'es', 'fr'] // Expandable
  },

  // Template settings
  settings: {
    isActive: { type: Boolean, default: true },
    isDefault: { type: Boolean, default: false },
    priority: { type: Number, default: 0 },
    category: String,
    tags: [String]
  },

  // Multi-tenant support
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant'
  },

  // Version control
  version: {
    type: Number,
    default: 1
  },
  previousVersions: [{
    version: Number,
    htmlContent: String,
    textContent: String,
    subject: String,
    updatedAt: Date,
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],

  // Usage statistics
  stats: {
    timesSent: { type: Number, default: 0 },
    lastSent: Date,
    openRate: { type: Number, default: 0 },
    clickRate: { type: Number, default: 0 }
  },

  // Audit trail
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes
emailTemplateSchema.index({ type: 1, tenant: 1 });
emailTemplateSchema.index({ name: 1, tenant: 1 }, { unique: true });
emailTemplateSchema.index({ 'settings.isActive': 1 });
emailTemplateSchema.index({ language: 1 });

// Update timestamp on save
emailTemplateSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Method to render template with variables
emailTemplateSchema.methods.render = function(variables = {}) {
  let html = this.htmlContent;
  let text = this.textContent;
  let subject = this.subject;

  // Replace variables in content
  Object.keys(variables).forEach(key => {
    const regex = new RegExp(`{{${key}}}`, 'g');
    const value = variables[key] || '';

    html = html.replace(regex, value);
    text = text.replace(regex, value);
    subject = subject.replace(regex, value);
  });

  return {
    subject,
    html,
    text
  };
};

module.exports = mongoose.model('EmailTemplate', emailTemplateSchema);
