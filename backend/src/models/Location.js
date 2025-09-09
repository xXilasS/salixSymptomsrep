const mongoose = require('mongoose');

/**
 * LOCATION MODEL - Multi-Location Support
 * Supports: Multiple facilities, location-specific SOPs, compliance tracking
 */
const locationSchema = new mongoose.Schema({
  // Basic location info
  name: {
    type: String,
    required: true,
    maxlength: 100
  },
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    maxlength: 10
  },
  type: {
    type: String,
    required: true,
    enum: [
      'meat_processing',
      'slaughterhouse',
      'packaging',
      'storage',
      'distribution',
      'retail',
      'headquarters',
      'laboratory'
    ]
  },

  // Address information
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: { type: String, default: 'USA' },
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },

  // Contact information
  contact: {
    phone: String,
    email: String,
    fax: String,
    website: String,
    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },

  // Compliance & certifications
  compliance: {
    usdaEstablishment: String,    // USDA establishment number
    haccp: {
      certified: Boolean,
      certificationDate: Date,
      expirationDate: Date,
      certifyingBody: String
    },
    organic: {
      certified: Boolean,
      certificationNumber: String,
      certifyingBody: String
    },
    halal: {
      certified: Boolean,
      certificationNumber: String
    },
    kosher: {
      certified: Boolean,
      certificationNumber: String
    },
    customCertifications: [{
      name: String,
      number: String,
      issuedBy: String,
      issuedDate: Date,
      expirationDate: Date
    }]
  },

  // Operational details
  operations: {
    isActive: { type: Boolean, default: true },
    operatingHours: {
      monday: { open: String, close: String },
      tuesday: { open: String, close: String },
      wednesday: { open: String, close: String },
      thursday: { open: String, close: String },
      friday: { open: String, close: String },
      saturday: { open: String, close: String },
      sunday: { open: String, close: String }
    },
    capacity: {
      dailyProcessing: Number,    // Animals per day
      storageCapacity: Number,    // Cubic feet
      employeeCount: Number
    },
    equipment: [{
      name: String,
      model: String,
      serialNumber: String,
      lastMaintenance: Date,
      nextMaintenance: Date
    }]
  },

  // Location-specific settings
  settings: {
    timezone: { type: String, default: 'America/New_York' },
    currency: { type: String, default: 'USD' },
    language: { type: String, default: 'en' },
    dateFormat: { type: String, default: 'MM/DD/YYYY' },

    // Notification preferences
    notifications: {
      email: Boolean,
      sms: Boolean,
      dailyReports: Boolean,
      weeklyReports: Boolean
    },

    // SOP settings
    sopSettings: {
      requireDigitalSignature: Boolean,
      autoApprovalThreshold: Number,
      retentionPeriod: { type: Number, default: 2555 }, // 7 years in days
      backupFrequency: { type: String, default: 'daily' }
    }
  },

  // Multi-tenant support
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant',
    required: true
  },

  // Relationships
  parentLocation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location'
  },
  childLocations: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location'
  }],

  // Statistics (for analytics)
  stats: {
    totalSOPs: { type: Number, default: 0 },
    pendingSOPs: { type: Number, default: 0 },
    approvedSOPs: { type: Number, default: 0 },
    rejectedSOPs: { type: Number, default: 0 },
    complianceScore: { type: Number, default: 100 },
    lastAuditDate: Date,
    nextAuditDate: Date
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
locationSchema.index({ tenant: 1, code: 1 }, { unique: true });
locationSchema.index({ tenant: 1, name: 1 });
locationSchema.index({ tenant: 1, 'operations.isActive': 1 });
locationSchema.index({ 'compliance.usdaEstablishment': 1 });
locationSchema.index({ type: 1, tenant: 1 });

// Update timestamp on save
locationSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Location', locationSchema);
