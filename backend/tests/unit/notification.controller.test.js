/**
 * COMPREHENSIVE NOTIFICATION CONTROLLER TESTS
 * Tests every notification feature with >95% coverage
 */

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Notification = require('../../src/models/Notification');
const SOPSubmission = require('../../src/models/SOPSubmission');
const SOPTemplate = require('../../src/models/SOPTemplate');

describe('🔔 Notification Controller - Complete Test Suite', () => {
  let adminUser, qaUser, regularUser;
  let adminToken, qaToken, userToken;
  let testTenant;

  beforeAll(async () => {
    // Connect to test database
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/salix-sop-test');
    }

    // Clean up
    await User.deleteMany({});
    await Notification.deleteMany({});
    await SOPSubmission.deleteMany({});
    await SOPTemplate.deleteMany({});

    // Create test tenant
    testTenant = new mongoose.Types.ObjectId();

    // Create test users
    adminUser = await User.create({
      name: 'Admin User',
      email: 'admin@test.com',
      password: 'password123',
      role: 'admin',
      tenant: testTenant
    });

    qaUser = await User.create({
      name: 'QA User',
      email: 'qa@test.com',
      password: 'password123',
      role: 'qa',
      tenant: testTenant
    });

    regularUser = await User.create({
      name: 'Regular User',
      email: 'user@test.com',
      password: 'password123',
      role: 'user',
      tenant: testTenant
    });

    // Get auth tokens
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.com', password: 'password123' });
    adminToken = adminLogin.body.token;

    const qaLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'qa@test.com', password: 'password123' });
    qaToken = qaLogin.body.token;

    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'user@test.com', password: 'password123' });
    userToken = userLogin.body.token;
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Notification.deleteMany({});
    await SOPSubmission.deleteMany({});
    await SOPTemplate.deleteMany({});
    await mongoose.connection.close();
  });

  describe('📖 GET /api/notifications - Retrieve Notifications', () => {
    beforeEach(async () => {
      await Notification.deleteMany({});
    });

    test('should return empty array when user has no notifications', async () => {
      const response = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual([]);
      expect(response.body.meta.pagination.total).toBe(0);
    });

    test('should return user-specific notifications only', async () => {
      // Create notifications for different users
      await Notification.create({
        type: 'sop_submitted',
        title: 'Admin Notification',
        message: 'For admin only',
        recipients: [{ user: adminUser._id, email: adminUser.email }],
        tenant: testTenant,
        createdBy: adminUser._id
      });

      await Notification.create({
        type: 'sop_approved',
        title: 'User Notification',
        message: 'For regular user only',
        recipients: [{ user: regularUser._id, email: regularUser.email }],
        tenant: testTenant,
        createdBy: adminUser._id
      });

      // Test admin gets only admin notifications
      const adminResponse = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(adminResponse.status).toBe(200);
      expect(adminResponse.body.data).toHaveLength(1);
      expect(adminResponse.body.data[0].title).toBe('Admin Notification');

      // Test user gets only user notifications
      const userResponse = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${userToken}`);

      expect(userResponse.status).toBe(200);
      expect(userResponse.body.data).toHaveLength(1);
      expect(userResponse.body.data[0].title).toBe('User Notification');
    });

    test('should support pagination correctly', async () => {
      // Create 25 notifications for user
      const notifications = [];
      for (let i = 1; i <= 25; i++) {
        notifications.push({
          type: 'system_maintenance',
          title: `Notification ${i}`,
          message: `Message ${i}`,
          recipients: [{ user: regularUser._id, email: regularUser.email }],
          tenant: testTenant,
          createdBy: adminUser._id
        });
      }
      await Notification.insertMany(notifications);

      // Test first page
      const page1 = await request(app)
        .get('/api/notifications?page=1&limit=10')
        .set('Authorization', `Bearer ${userToken}`);

      expect(page1.status).toBe(200);
      expect(page1.body.data).toHaveLength(10);
      expect(page1.body.meta.pagination.page).toBe(1);
      expect(page1.body.meta.pagination.total).toBe(25);
      expect(page1.body.meta.pagination.pages).toBe(3);

      // Test second page
      const page2 = await request(app)
        .get('/api/notifications?page=2&limit=10')
        .set('Authorization', `Bearer ${userToken}`);

      expect(page2.status).toBe(200);
      expect(page2.body.data).toHaveLength(10);
      expect(page2.body.meta.pagination.page).toBe(2);

      // Test last page
      const page3 = await request(app)
        .get('/api/notifications?page=3&limit=10')
        .set('Authorization', `Bearer ${userToken}`);

      expect(page3.status).toBe(200);
      expect(page3.body.data).toHaveLength(5);
      expect(page3.body.meta.pagination.page).toBe(3);
    });

    test('should sort notifications by creation date (newest first)', async () => {
      const now = new Date();
      
      await Notification.create({
        type: 'sop_submitted',
        title: 'Oldest Notification',
        message: 'Created first',
        recipients: [{ user: regularUser._id, email: regularUser.email }],
        tenant: testTenant,
        createdBy: adminUser._id,
        createdAt: new Date(now.getTime() - 3600000) // 1 hour ago
      });

      await Notification.create({
        type: 'sop_approved',
        title: 'Newest Notification',
        message: 'Created last',
        recipients: [{ user: regularUser._id, email: regularUser.email }],
        tenant: testTenant,
        createdBy: adminUser._id,
        createdAt: now
      });

      const response = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.data[0].title).toBe('Newest Notification');
      expect(response.body.data[1].title).toBe('Oldest Notification');
    });

    test('should populate related data correctly', async () => {
      await Notification.create({
        type: 'sop_submitted',
        title: 'Test Notification',
        message: 'Test message',
        recipients: [{ user: regularUser._id, email: regularUser.email }],
        tenant: testTenant,
        createdBy: adminUser._id
      });

      const response = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data[0].createdBy).toMatchObject({
        _id: adminUser._id.toString(),
        name: adminUser.name,
        email: adminUser.email
      });
    });

    test('should require authentication', async () => {
      const response = await request(app)
        .get('/api/notifications');

      expect(response.status).toBe(401);
    });

    test('should handle invalid pagination parameters', async () => {
      const response = await request(app)
        .get('/api/notifications?page=invalid&limit=invalid')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.meta.pagination.page).toBe(1);
      expect(response.body.meta.pagination.limit).toBe(20);
    });
  });

  describe('✅ PUT /api/notifications/:id/read - Mark as Read', () => {
    let testNotification;

    beforeEach(async () => {
      await Notification.deleteMany({});
      
      testNotification = await Notification.create({
        type: 'sop_submitted',
        title: 'Test Notification',
        message: 'Test message',
        recipients: [{ user: regularUser._id, email: regularUser.email, deliveryStatus: 'pending' }],
        tenant: testTenant,
        createdBy: adminUser._id
      });
    });

    test('should mark notification as read successfully', async () => {
      const response = await request(app)
        .put(`/api/notifications/${testNotification._id}/read`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Notification marked as read');

      // Verify in database
      const updated = await Notification.findById(testNotification._id);
      const recipient = updated.recipients.find(r => r.user.toString() === regularUser._id.toString());
      expect(recipient.readAt).toBeTruthy();
      expect(recipient.deliveryStatus).toBe('delivered');
    });

    test('should return 404 for non-existent notification', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      
      const response = await request(app)
        .put(`/api/notifications/${fakeId}/read`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Notification not found');
    });

    test('should not allow user to mark other users notifications as read', async () => {
      const response = await request(app)
        .put(`/api/notifications/${testNotification._id}/read`)
        .set('Authorization', `Bearer ${adminToken}`); // Admin trying to mark user's notification

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    test('should handle invalid notification ID', async () => {
      const response = await request(app)
        .put('/api/notifications/invalid-id/read')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(500);
    });

    test('should require authentication', async () => {
      const response = await request(app)
        .put(`/api/notifications/${testNotification._id}/read`);

      expect(response.status).toBe(401);
    });
  });

  describe('🔄 PUT /api/notifications/mark-all-read - Mark All as Read', () => {
    beforeEach(async () => {
      await Notification.deleteMany({});

      // Create multiple unread notifications for user
      await Notification.insertMany([
        {
          type: 'sop_submitted',
          title: 'Notification 1',
          message: 'Message 1',
          recipients: [{ user: regularUser._id, email: regularUser.email, deliveryStatus: 'pending' }],
          tenant: testTenant,
          createdBy: adminUser._id
        },
        {
          type: 'sop_approved',
          title: 'Notification 2',
          message: 'Message 2',
          recipients: [{ user: regularUser._id, email: regularUser.email, deliveryStatus: 'pending' }],
          tenant: testTenant,
          createdBy: adminUser._id
        },
        {
          type: 'system_maintenance',
          title: 'Admin Notification',
          message: 'For admin',
          recipients: [{ user: adminUser._id, email: adminUser.email, deliveryStatus: 'pending' }],
          tenant: testTenant,
          createdBy: adminUser._id
        }
      ]);
    });

    test('should mark all user notifications as read', async () => {
      const response = await request(app)
        .put('/api/notifications/mark-all-read')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.modifiedCount).toBe(2); // Only user's notifications

      // Verify in database
      const userNotifications = await Notification.find({
        'recipients.user': regularUser._id
      });

      userNotifications.forEach(notification => {
        const recipient = notification.recipients.find(r => r.user.toString() === regularUser._id.toString());
        expect(recipient.readAt).toBeTruthy();
        expect(recipient.deliveryStatus).toBe('delivered');
      });

      // Verify admin notification is untouched
      const adminNotifications = await Notification.find({
        'recipients.user': adminUser._id
      });

      const adminRecipient = adminNotifications[0].recipients.find(r => r.user.toString() === adminUser._id.toString());
      expect(adminRecipient.readAt).toBeFalsy();
    });

    test('should return 0 modified count when no unread notifications', async () => {
      // Mark all as read first
      await request(app)
        .put('/api/notifications/mark-all-read')
        .set('Authorization', `Bearer ${userToken}`);

      // Try again
      const response = await request(app)
        .put('/api/notifications/mark-all-read')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.modifiedCount).toBe(0);
    });

    test('should require authentication', async () => {
      const response = await request(app)
        .put('/api/notifications/mark-all-read');

      expect(response.status).toBe(401);
    });
  });

  describe('📊 GET /api/notifications/stats - Notification Statistics', () => {
    beforeEach(async () => {
      await Notification.deleteMany({});

      // Create mix of read and unread notifications
      await Notification.insertMany([
        {
          type: 'sop_submitted',
          title: 'Unread 1',
          message: 'Message 1',
          recipients: [{ user: regularUser._id, email: regularUser.email, deliveryStatus: 'pending' }],
          tenant: testTenant,
          createdBy: adminUser._id
        },
        {
          type: 'sop_approved',
          title: 'Unread 2',
          message: 'Message 2',
          recipients: [{ user: regularUser._id, email: regularUser.email, deliveryStatus: 'pending' }],
          tenant: testTenant,
          createdBy: adminUser._id
        },
        {
          type: 'system_maintenance',
          title: 'Read 1',
          message: 'Message 3',
          recipients: [{
            user: regularUser._id,
            email: regularUser.email,
            deliveryStatus: 'delivered',
            readAt: new Date()
          }],
          tenant: testTenant,
          createdBy: adminUser._id
        }
      ]);
    });

    test('should return correct notification statistics', async () => {
      const response = await request(app)
        .get('/api/notifications/stats')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toMatchObject({
        total: 3,
        unread: 2,
        byType: {
          sop_submitted: 1,
          sop_approved: 1,
          system_maintenance: 1
        }
      });
    });

    test('should return zero stats for user with no notifications', async () => {
      const response = await request(app)
        .get('/api/notifications/stats')
        .set('Authorization', `Bearer ${adminToken}`); // Admin has no notifications

      expect(response.status).toBe(200);
      expect(response.body.data).toMatchObject({
        total: 0,
        unread: 0,
        byType: {}
      });
    });

    test('should require authentication', async () => {
      const response = await request(app)
        .get('/api/notifications/stats');

      expect(response.status).toBe(401);
    });
  });

  describe('🗑️ DELETE /api/notifications/:id - Delete Notification', () => {
    let testNotification;

    beforeEach(async () => {
      await Notification.deleteMany({});

      testNotification = await Notification.create({
        type: 'sop_submitted',
        title: 'Test Notification',
        message: 'Test message',
        recipients: [{ user: regularUser._id, email: regularUser.email }],
        tenant: testTenant,
        createdBy: adminUser._id
      });
    });

    test('should delete notification successfully', async () => {
      const response = await request(app)
        .delete(`/api/notifications/${testNotification._id}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      // Verify deletion
      const deleted = await Notification.findById(testNotification._id);
      expect(deleted).toBeNull();
    });

    test('should return 404 for non-existent notification', async () => {
      const fakeId = new mongoose.Types.ObjectId();

      const response = await request(app)
        .delete(`/api/notifications/${fakeId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(404);
    });

    test('should not allow user to delete other users notifications', async () => {
      const response = await request(app)
        .delete(`/api/notifications/${testNotification._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(404);
    });

    test('should require authentication', async () => {
      const response = await request(app)
        .delete(`/api/notifications/${testNotification._id}`);

      expect(response.status).toBe(401);
    });
  });

  describe('🧪 POST /api/notifications/test - Test Notifications (Admin Only)', () => {
    test('should create test notification for admin', async () => {
      const testData = {
        type: 'system_maintenance',
        message: 'This is a test notification'
      };

      const response = await request(app)
        .post('/api/notifications/test')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(testData);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe('Test Notification');
      expect(response.body.data.message).toBe(testData.message);

      // Verify in database
      const notification = await Notification.findById(response.body.data._id);
      expect(notification).toBeTruthy();
      expect(notification.recipients[0].user.toString()).toBe(adminUser._id.toString());
    });

    test('should reject non-admin users', async () => {
      const response = await request(app)
        .post('/api/notifications/test')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ message: 'Test' });

      expect(response.status).toBe(403);
      expect(response.body.message).toBe('Not authorized to send test notifications');
    });

    test('should use default values when not provided', async () => {
      const response = await request(app)
        .post('/api/notifications/test')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({});

      expect(response.status).toBe(200);
      expect(response.body.data.type).toBe('system_maintenance');
      expect(response.body.data.message).toBe('This is a test notification');
    });

    test('should require authentication', async () => {
      const response = await request(app)
        .post('/api/notifications/test')
        .send({ message: 'Test' });

      expect(response.status).toBe(401);
    });
  });
});
