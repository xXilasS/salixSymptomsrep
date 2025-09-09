const mongoose = require('mongoose');
const crypto = require('crypto');

/**
 * MFA (Multi-Factor Authentication) Model
 * Supports TOTP, SMS, Email, and Recovery Codes
 */
const mfaSchema = new mongoose.Schema({
  // User reference
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },

  // Tenant reference for multi-tenant support
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant',
    required: true
  },

  // MFA Status
  isEnabled: {
    type: Boolean,
    default: false
  },
  
  isSetupComplete: {
    type: Boolean,
    default: false
  },

  // TOTP (Time-based One-Time Password) Configuration
  totp: {
    secret: {
      type: String,
      select: false // Don't include in queries by default
    },
    backupCodes: [{
      code: String,
      used: { type: Boolean, default: false },
      usedAt: Date
    }],
    qrCodeUrl: String,
    lastUsed: Date,
    isEnabled: { type: Boolean, default: false }
  },

  // SMS Configuration
  sms: {
    phoneNumber: String,
    isVerified: { type: Boolean, default: false },
    verificationCode: String,
    verificationExpiry: Date,
    lastSent: Date,
    isEnabled: { type: Boolean, default: false }
  },

  // Email Configuration
  email: {
    emailAddress: String,
    isVerified: { type: Boolean, default: false },
    verificationCode: String,
    verificationExpiry: Date,
    lastSent: Date,
    isEnabled: { type: Boolean, default: false }
  },

  // Recovery Codes
  recoveryCodes: [{
    code: String,
    used: { type: Boolean, default: false },
    usedAt: Date,
    createdAt: { type: Date, default: Date.now }
  }],

  // Security Settings
  settings: {
    preferredMethod: {
      type: String,
      enum: ['totp', 'sms', 'email'],
      default: 'totp'
    },
    requireMFA: {
      type: Boolean,
      default: false
    },
    trustDevices: {
      type: Boolean,
      default: true
    },
    trustDuration: {
      type: Number,
      default: 30 // days
    }
  },

  // Trusted Devices
  trustedDevices: [{
    deviceId: String,
    deviceName: String,
    userAgent: String,
    ipAddress: String,
    location: String,
    trustedAt: { type: Date, default: Date.now },
    expiresAt: Date,
    isActive: { type: Boolean, default: true }
  }],

  // Security Events
  securityEvents: [{
    event: {
      type: String,
      enum: ['setup', 'enable', 'disable', 'verify_success', 'verify_fail', 'recovery_used', 'device_trusted']
    },
    timestamp: { type: Date, default: Date.now },
    ipAddress: String,
    userAgent: String,
    details: mongoose.Schema.Types.Mixed
  }],

  // Audit Trail
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  lastVerified: Date
});

// Indexes for performance
mfaSchema.index({ userId: 1 });
mfaSchema.index({ tenant: 1 });
mfaSchema.index({ 'trustedDevices.deviceId': 1 });
mfaSchema.index({ 'trustedDevices.expiresAt': 1 });

// Update timestamp on save
mfaSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Methods
mfaSchema.methods.generateBackupCodes = function(count = 10) {
  const codes = [];
  for (let i = 0; i < count; i++) {
    codes.push({
      code: crypto.randomBytes(4).toString('hex').toUpperCase(),
      used: false
    });
  }
  this.totp.backupCodes = codes;
  return codes.map(c => c.code);
};

mfaSchema.methods.generateRecoveryCodes = function(count = 8) {
  const codes = [];
  for (let i = 0; i < count; i++) {
    codes.push({
      code: crypto.randomBytes(6).toString('hex').toUpperCase(),
      used: false
    });
  }
  this.recoveryCodes = codes;
  return codes.map(c => c.code);
};

mfaSchema.methods.useBackupCode = function(code) {
  const backupCode = this.totp.backupCodes.find(c => 
    c.code === code.toUpperCase() && !c.used
  );
  
  if (backupCode) {
    backupCode.used = true;
    backupCode.usedAt = new Date();
    return true;
  }
  return false;
};

mfaSchema.methods.useRecoveryCode = function(code) {
  const recoveryCode = this.recoveryCodes.find(c => 
    c.code === code.toUpperCase() && !c.used
  );
  
  if (recoveryCode) {
    recoveryCode.used = true;
    recoveryCode.usedAt = new Date();
    return true;
  }
  return false;
};

mfaSchema.methods.addSecurityEvent = function(event, details = {}) {
  this.securityEvents.push({
    event,
    timestamp: new Date(),
    ipAddress: details.ipAddress,
    userAgent: details.userAgent,
    details
  });
  
  // Keep only last 50 events
  if (this.securityEvents.length > 50) {
    this.securityEvents = this.securityEvents.slice(-50);
  }
};

mfaSchema.methods.trustDevice = function(deviceInfo) {
  const deviceId = crypto.createHash('sha256')
    .update(deviceInfo.userAgent + deviceInfo.ipAddress)
    .digest('hex');
  
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + this.settings.trustDuration);
  
  // Remove existing device if present
  this.trustedDevices = this.trustedDevices.filter(d => d.deviceId !== deviceId);
  
  // Add new trusted device
  this.trustedDevices.push({
    deviceId,
    deviceName: deviceInfo.deviceName || 'Unknown Device',
    userAgent: deviceInfo.userAgent,
    ipAddress: deviceInfo.ipAddress,
    location: deviceInfo.location,
    expiresAt,
    isActive: true
  });
  
  return deviceId;
};

mfaSchema.methods.isDeviceTrusted = function(deviceInfo) {
  const deviceId = crypto.createHash('sha256')
    .update(deviceInfo.userAgent + deviceInfo.ipAddress)
    .digest('hex');
  
  const trustedDevice = this.trustedDevices.find(d => 
    d.deviceId === deviceId && 
    d.isActive && 
    d.expiresAt > new Date()
  );
  
  return !!trustedDevice;
};

// Clean up expired trusted devices
mfaSchema.methods.cleanupExpiredDevices = function() {
  const now = new Date();
  this.trustedDevices = this.trustedDevices.filter(d => 
    d.expiresAt > now && d.isActive
  );
};

module.exports = mongoose.model('MFA', mfaSchema);
