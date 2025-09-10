/**
 * 🩺 Symptom Screening Tenant Model
 * Multi-tenant support for the symptom screening system
 */

const mongoose = require('mongoose');
const { getSymptomScreeningDB } = require('../../config/symptomScreeningDb');

/**
 * Tenant Schema for Symptom Screening System
 */
const TenantSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a tenant name'],
    trim: true,
    maxlength: [100, 'Tenant name cannot be more than 100 characters']
  },
  slug: {
    type: String,
    required: [true, 'Please provide a tenant slug'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens']
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot be more than 500 characters']
  },
  
  // Organization details
  organization: {
    type: {
      type: String,
      enum: ['healthcare', 'food-safety', 'manufacturing', 'other'],
      default: 'healthcare'
    },
    industry: String,
    size: {
      type: String,
      enum: ['small', 'medium', 'large', 'enterprise']
    },
    country: String,
    timezone: {
      type: String,
      default: 'UTC'
    }
  },
  
  // Contact information
  contact: {
    email: {
      type: String,
      required: [true, 'Please provide a contact email'],
      lowercase: true,
      trim: true
    },
    phone: String,
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String
    }
  },
  
  // Subscription and billing
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'basic', 'professional', 'enterprise'],
      default: 'free'
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'suspended', 'cancelled'],
      default: 'active'
    },
    startDate: {
      type: Date,
      default: Date.now
    },
    endDate: Date,
    maxUsers: {
      type: Number,
      default: 5
    },
    maxScreenings: {
      type: Number,
      default: 100
    }
  },
  
  // Features and permissions
  features: {
    customGuides: {
      type: Boolean,
      default: false
    },
    analytics: {
      type: Boolean,
      default: false
    },
    apiAccess: {
      type: Boolean,
      default: false
    },
    whiteLabeling: {
      type: Boolean,
      default: false
    },
    ssoIntegration: {
      type: Boolean,
      default: false
    }
  },
  
  // Branding
  branding: {
    logo: String,
    primaryColor: {
      type: String,
      default: '#0d9488' // Teal-600
    },
    secondaryColor: {
      type: String,
      default: '#0f766e' // Teal-700
    },
    customDomain: String
  },
  
  // Settings
  settings: {
    language: {
      type: String,
      default: 'en'
    },
    dateFormat: {
      type: String,
      default: 'MM/DD/YYYY'
    },
    timeFormat: {
      type: String,
      default: '12h'
    },
    notifications: {
      email: {
        type: Boolean,
        default: true
      },
      sms: {
        type: Boolean,
        default: false
      }
    },
    security: {
      passwordPolicy: {
        minLength: {
          type: Number,
          default: 8
        },
        requireUppercase: {
          type: Boolean,
          default: true
        },
        requireNumbers: {
          type: Boolean,
          default: true
        },
        requireSymbols: {
          type: Boolean,
          default: false
        }
      },
      sessionTimeout: {
        type: Number,
        default: 30 // minutes
      },
      twoFactorAuth: {
        type: Boolean,
        default: false
      }
    }
  },
  
  // Status
  isActive: {
    type: Boolean,
    default: true
  },
  
  // Usage statistics
  usage: {
    totalUsers: {
      type: Number,
      default: 0
    },
    totalScreenings: {
      type: Number,
      default: 0
    },
    lastActivity: Date
  },
  
  // Metadata
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
TenantSchema.index({ slug: 1 });
TenantSchema.index({ 'subscription.status': 1 });
TenantSchema.index({ isActive: 1 });
TenantSchema.index({ createdAt: -1 });

// Virtual for subscription active status
TenantSchema.virtual('isSubscriptionActive').get(function() {
  return this.subscription.status === 'active' && 
         (!this.subscription.endDate || this.subscription.endDate > new Date());
});

// Virtual for usage percentage
TenantSchema.virtual('userUsagePercentage').get(function() {
  if (this.subscription.maxUsers === 0) return 0;
  return Math.round((this.usage.totalUsers / this.subscription.maxUsers) * 100);
});

TenantSchema.virtual('screeningUsagePercentage').get(function() {
  if (this.subscription.maxScreenings === 0) return 0;
  return Math.round((this.usage.totalScreenings / this.subscription.maxScreenings) * 100);
});

// Pre-save middleware
TenantSchema.pre('save', function(next) {
  // Generate slug from name if not provided
  if (!this.slug && this.name) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  }
  next();
});

// Instance methods
TenantSchema.methods.canCreateUser = function() {
  return this.usage.totalUsers < this.subscription.maxUsers;
};

TenantSchema.methods.canCreateScreening = function() {
  return this.usage.totalScreenings < this.subscription.maxScreenings;
};

TenantSchema.methods.incrementUserCount = function() {
  this.usage.totalUsers += 1;
  this.usage.lastActivity = new Date();
  return this.save();
};

TenantSchema.methods.decrementUserCount = function() {
  this.usage.totalUsers = Math.max(0, this.usage.totalUsers - 1);
  return this.save();
};

TenantSchema.methods.incrementScreeningCount = function() {
  this.usage.totalScreenings += 1;
  this.usage.lastActivity = new Date();
  return this.save();
};

TenantSchema.methods.updateActivity = function() {
  this.usage.lastActivity = new Date();
  return this.save();
};

// Static methods
TenantSchema.statics.findBySlug = function(slug) {
  return this.findOne({ slug: slug.toLowerCase(), isActive: true });
};

TenantSchema.statics.findActive = function() {
  return this.find({ isActive: true }).sort({ createdAt: -1 });
};

TenantSchema.statics.findBySubscriptionStatus = function(status) {
  return this.find({ 'subscription.status': status, isActive: true });
};

// Create model using the symptom screening database connection
let ScreeningTenant;

try {
  const db = getSymptomScreeningDB();
  ScreeningTenant = db.model('Tenant', TenantSchema);
} catch (error) {
  // If connection not ready, create a function to get the model later
  ScreeningTenant = null;
}

/**
 * Get the Tenant model with proper database connection
 */
const getScreeningTenantModel = () => {
  if (!ScreeningTenant) {
    const db = getSymptomScreeningDB();
    ScreeningTenant = db.model('Tenant', TenantSchema);
  }
  return ScreeningTenant;
};

module.exports = getScreeningTenantModel;
