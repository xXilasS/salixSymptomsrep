const mongoose = require('mongoose');

/**
 * TENANT MODEL - Multi-Tenant SaaS Architecture
 * Supports: Multiple companies, subscription management, feature flags
 */
const tenantSchema = new mongoose.Schema({
  // Company information
  companyName: {
    type: String,
    required: true,
    maxlength: 100
  },
  subdomain: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    match: /^[a-z0-9-]+$/,
    maxlength: 50
  },
  domain: String, // Custom domain (premium feature)

  // Contact information
  contact: {
    primaryEmail: {
      type: String,
      required: true
    },
    phone: String,
    website: String,

    // Billing contact
    billingEmail: String,
    billingPhone: String,

    // Technical contact
    techEmail: String,
    techPhone: String
  },

  // Company details
  details: {
    industry: {
      type: String,
      enum: [
        'meat_processing',
        'food_manufacturing',
        'restaurant',
        'healthcare',
        'pharmaceutical',
        'manufacturing',
        'other'
      ],
      default: 'meat_processing'
    },
    size: {
      type: String,
      enum: ['small', 'medium', 'large', 'enterprise'],
      default: 'small'
    },
    employeeCount: Number,
    foundedYear: Number,
    description: String
  },

  // Subscription & billing
  subscription: {
    plan: {
      type: String,
      enum: ['trial', 'basic', 'professional', 'enterprise', 'custom'],
      default: 'trial'
    },
    status: {
      type: String,
      enum: ['active', 'suspended', 'cancelled', 'expired'],
      default: 'active'
    },
    startDate: {
      type: Date,
      default: Date.now
    },
    endDate: Date,
    trialEndDate: Date,

    // Billing
    billingCycle: {
      type: String,
      enum: ['monthly', 'yearly'],
      default: 'monthly'
    },
    nextBillingDate: Date,
    lastPaymentDate: Date,

    // Usage limits
    limits: {
      users: { type: Number, default: 5 },
      locations: { type: Number, default: 1 },
      sopSubmissions: { type: Number, default: 100 },
      storageGB: { type: Number, default: 1 },
      apiCalls: { type: Number, default: 1000 }
    },

    // Current usage
    usage: {
      users: { type: Number, default: 0 },
      locations: { type: Number, default: 0 },
      sopSubmissions: { type: Number, default: 0 },
      storageGB: { type: Number, default: 0 },
      apiCalls: { type: Number, default: 0 }
    }
  },

  // Feature flags
  features: {
    // Core features
    sopManagement: { type: Boolean, default: true },
    userManagement: { type: Boolean, default: true },
    basicReporting: { type: Boolean, default: true },

    // Professional features
    multiLocation: { type: Boolean, default: false },
    advancedAnalytics: { type: Boolean, default: false },
    digitalSignatures: { type: Boolean, default: false },
    apiAccess: { type: Boolean, default: false },

    // Enterprise features
    ssoIntegration: { type: Boolean, default: false },
    customBranding: { type: Boolean, default: false },
    advancedSecurity: { type: Boolean, default: false },
    dedicatedSupport: { type: Boolean, default: false },
    customIntegrations: { type: Boolean, default: false },

    // Add-on features
    offlineMode: { type: Boolean, default: false },
    mobileApp: { type: Boolean, default: false },
    voiceNotes: { type: Boolean, default: false },
    barcodeScanning: { type: Boolean, default: false },
    trainingModule: { type: Boolean, default: false }
  },

  // Customization
  branding: {
    logoUrl: String,
    primaryColor: { type: String, default: '#2563eb' },
    secondaryColor: { type: String, default: '#64748b' },
    accentColor: { type: String, default: '#10b981' },
    fontFamily: { type: String, default: 'Inter, sans-serif' },
    customCSS: String
  },

  // Settings
  settings: {
    timezone: { type: String, default: 'America/New_York' },
    dateFormat: { type: String, default: 'MM/DD/YYYY' },
    currency: { type: String, default: 'USD' },
    language: { type: String, default: 'en' },

    // Security settings
    passwordPolicy: {
      minLength: { type: Number, default: 8 },
      requireUppercase: { type: Boolean, default: true },
      requireNumbers: { type: Boolean, default: true },
      requireSymbols: { type: Boolean, default: false }
    },

    // Data retention
    dataRetention: {
      sopRetentionDays: { type: Number, default: 2555 }, // 7 years
      auditLogRetentionDays: { type: Number, default: 2555 },
      backupRetentionDays: { type: Number, default: 90 }
    }
  },

  // Status
  status: {
    isActive: { type: Boolean, default: true },
    isSetupComplete: { type: Boolean, default: false },
    lastLoginAt: Date,
    lastActivityAt: Date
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
tenantSchema.index({ subdomain: 1 }, { unique: true });
tenantSchema.index({ companyName: 1 });
tenantSchema.index({ 'subscription.status': 1 });
tenantSchema.index({ 'status.isActive': 1 });
tenantSchema.index({ createdAt: -1 });

// Update timestamp on save
tenantSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Tenant', tenantSchema);
