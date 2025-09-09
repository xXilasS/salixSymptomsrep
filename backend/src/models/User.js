const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a name'],
    trim: true,
    maxlength: [50, 'Name cannot be more than 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Please provide an email'],
    unique: true,
    match: [
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      'Please provide a valid email'
    ]
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  // RBAC Role reference
  role: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Role'
  },

  // Legacy role field for backward compatibility
  legacyRole: {
    type: String,
    enum: ['admin', 'qa', 'usda', 'manager', 'inspector', 'viewer'],
    default: 'qa'
  },

  // Multi-tenant support
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant'
  },

  // Location assignment
  locations: [{
    location: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Location'
    },
    role: {
      type: String,
      enum: ['manager', 'supervisor', 'operator', 'viewer'],
      default: 'operator'
    },
    isDefault: Boolean
  }],

  // Profile information
  profile: {
    firstName: String,
    lastName: String,
    title: String,
    department: String,
    phone: String,
    avatar: String,
    timezone: { type: String, default: 'America/New_York' },
    language: { type: String, default: 'en' }
  },

  // Notification preferences
  notifications: {
    email: {
      sopSubmitted: { type: Boolean, default: true },
      sopApproved: { type: Boolean, default: true },
      sopRejected: { type: Boolean, default: true },
      dailySummary: { type: Boolean, default: false },
      weeklyReport: { type: Boolean, default: false },
      systemAlerts: { type: Boolean, default: true }
    },
    inApp: {
      enabled: { type: Boolean, default: true },
      sound: { type: Boolean, default: true }
    },
    sms: {
      enabled: { type: Boolean, default: false },
      phone: String,
      urgentOnly: { type: Boolean, default: true }
    }
  },

  // Status and activity
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: Date,
  lastActivity: Date,
  loginCount: { type: Number, default: 0 },

  // Security
  twoFactorEnabled: { type: Boolean, default: false },
  passwordResetToken: {
    type: String,
    set: function(token) {
      if (!token) return token;
      // Hash the token before storing
      return crypto.createHash('sha256').update(token).digest('hex');
    }
  },
  passwordResetExpires: Date,
  emailVerified: { type: Boolean, default: false },

  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Encrypt password using bcrypt
UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Match user entered password to hashed password in database
UserSchema.methods.matchPassword = function(enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

// Generate password reset token
UserSchema.methods.getResetPasswordToken = function() {
  // Generate token
  const resetToken = crypto.randomBytes(20).toString('hex');

  // Hash token and set to passwordResetToken field
  this.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');

  // Set expire time (10 minutes)
  this.passwordResetExpires = Date.now() + 10 * 60 * 1000;

  return resetToken; // Return unhashed token to send via email
};

// Static method to find user by reset token
UserSchema.statics.findByResetToken = function(resetToken) {
  // Hash the provided token to match against stored hash
  const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

  return this.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() }
  });
};

// Database indexes for performance
UserSchema.index({ tenant: 1 });
UserSchema.index({ isActive: 1 });
UserSchema.index({ legacyRole: 1 });
UserSchema.index({ createdAt: -1 });

module.exports = mongoose.model('User', UserSchema);
