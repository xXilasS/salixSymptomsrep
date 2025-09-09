const express = require('express');
const {
  getUserNotifications,
  markAsRead,
  markAllAsRead,
  getNotificationStats,
  sendTestNotification,
  updateNotificationPreferences,
  deleteNotification,
  getEmailTemplates,
  createEmailTemplate
} = require('../controllers/notification.controller');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Apply protection to all routes
router.use(protect);

// User notification routes
router.get('/', getUserNotifications);
router.get('/stats', getNotificationStats);
router.put('/:id/read', markAsRead);
router.put('/mark-all-read', markAllAsRead);
router.delete('/:id', deleteNotification);

// User preferences
router.put('/preferences', updateNotificationPreferences);

// Admin routes
router.post('/test', authorize('admin'), sendTestNotification);
router.get('/templates', authorize('admin'), getEmailTemplates);
router.post('/templates', authorize('admin'), createEmailTemplate);

module.exports = router;
