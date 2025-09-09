/**
 * 🔔 NOTIFICATION SERVICE TESTS
 * Comprehensive test suite for notification service functionality
 */

const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const NotificationService = require('../../../src/services/notificationService');
const Notification = require('../../../src/models/Notification');
const User = require('../../../src/models/User');
const SOPSubmission = require('../../../src/models/SOPSubmission');
const { setupTestDB, cleanupTestDB } = require('../../helpers/database');

describe('🔔 Notification Service', () => {
  let mongoServer;
  let testUser;
  let testUser2;
  let testSubmission;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await setupTestDB(mongoServer.getUri());
  });

  afterAll(async () => {
    await cleanupTestDB();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    // Create test users
    testUser = await User.create({
      name: 'Test User',
      email: 'test@example.com',
      password: 'TestPass123!',
      legacyRole: 'qa',
      emailVerified: true
    });

    testUser2 = await User.create({
      name: 'Test User 2',
      email: 'test2@example.com',
      password: 'TestPass123!',
      legacyRole: 'manager',
      emailVerified: true
    });

    // Create test submission
    testSubmission = await SOPSubmission.create({
      template: new mongoose.Types.ObjectId(),
      submittedBy: testUser._id,
      formData: { test: 'data' },
      status: 'submitted',
      submissionDate: new Date()
    });
  });

  afterEach(async () => {
    await Notification.deleteMany({});
    await User.deleteMany({});
    await SOPSubmission.deleteMany({});
  });

  describe('createNotification', () => {
    test('should create notification with single recipient', async () => {
      const notificationData = {
        type: 'sop-submitted',
        title: 'New SOP Submission',
        message: 'A new SOP has been submitted for review',
        recipients: [testUser._id],
        priority: 'medium',
        category: 'sop',
        relatedSOP: testSubmission._id
      };

      const result = await NotificationService.createNotification(notificationData);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data.type).toBe('sop-submitted');
      expect(result.data.recipients).toHaveLength(1);
      expect(result.data.recipients[0].user.toString()).toBe(testUser._id.toString());
      expect(result.data.recipients[0].deliveryStatus).toBe('pending');
    });

    test('should create notification with multiple recipients', async () => {
      const notificationData = {
        type: 'system-announcement',
        title: 'System Maintenance',
        message: 'Scheduled maintenance tonight',
        recipients: [testUser._id, testUser2._id],
        priority: 'high',
        category: 'system'
      };

      const result = await NotificationService.createNotification(notificationData);

      expect(result.success).toBe(true);
      expect(result.data.recipients).toHaveLength(2);
      expect(result.data.recipients.map(r => r.user.toString())).toContain(testUser._id.toString());
      expect(result.data.recipients.map(r => r.user.toString())).toContain(testUser2._id.toString());
    });

    test('should validate required fields', async () => {
      const invalidNotificationData = {
        title: 'Invalid Notification'
        // Missing type, message, recipients
      };

      const result = await NotificationService.createNotification(invalidNotificationData);

      expect(result.success).toBe(false);
      expect(result.message).toContain('required');
    });

    test('should set default values for optional fields', async () => {
      const minimalNotificationData = {
        type: 'info',
        title: 'Info Notification',
        message: 'Information message',
        recipients: [testUser._id]
      };

      const result = await NotificationService.createNotification(minimalNotificationData);

      expect(result.success).toBe(true);
      expect(result.data.priority).toBe('medium'); // Default priority
      expect(result.data.category).toBe('general'); // Default category
      expect(result.data.deliveryMethod).toBe('in-app'); // Default delivery method
    });

    test('should generate unique correlation ID', async () => {
      const notificationData = {
        type: 'test',
        title: 'Test Notification',
        message: 'Test message',
        recipients: [testUser._id]
      };

      const result1 = await NotificationService.createNotification(notificationData);
      const result2 = await NotificationService.createNotification(notificationData);

      expect(result1.data.correlationId).toBeDefined();
      expect(result2.data.correlationId).toBeDefined();
      expect(result1.data.correlationId).not.toBe(result2.data.correlationId);
    });

    test('should handle scheduled notifications', async () => {
      const scheduledTime = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now
      
      const notificationData = {
        type: 'scheduled',
        title: 'Scheduled Notification',
        message: 'This is scheduled',
        recipients: [testUser._id],
        scheduledFor: scheduledTime
      };

      const result = await NotificationService.createNotification(notificationData);

      expect(result.success).toBe(true);
      expect(result.data.scheduledFor).toEqual(scheduledTime);
      expect(result.data.recipients[0].deliveryStatus).toBe('scheduled');
    });
  });

  describe('sendNotification', () => {
    let testNotification;

    beforeEach(async () => {
      testNotification = await Notification.create({
        type: 'test',
        title: 'Test Notification',
        message: 'Test message',
        recipients: [{
          user: testUser._id,
          deliveryStatus: 'pending'
        }],
        priority: 'medium',
        category: 'test'
      });
    });

    test('should send notification and update delivery status', async () => {
      const result = await NotificationService.sendNotification(testNotification._id);

      expect(result.success).toBe(true);

      // Verify delivery status was updated
      const updatedNotification = await Notification.findById(testNotification._id);
      expect(updatedNotification.recipients[0].deliveryStatus).toBe('delivered');
      expect(updatedNotification.recipients[0].deliveredAt).toBeDefined();
    });

    test('should handle email delivery method', async () => {
      const emailNotification = await Notification.create({
        type: 'email-test',
        title: 'Email Test',
        message: 'Email test message',
        recipients: [{
          user: testUser._id,
          deliveryStatus: 'pending'
        }],
        deliveryMethod: 'email',
        priority: 'high',
        category: 'test'
      });

      const result = await NotificationService.sendNotification(emailNotification._id);

      expect(result.success).toBe(true);
      
      // Verify email-specific delivery tracking
      const updatedNotification = await Notification.findById(emailNotification._id);
      expect(updatedNotification.recipients[0].deliveryStatus).toBe('delivered');
    });

    test('should handle SMS delivery method', async () => {
      const smsNotification = await Notification.create({
        type: 'sms-test',
        title: 'SMS Test',
        message: 'SMS test message',
        recipients: [{
          user: testUser._id,
          deliveryStatus: 'pending'
        }],
        deliveryMethod: 'sms',
        priority: 'urgent',
        category: 'test'
      });

      const result = await NotificationService.sendNotification(smsNotification._id);

      expect(result.success).toBe(true);
      
      // Verify SMS-specific delivery tracking
      const updatedNotification = await Notification.findById(smsNotification._id);
      expect(updatedNotification.recipients[0].deliveryStatus).toBe('delivered');
    });

    test('should handle delivery failures gracefully', async () => {
      // Mock a delivery failure
      const originalSendEmail = NotificationService.sendEmail;
      NotificationService.sendEmail = jest.fn().mockRejectedValue(new Error('Email service unavailable'));

      const emailNotification = await Notification.create({
        type: 'email-fail-test',
        title: 'Email Fail Test',
        message: 'This should fail',
        recipients: [{
          user: testUser._id,
          deliveryStatus: 'pending'
        }],
        deliveryMethod: 'email',
        priority: 'medium',
        category: 'test'
      });

      const result = await NotificationService.sendNotification(emailNotification._id);

      expect(result.success).toBe(false);
      
      // Verify failure was recorded
      const updatedNotification = await Notification.findById(emailNotification._id);
      expect(updatedNotification.recipients[0].deliveryStatus).toBe('failed');
      expect(updatedNotification.recipients[0].failureReason).toBeDefined();

      // Restore original method
      NotificationService.sendEmail = originalSendEmail;
    });

    test('should retry failed deliveries', async () => {
      const failedNotification = await Notification.create({
        type: 'retry-test',
        title: 'Retry Test',
        message: 'Retry test message',
        recipients: [{
          user: testUser._id,
          deliveryStatus: 'failed',
          retryCount: 1,
          failureReason: 'Network timeout'
        }],
        priority: 'medium',
        category: 'test'
      });

      const result = await NotificationService.retryFailedNotification(failedNotification._id);

      expect(result.success).toBe(true);
      
      // Verify retry was attempted
      const updatedNotification = await Notification.findById(failedNotification._id);
      expect(updatedNotification.recipients[0].retryCount).toBe(2);
    });

    test('should respect maximum retry attempts', async () => {
      const maxRetriesNotification = await Notification.create({
        type: 'max-retry-test',
        title: 'Max Retry Test',
        message: 'Max retry test message',
        recipients: [{
          user: testUser._id,
          deliveryStatus: 'failed',
          retryCount: 3, // Assuming max retries is 3
          failureReason: 'Persistent failure'
        }],
        priority: 'medium',
        category: 'test'
      });

      const result = await NotificationService.retryFailedNotification(maxRetriesNotification._id);

      expect(result.success).toBe(false);
      expect(result.message).toContain('maximum retry attempts');
    });
  });

  describe('markAsRead', () => {
    let testNotification;

    beforeEach(async () => {
      testNotification = await Notification.create({
        type: 'read-test',
        title: 'Read Test',
        message: 'Read test message',
        recipients: [{
          user: testUser._id,
          deliveryStatus: 'delivered'
        }],
        priority: 'medium',
        category: 'test'
      });
    });

    test('should mark notification as read for specific user', async () => {
      const result = await NotificationService.markAsRead(testNotification._id, testUser._id);

      expect(result.success).toBe(true);

      // Verify read status was updated
      const updatedNotification = await Notification.findById(testNotification._id);
      expect(updatedNotification.recipients[0].readAt).toBeDefined();
    });

    test('should not mark as read for wrong user', async () => {
      const result = await NotificationService.markAsRead(testNotification._id, testUser2._id);

      expect(result.success).toBe(false);
      expect(result.message).toContain('not found');
    });

    test('should handle already read notifications', async () => {
      // First mark as read
      await NotificationService.markAsRead(testNotification._id, testUser._id);
      
      // Try to mark as read again
      const result = await NotificationService.markAsRead(testNotification._id, testUser._id);

      expect(result.success).toBe(true);
      expect(result.message).toContain('already read');
    });
  });

  describe('markAllAsRead', () => {
    beforeEach(async () => {
      // Create multiple unread notifications
      const notifications = [
        {
          type: 'bulk-test-1',
          title: 'Bulk Test 1',
          message: 'Bulk test message 1',
          recipients: [{ user: testUser._id, deliveryStatus: 'delivered' }],
          priority: 'medium',
          category: 'test'
        },
        {
          type: 'bulk-test-2',
          title: 'Bulk Test 2',
          message: 'Bulk test message 2',
          recipients: [{ user: testUser._id, deliveryStatus: 'delivered' }],
          priority: 'medium',
          category: 'test'
        },
        {
          type: 'bulk-test-3',
          title: 'Bulk Test 3',
          message: 'Bulk test message 3',
          recipients: [{ user: testUser2._id, deliveryStatus: 'delivered' }],
          priority: 'medium',
          category: 'test'
        }
      ];

      await Notification.create(notifications);
    });

    test('should mark all notifications as read for specific user', async () => {
      const result = await NotificationService.markAllAsRead(testUser._id);

      expect(result.success).toBe(true);
      expect(result.data.modifiedCount).toBe(2); // Only testUser's notifications

      // Verify only testUser's notifications were marked as read
      const userNotifications = await Notification.find({
        'recipients.user': testUser._id
      });

      userNotifications.forEach(notification => {
        const userRecipient = notification.recipients.find(r => r.user.toString() === testUser._id.toString());
        expect(userRecipient.readAt).toBeDefined();
      });

      // Verify testUser2's notifications remain unread
      const user2Notifications = await Notification.find({
        'recipients.user': testUser2._id
      });

      user2Notifications.forEach(notification => {
        const user2Recipient = notification.recipients.find(r => r.user.toString() === testUser2._id.toString());
        expect(user2Recipient.readAt).toBeUndefined();
      });
    });

    test('should handle user with no notifications', async () => {
      const newUser = await User.create({
        name: 'New User',
        email: 'new@example.com',
        password: 'NewPass123!',
        legacyRole: 'qa',
        emailVerified: true
      });

      const result = await NotificationService.markAllAsRead(newUser._id);

      expect(result.success).toBe(true);
      expect(result.data.modifiedCount).toBe(0);
    });
  });

  describe('getNotificationStats', () => {
    beforeEach(async () => {
      // Create notifications with various statuses
      const notifications = [
        {
          type: 'stats-test-1',
          title: 'Stats Test 1',
          message: 'Unread notification',
          recipients: [{ user: testUser._id, deliveryStatus: 'delivered' }],
          priority: 'high',
          category: 'urgent'
        },
        {
          type: 'stats-test-2',
          title: 'Stats Test 2',
          message: 'Read notification',
          recipients: [{ user: testUser._id, deliveryStatus: 'delivered', readAt: new Date() }],
          priority: 'medium',
          category: 'general'
        },
        {
          type: 'stats-test-3',
          title: 'Stats Test 3',
          message: 'Failed notification',
          recipients: [{ user: testUser._id, deliveryStatus: 'failed' }],
          priority: 'low',
          category: 'info'
        }
      ];

      await Notification.create(notifications);
    });

    test('should return notification statistics for user', async () => {
      const result = await NotificationService.getNotificationStats(testUser._id);

      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('totalNotifications');
      expect(result.data).toHaveProperty('unreadCount');
      expect(result.data).toHaveProperty('readCount');
      expect(result.data).toHaveProperty('failedCount');
      expect(result.data).toHaveProperty('priorityBreakdown');
      expect(result.data).toHaveProperty('categoryBreakdown');

      expect(result.data.totalNotifications).toBe(3);
      expect(result.data.unreadCount).toBe(1);
      expect(result.data.readCount).toBe(1);
      expect(result.data.failedCount).toBe(1);
    });

    test('should include priority breakdown', async () => {
      const result = await NotificationService.getNotificationStats(testUser._id);

      expect(result.data.priorityBreakdown).toHaveProperty('high', 1);
      expect(result.data.priorityBreakdown).toHaveProperty('medium', 1);
      expect(result.data.priorityBreakdown).toHaveProperty('low', 1);
    });

    test('should include category breakdown', async () => {
      const result = await NotificationService.getNotificationStats(testUser._id);

      expect(result.data.categoryBreakdown).toHaveProperty('urgent', 1);
      expect(result.data.categoryBreakdown).toHaveProperty('general', 1);
      expect(result.data.categoryBreakdown).toHaveProperty('info', 1);
    });
  });

  describe('cleanupExpiredNotifications', () => {
    beforeEach(async () => {
      // Create notifications with various expiration dates
      const notifications = [
        {
          type: 'cleanup-test-1',
          title: 'Expired Notification',
          message: 'This should be cleaned up',
          recipients: [{ user: testUser._id, deliveryStatus: 'delivered' }],
          expiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // Expired yesterday
          priority: 'medium',
          category: 'test'
        },
        {
          type: 'cleanup-test-2',
          title: 'Valid Notification',
          message: 'This should remain',
          recipients: [{ user: testUser._id, deliveryStatus: 'delivered' }],
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // Expires tomorrow
          priority: 'medium',
          category: 'test'
        },
        {
          type: 'cleanup-test-3',
          title: 'No Expiration',
          message: 'This should remain',
          recipients: [{ user: testUser._id, deliveryStatus: 'delivered' }],
          // No expiresAt field
          priority: 'medium',
          category: 'test'
        }
      ];

      await Notification.create(notifications);
    });

    test('should remove expired notifications', async () => {
      const result = await NotificationService.cleanupExpiredNotifications();

      expect(result.success).toBe(true);
      expect(result.data.deletedCount).toBe(1);

      // Verify only expired notification was removed
      const remainingNotifications = await Notification.find({});
      expect(remainingNotifications).toHaveLength(2);
      expect(remainingNotifications.every(n => n.type !== 'cleanup-test-1')).toBe(true);
    });

    test('should handle no expired notifications', async () => {
      // First clean up existing expired notifications
      await NotificationService.cleanupExpiredNotifications();

      // Run cleanup again
      const result = await NotificationService.cleanupExpiredNotifications();

      expect(result.success).toBe(true);
      expect(result.data.deletedCount).toBe(0);
    });
  });

  describe('Performance Tests', () => {
    test('should handle bulk notification creation efficiently', async () => {
      const recipients = [testUser._id, testUser2._id];
      const bulkNotifications = Array(100).fill().map((_, i) => ({
        type: 'bulk-performance-test',
        title: `Bulk Notification ${i + 1}`,
        message: `Bulk message ${i + 1}`,
        recipients,
        priority: 'medium',
        category: 'test'
      }));

      const startTime = Date.now();
      
      const promises = bulkNotifications.map(notification =>
        NotificationService.createNotification(notification)
      );
      
      const results = await Promise.all(promises);
      
      const duration = Date.now() - startTime;

      expect(results.every(r => r.success)).toBe(true);
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds

      // Verify all notifications were created
      const createdNotifications = await Notification.find({ type: 'bulk-performance-test' });
      expect(createdNotifications).toHaveLength(100);
    });

    test('should efficiently query notification statistics', async () => {
      // Create 500 notifications
      const notifications = Array(500).fill().map((_, i) => ({
        type: 'stats-performance-test',
        title: `Stats Performance Test ${i + 1}`,
        message: `Stats performance message ${i + 1}`,
        recipients: [{ user: testUser._id, deliveryStatus: 'delivered' }],
        priority: i % 3 === 0 ? 'high' : i % 3 === 1 ? 'medium' : 'low',
        category: i % 4 === 0 ? 'urgent' : i % 4 === 1 ? 'general' : i % 4 === 2 ? 'info' : 'system'
      }));

      await Notification.create(notifications);

      const startTime = Date.now();
      
      const result = await NotificationService.getNotificationStats(testUser._id);
      
      const queryTime = Date.now() - startTime;

      expect(result.success).toBe(true);
      expect(result.data.totalNotifications).toBeGreaterThan(500);
      expect(queryTime).toBeLessThan(1000); // Should complete within 1 second
    });
  });

  describe('Security Tests', () => {
    test('should prevent unauthorized notification access', async () => {
      const privateNotification = await Notification.create({
        type: 'private-test',
        title: 'Private Notification',
        message: 'This is private',
        recipients: [{ user: testUser._id, deliveryStatus: 'delivered' }],
        priority: 'medium',
        category: 'test'
      });

      // Try to mark as read with wrong user
      const result = await NotificationService.markAsRead(privateNotification._id, testUser2._id);

      expect(result.success).toBe(false);
      expect(result.message).toContain('not found');
    });

    test('should sanitize notification content', async () => {
      const maliciousNotificationData = {
        type: 'xss-test',
        title: '<script>alert("xss")</script>',
        message: '<img src="x" onerror="alert(1)">',
        recipients: [testUser._id],
        priority: 'medium',
        category: 'test'
      };

      const result = await NotificationService.createNotification(maliciousNotificationData);

      expect(result.success).toBe(true);
      expect(result.data.title).not.toContain('<script>');
      expect(result.data.message).not.toContain('<img');
    });

    test('should validate notification recipients', async () => {
      const invalidRecipientData = {
        type: 'invalid-recipient-test',
        title: 'Invalid Recipient Test',
        message: 'Test message',
        recipients: [new mongoose.Types.ObjectId()], // Non-existent user
        priority: 'medium',
        category: 'test'
      };

      const result = await NotificationService.createNotification(invalidRecipientData);

      expect(result.success).toBe(false);
      expect(result.message).toContain('Invalid recipients');
    });
  });
});
