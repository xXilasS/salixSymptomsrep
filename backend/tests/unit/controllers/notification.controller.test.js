/**
 * 🔔 NOTIFICATION CONTROLLER TESTS
 * Comprehensive test suite for notification management
 */

const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const app = require('../../../working-server');
const Notification = require('../../../src/models/Notification');
const User = require('../../../src/models/User');
const { setupTestDB, cleanupTestDB, generateTestToken } = require('../../helpers/database');

describe('🔔 Notification Controller', () => {
  let mongoServer;
  let testUser;
  let testToken;
  let testNotification;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await setupTestDB(mongoServer.getUri());
  });

  afterAll(async () => {
    await cleanupTestDB();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    // Create test user
    testUser = await User.create({
      name: 'Test User',
      email: 'test@example.com',
      password: 'TestPass123!',
      legacyRole: 'qa',
      emailVerified: true
    });

    testToken = generateTestToken(testUser._id);

    // Create test notification
    testNotification = await Notification.create({
      type: 'sop-submitted',
      title: 'New SOP Submission',
      message: 'A new SOP has been submitted for review',
      recipients: [{
        user: testUser._id,
        deliveryStatus: 'pending'
      }],
      priority: 'medium',
      category: 'sop',
      tenant: testUser.tenant
    });
  });

  afterEach(async () => {
    await Notification.deleteMany({});
    await User.deleteMany({});
  });

  describe('GET /api/notifications', () => {
    test('should get user notifications with proper aggregation', async () => {
      const response = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.data.length).toBeGreaterThan(0);
      expect(response.body.pagination).toBeDefined();
    });

    test('should filter notifications by unread status', async () => {
      const response = await request(app)
        .get('/api/notifications?unread=true')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.every(n => 
        !n.recipients.some(r => r.user === testUser._id.toString() && r.readAt)
      )).toBe(true);
    });

    test('should filter notifications by type', async () => {
      const response = await request(app)
        .get('/api/notifications?type=sop-submitted')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.every(n => n.type === 'sop-submitted')).toBe(true);
    });

    test('should paginate notifications correctly', async () => {
      // Create multiple notifications
      const notifications = Array(15).fill().map((_, i) => ({
        type: 'system',
        title: `Test Notification ${i + 1}`,
        message: `Test message ${i + 1}`,
        recipients: [{ user: testUser._id, deliveryStatus: 'pending' }],
        priority: 'low',
        category: 'system',
        tenant: testUser.tenant
      }));

      await Notification.create(notifications);

      const response = await request(app)
        .get('/api/notifications?page=2&limit=5')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBeLessThanOrEqual(5);
      expect(response.body.pagination.page).toBe(2);
    });

    test('should require authentication', async () => {
      await request(app)
        .get('/api/notifications')
        .expect(401);
    });

    test('should handle database errors gracefully', async () => {
      // Mock database error
      jest.spyOn(Notification, 'aggregate').mockRejectedValueOnce(new Error('Database error'));

      const response = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(500);

      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/notifications/:id/read', () => {
    test('should mark notification as read', async () => {
      const response = await request(app)
        .put(`/api/notifications/${testNotification._id}/read`)
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify notification was marked as read
      const updatedNotification = await Notification.findById(testNotification._id);
      const userRecipient = updatedNotification.recipients.find(
        r => r.user.toString() === testUser._id.toString()
      );
      expect(userRecipient.readAt).toBeDefined();
    });

    test('should not allow marking other users notifications as read', async () => {
      // Create another user
      const otherUser = await User.create({
        name: 'Other User',
        email: 'other@example.com',
        password: 'TestPass123!',
        legacyRole: 'qa',
        emailVerified: true
      });

      const otherToken = generateTestToken(otherUser._id);

      await request(app)
        .put(`/api/notifications/${testNotification._id}/read`)
        .set('Authorization', `Bearer ${otherToken}`)
        .expect(404);
    });

    test('should handle invalid notification ID', async () => {
      const invalidId = new mongoose.Types.ObjectId();

      await request(app)
        .put(`/api/notifications/${invalidId}/read`)
        .set('Authorization', `Bearer ${testToken}`)
        .expect(404);
    });

    test('should require authentication', async () => {
      await request(app)
        .put(`/api/notifications/${testNotification._id}/read`)
        .expect(401);
    });
  });

  describe('PUT /api/notifications/mark-all-read', () => {
    test('should mark all user notifications as read', async () => {
      // Create multiple unread notifications
      const notifications = Array(3).fill().map((_, i) => ({
        type: 'system',
        title: `Unread Notification ${i + 1}`,
        message: `Unread message ${i + 1}`,
        recipients: [{ user: testUser._id, deliveryStatus: 'pending' }],
        priority: 'low',
        category: 'system',
        tenant: testUser.tenant
      }));

      await Notification.create(notifications);

      const response = await request(app)
        .put('/api/notifications/mark-all-read')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.modifiedCount).toBeGreaterThan(0);

      // Verify all notifications are marked as read
      const unreadCount = await Notification.countDocuments({
        'recipients.user': testUser._id,
        'recipients.readAt': { $exists: false }
      });
      expect(unreadCount).toBe(0);
    });

    test('should only affect current user notifications', async () => {
      // Create another user with notifications
      const otherUser = await User.create({
        name: 'Other User',
        email: 'other@example.com',
        password: 'TestPass123!',
        legacyRole: 'qa',
        emailVerified: true
      });

      await Notification.create({
        type: 'system',
        title: 'Other User Notification',
        message: 'This should remain unread',
        recipients: [{ user: otherUser._id, deliveryStatus: 'pending' }],
        priority: 'low',
        category: 'system',
        tenant: otherUser.tenant
      });

      await request(app)
        .put('/api/notifications/mark-all-read')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      // Verify other user's notification is still unread
      const otherUserUnreadCount = await Notification.countDocuments({
        'recipients.user': otherUser._id,
        'recipients.readAt': { $exists: false }
      });
      expect(otherUserUnreadCount).toBe(1);
    });

    test('should require authentication', async () => {
      await request(app)
        .put('/api/notifications/mark-all-read')
        .expect(401);
    });
  });

  describe('Performance Tests', () => {
    test('should handle large number of notifications efficiently', async () => {
      // Create 100 notifications
      const notifications = Array(100).fill().map((_, i) => ({
        type: 'system',
        title: `Performance Test ${i + 1}`,
        message: `Performance test message ${i + 1}`,
        recipients: [{ user: testUser._id, deliveryStatus: 'pending' }],
        priority: 'low',
        category: 'system',
        tenant: testUser.tenant
      }));

      await Notification.create(notifications);

      const startTime = Date.now();
      
      const response = await request(app)
        .get('/api/notifications?limit=50')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      const queryTime = Date.now() - startTime;

      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBe(50);
      expect(queryTime).toBeLessThan(500); // Should complete within 500ms
    });

    test('should use aggregation pipeline for optimal performance', async () => {
      // Spy on aggregation to ensure it's being used
      const aggregateSpy = jest.spyOn(Notification, 'aggregate');

      await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(aggregateSpy).toHaveBeenCalled();
      aggregateSpy.mockRestore();
    });
  });

  describe('Security Tests', () => {
    test('should prevent notification injection attacks', async () => {
      const maliciousPayload = {
        $where: 'function() { return true; }'
      };

      const response = await request(app)
        .get('/api/notifications')
        .query(maliciousPayload)
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      // Should not execute malicious code
    });

    test('should validate notification ownership', async () => {
      // Ensure users can only access their own notifications
      const response = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.data.every(notification =>
        notification.recipients.some(r => r.user === testUser._id.toString())
      )).toBe(true);
    });
  });
});
