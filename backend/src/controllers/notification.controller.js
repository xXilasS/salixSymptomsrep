/**
 * NOTIFICATION CONTROLLER - Email & In-App Notifications
 * Handles: Email sending, notification management, user preferences
 */

const Notification = require('../models/Notification');
const EmailTemplate = require('../models/EmailTemplate');
const User = require('../models/User');
const emailService = require('../services/emailService');
const { sendSuccess, sendError, asyncHandler } = require('../utils/responseHandler');

/**
 * @desc    Get user notifications
 * @route   GET /api/notifications
 * @access  Private
 */
exports.getUserNotifications = asyncHandler(async(req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;
  const startIndex = (page - 1) * limit;

  // Use real database data - no more hardcoded mock data

  // Production mode - normal database operations
  // Build query
  const query = {
    'recipients.user': req.user._id,
    tenant: req.user.tenant
  };

  // Filter by read status
  if (req.query.unread === 'true') {
    query['recipients.readAt'] = { $exists: false };
  }

  // Filter by type
  if (req.query.type) {
    query.type = req.query.type;
  }

  // Use aggregation pipeline to eliminate N+1 queries
  const pipeline = [
    { $match: query },
    {
      $lookup: {
        from: 'sopsubmissions',
        localField: 'relatedSOP',
        foreignField: '_id',
        as: 'relatedSOP',
        pipeline: [
          { $project: { documentNumber: 1, template: 1, status: 1 } }
        ]
      }
    },
    {
      $lookup: {
        from: 'users',
        localField: 'relatedUser',
        foreignField: '_id',
        as: 'relatedUser',
        pipeline: [
          { $project: { name: 1, email: 1 } }
        ]
      }
    },
    {
      $lookup: {
        from: 'users',
        localField: 'createdBy',
        foreignField: '_id',
        as: 'createdBy',
        pipeline: [
          { $project: { name: 1, email: 1 } }
        ]
      }
    },
    {
      $addFields: {
        relatedSOP: { $arrayElemAt: ['$relatedSOP', 0] },
        relatedUser: { $arrayElemAt: ['$relatedUser', 0] },
        createdBy: { $arrayElemAt: ['$createdBy', 0] }
      }
    },
    {
      $facet: {
        data: [
          { $sort: { createdAt: -1 } },
          { $skip: startIndex },
          { $limit: limit }
        ],
        count: [
          { $count: 'total' }
        ]
      }
    }
  ];

  const [result] = await Notification.aggregate(pipeline);
  const notifications = result.data || [];
  const total = result.count[0]?.total || 0;

  // Mark notifications as delivered if they haven't been
  const undeliveredIds = notifications
    .filter(n => n.recipients.some(r =>
      r.user.toString() === req.user._id.toString() &&
      r.deliveryStatus === 'pending'
    ))
    .map(n => n._id);

  if (undeliveredIds.length > 0) {
    await Notification.updateMany(
      {
        _id: { $in: undeliveredIds },
        'recipients.user': req.user._id
      },
      {
        $set: { 'recipients.$.deliveryStatus': 'delivered' }
      }
    );
  }

  sendSuccess(res, notifications, 'Notifications retrieved successfully', 200, {
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

/**
 * @desc    Mark notification as read
 * @route   PUT /api/notifications/:id/read
 * @access  Private
 */
exports.markAsRead = asyncHandler(async(req, res) => {
  const notification = await Notification.findOneAndUpdate(
    {
      _id: req.params.id,
      'recipients.user': req.user._id,
      tenant: req.user.tenant
    },
    {
      $set: {
        'recipients.$.readAt': new Date(),
        'recipients.$.deliveryStatus': 'delivered'
      }
    },
    { new: true }
  );

  if (!notification) {
    return sendError(res, 'Notification not found', 404);
  }

  sendSuccess(res, notification, 'Notification marked as read');
});

/**
 * @desc    Mark all notifications as read
 * @route   PUT /api/notifications/mark-all-read
 * @access  Private
 */
exports.markAllAsRead = asyncHandler(async(req, res) => {
  const result = await Notification.updateMany(
    {
      'recipients.user': req.user._id,
      'recipients.readAt': { $exists: false },
      tenant: req.user.tenant
    },
    {
      $set: {
        'recipients.$.readAt': new Date(),
        'recipients.$.deliveryStatus': 'delivered'
      }
    }
  );

  sendSuccess(res, { modifiedCount: result.modifiedCount }, 'All notifications marked as read');
});

/**
 * @desc    Get notification statistics
 * @route   GET /api/notifications/stats
 * @access  Private
 */
exports.getNotificationStats = asyncHandler(async(req, res) => {
  const userId = req.user._id;
  const tenantId = req.user.tenant;

  const stats = await Notification.aggregate([
    {
      $match: {
        'recipients.user': userId,
        tenant: tenantId
      }
    },
    {
      $unwind: '$recipients'
    },
    {
      $match: {
        'recipients.user': userId
      }
    },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        unread: {
          $sum: {
            $cond: [{ $ifNull: ['$recipients.readAt', false] }, 0, 1]
          }
        },
        byType: {
          $push: {
            type: '$type',
            read: { $ifNull: ['$recipients.readAt', false] }
          }
        }
      }
    }
  ]);

  const result = stats[0] || { total: 0, unread: 0, byType: [] };

  // Group by type
  const typeStats = {};
  result.byType.forEach(item => {
    if (!typeStats[item.type]) {
      typeStats[item.type] = { total: 0, unread: 0 };
    }
    typeStats[item.type].total++;
    if (!item.read) {
      typeStats[item.type].unread++;
    }
  });

  sendSuccess(res, {
    total: result.total,
    unread: result.unread,
    read: result.total - result.unread,
    byType: typeStats
  }, 'Notification statistics retrieved successfully');
});

/**
 * @desc    Send test notification
 * @route   POST /api/notifications/test
 * @access  Private (Admin only)
 */
exports.sendTestNotification = asyncHandler(async(req, res) => {
  if (req.user.role !== 'admin') {
    return sendError(res, 'Not authorized to send test notifications', 403);
  }

  const { type = 'system_maintenance', message = 'This is a test notification' } = req.body;

  // Create notification
  const notification = new Notification({
    type,
    recipients: [{
      user: req.user._id,
      email: req.user.email
    }],
    title: 'Test Notification',
    message,
    channels: {
      email: { enabled: true },
      inApp: { enabled: true }
    },
    tenant: req.user.tenant,
    createdBy: req.user._id
  });

  await notification.save();

  // Send email if enabled
  if (notification.channels.email.enabled) {
    await emailService.sendEmail({
      to: req.user.email,
      subject: 'Test Notification - Salix SOP System',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Test Notification</h2>
          <p>Hello ${req.user.name},</p>
          <p>${message}</p>
          <p>This is a test email from the Salix SOP notification system.</p>
          <p>Best regards,<br>Salix SOP System</p>
        </div>
      `,
      text: `Test Notification\n\nHello ${req.user.name},\n\n${message}\n\nThis is a test email from the Salix SOP notification system.\n\nBest regards,\nSalix SOP System`
    });
  }

  sendSuccess(res, notification, 'Test notification sent successfully');
});

/**
 * @desc    Update user notification preferences
 * @route   PUT /api/notifications/preferences
 * @access  Private
 */
exports.updateNotificationPreferences = asyncHandler(async(req, res) => {
  const { email, inApp, sms } = req.body;

  const user = await User.findByIdAndUpdate(
    req.user._id,
    {
      $set: {
        'notifications.email': email,
        'notifications.inApp': inApp,
        'notifications.sms': sms
      }
    },
    { new: true, select: 'notifications' }
  );

  sendSuccess(res, user.notifications, 'Notification preferences updated successfully');
});

/**
 * @desc    Delete notification
 * @route   DELETE /api/notifications/:id
 * @access  Private
 */
exports.deleteNotification = asyncHandler(async(req, res) => {
  const notification = await Notification.findOneAndDelete({
    _id: req.params.id,
    'recipients.user': req.user._id,
    tenant: req.user.tenant
  });

  if (!notification) {
    return sendError(res, 'Notification not found', 404);
  }

  sendSuccess(res, {}, 'Notification deleted successfully');
});

/**
 * @desc    Get email templates (Admin only)
 * @route   GET /api/notifications/templates
 * @access  Private (Admin)
 */
exports.getEmailTemplates = asyncHandler(async(req, res) => {
  if (req.user.role !== 'admin') {
    return sendError(res, 'Not authorized to access email templates', 403);
  }

  const templates = await EmailTemplate.find({
    tenant: req.user.tenant,
    'settings.isActive': true
  }).sort({ type: 1, name: 1 });

  sendSuccess(res, templates, 'Email templates retrieved successfully');
});

/**
 * @desc    Create or update email template (Admin only)
 * @route   POST /api/notifications/templates
 * @access  Private (Admin)
 */
exports.createEmailTemplate = asyncHandler(async(req, res) => {
  if (req.user.role !== 'admin') {
    return sendError(res, 'Not authorized to manage email templates', 403);
  }

  const templateData = {
    ...req.body,
    tenant: req.user.tenant,
    createdBy: req.user._id,
    updatedBy: req.user._id
  };

  const template = new EmailTemplate(templateData);
  await template.save();

  sendSuccess(res, template, 'Email template created successfully', 201);
});
