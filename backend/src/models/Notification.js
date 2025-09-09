const mongoose = require('mongoose');

/**
 * NOTIFICATION MODEL - Enterprise Email & In-App Notifications
 * Supports: Email notifications, in-app alerts, SMS (future), push notifications
 */
const notificationSchema = new mongoose.Schema({
  // Core notification data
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
      'compliance_alert',
      'system_maintenance',
      'user_mention',
      'deadline_reminder'
    ]
  },

  // Recipients
  recipients: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    email: String, // Cache email for faster sending
    deliveryStatus: {
      type: String,
      enum: ['pending', 'sent', 'delivered', 'failed', 'bounced'],
      default: 'pending'
    },
    readAt: Date,
    clickedAt: Date
  }],

  // Notification content
  title: {
    type: String,
    required: true,
    maxlength: 200
  },
  message: {
    type: String,
    required: true,
    maxlength: 2000
  },
  htmlContent: String, // Rich HTML for emails

  // Related data
  relatedSOP: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SOPSubmission'
  },
  relatedUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  relatedLocation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location'
  },

  // Delivery channels
  channels: {
    email: {
      enabled: { type: Boolean, default: true },
      sentAt: Date,
      emailId: String, // External email service ID
      subject: String
    },
    inApp: {
      enabled: { type: Boolean, default: true },
      priority: {
        type: String,
        enum: ['low', 'medium', 'high', 'urgent'],
        default: 'medium'
      }
    },
    sms: {
      enabled: { type: Boolean, default: false },
      phoneNumber: String,
      sentAt: Date
    }
  },

  // Scheduling
  scheduledFor: Date, // For delayed notifications
  expiresAt: Date,    // Auto-delete old notifications

  // Metadata
  metadata: {
    actionUrl: String,     // Deep link for actions
    actionText: String,    // Button text
    category: String,      // Grouping notifications
    tags: [String],        // For filtering/searching
    priority: Number,      // Sorting priority
    batchId: String        // Group related notifications
  },

  // Multi-tenant support
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant'
  },

  // Audit trail
  createdBy: {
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

// Indexes for performance
notificationSchema.index({ 'recipients.user': 1, createdAt: -1 });
notificationSchema.index({ 'recipients.deliveryStatus': 1 });
notificationSchema.index({ type: 1, createdAt: -1 });
notificationSchema.index({ relatedSOP: 1 });
notificationSchema.index({ scheduledFor: 1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
notificationSchema.index({ tenant: 1, createdAt: -1 });

// Update timestamp on save
notificationSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Virtual for unread notifications
notificationSchema.virtual('unreadCount').get(function() {
  return this.recipients.filter(r => !r.readAt).length;
});

module.exports = mongoose.model('Notification', notificationSchema);
