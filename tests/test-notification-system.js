/**
 * COMPREHENSIVE NOTIFICATION SYSTEM TESTS
 * Tests notification creation, retrieval, marking as read, and real-time updates
 */

const mongoose = require('mongoose');
const request = require('supertest');
const app = require('./backend/src/app');
const User = require('./backend/src/models/User');
const Notification = require('./backend/src/models/Notification');
const SOPSubmission = require('./backend/src/models/SOPSubmission');
const SOPTemplate = require('./backend/src/models/SOPTemplate');

describe('🔔 Notification System Tests', () => {
  let adminToken, userToken;
  let adminUser, testUser;
  let testTemplate, testSubmission;

  beforeAll(async () => {
    // Connect to test database
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect('mongodb://localhost:27017/salix-sop-system-test');
    }

    // Clean up existing data
    await User.deleteMany({});
    await Notification.deleteMany({});
    await SOPSubmission.deleteMany({});
    await SOPTemplate.deleteMany({});

    // Create test users
    adminUser = await User.create({
      name: 'Test Admin',
      email: 'admin@test.com',
      password: 'password123',
      role: 'admin',
      tenant: new mongoose.Types.ObjectId()
    });

    testUser = await User.create({
      name: 'Test User',
      email: 'user@test.com',
      password: 'password123',
      role: 'user',
      tenant: adminUser.tenant
    });

    // Get auth tokens
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.com', password: 'password123' });
    adminToken = adminLogin.body.token;

    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'user@test.com', password: 'password123' });
    userToken = userLogin.body.token;

    // Create test SOP template
    testTemplate = await SOPTemplate.create({
      sopId: 'test-sop-001',
      title: 'Test SOP Template',
      description: 'Test template for notifications',
      category: 'Testing',
      version: '1.0',
      status: 'active',
      tenant: adminUser.tenant,
      createdBy: adminUser._id,
      formFields: [
        {
          id: 'test-field',
          type: 'text',
          label: 'Test Field',
          required: true
        }
      ]
    });
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Notification.deleteMany({});
    await SOPSubmission.deleteMany({});
    await SOPTemplate.deleteMany({});
    await mongoose.connection.close();
  });

  describe('📝 Notification Creation', () => {
    test('Should create notification when SOP is submitted', async () => {
      // Create SOP submission
      const submissionData = {
        sopTemplate: testTemplate._id,
        submittedBy: testUser._id,
        formData: {
          'test-field': 'Test value'
        },
        status: 'submitted'
      };

      const submission = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${userToken}`)
        .send(submissionData);

      expect(submission.status).toBe(201);
      testSubmission = submission.body.data;

      // Check if notification was created
      const notifications = await Notification.find({
        type: 'sop_submitted',
        relatedSOP: testSubmission._id
      });

      expect(notifications.length).toBeGreaterThan(0);
      expect(notifications[0].title).toContain('SOP Submitted');
      expect(notifications[0].recipients.length).toBeGreaterThan(0);
    });

    test('Should create notification for admin when SOP needs review', async () => {
      // Check notifications for admin
      const response = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      
      const sopNotifications = response.body.data.filter(n => 
        n.type === 'sop_submitted' && n.relatedSOP
      );
      
      expect(sopNotifications.length).toBeGreaterThan(0);
    });

    test('Should create test notification via API', async () => {
      const testNotificationData = {
        type: 'system_maintenance',
        message: 'This is a test notification for API testing'
      };

      const response = await request(app)
        .post('/api/notifications/test')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(testNotificationData);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe('Test Notification');
    });
  });

  describe('📖 Notification Retrieval', () => {
    test('Should get user notifications with pagination', async () => {
      const response = await request(app)
        .get('/api/notifications?page=1&limit=10')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.pagination).toBeDefined();
      expect(response.body.pagination.page).toBe(1);
      expect(response.body.pagination.limit).toBe(10);
    });

    test('Should filter notifications by user', async () => {
      // Get admin notifications
      const adminResponse = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${adminToken}`);

      // Get user notifications  
      const userResponse = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${userToken}`);

      expect(adminResponse.status).toBe(200);
      expect(userResponse.status).toBe(200);

      // Admin should have more notifications (receives SOP submissions)
      expect(adminResponse.body.data.length).toBeGreaterThanOrEqual(userResponse.body.data.length);
    });

    test('Should get notification stats', async () => {
      const response = await request(app)
        .get('/api/notifications/stats')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('total');
      expect(response.body.data).toHaveProperty('unread');
      expect(response.body.data).toHaveProperty('byType');
    });
  });

  describe('✅ Notification Management', () => {
    let testNotificationId;

    test('Should mark notification as read', async () => {
      // Get a notification first
      const getResponse = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(getResponse.body.data.length).toBeGreaterThan(0);
      testNotificationId = getResponse.body.data[0]._id;

      // Mark as read
      const markResponse = await request(app)
        .put(`/api/notifications/${testNotificationId}/read`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(markResponse.status).toBe(200);
      expect(markResponse.body.success).toBe(true);
    });

    test('Should mark all notifications as read', async () => {
      const response = await request(app)
        .put('/api/notifications/mark-all-read')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('modifiedCount');
    });

    test('Should delete notification', async () => {
      if (testNotificationId) {
        const response = await request(app)
          .delete(`/api/notifications/${testNotificationId}`)
          .set('Authorization', `Bearer ${adminToken}`);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
      }
    });
  });

  describe('⚙️ Notification Preferences', () => {
    test('Should update user notification preferences', async () => {
      const preferences = {
        email: true,
        inApp: true,
        sms: false
      };

      const response = await request(app)
        .put('/api/notifications/preferences')
        .set('Authorization', `Bearer ${testUser._id}`)
        .send(preferences);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('🔒 Security Tests', () => {
    test('Should not allow unauthorized access to notifications', async () => {
      const response = await request(app)
        .get('/api/notifications');

      expect(response.status).toBe(401);
    });

    test('Should not allow non-admin to send test notifications', async () => {
      const response = await request(app)
        .post('/api/notifications/test')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ message: 'Test' });

      expect(response.status).toBe(403);
    });

    test('Should not allow access to other users notifications', async () => {
      // This test would need specific implementation to verify
      // that users can only see their own notifications
      const response = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      // Verify that returned notifications belong to the user
      response.body.data.forEach(notification => {
        const userIsRecipient = notification.recipients.some(r => 
          r.user.toString() === testUser._id.toString()
        );
        expect(userIsRecipient).toBe(true);
      });
    });
  });
});

// Export for use in other test files
module.exports = {
  createTestNotification: async (type, title, message, userId, tenant) => {
    return await Notification.create({
      type,
      title,
      message,
      recipients: [{ user: userId }],
      tenant,
      createdBy: userId
    });
  }
};
