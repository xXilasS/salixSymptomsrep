/**
 * END-TO-END NOTIFICATION WORKFLOW TESTS
 * Tests complete notification workflow from SOP submission to UI display
 */

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Notification = require('../../src/models/Notification');
const SOPSubmission = require('../../src/models/SOPSubmission');
const SOPTemplate = require('../../src/models/SOPTemplate');

describe('🔄 End-to-End Notification Workflow', () => {
  let adminUser, qaUser, regularUser;
  let adminToken, qaToken, userToken;
  let testTemplate, testTenant;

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

    // Create test SOP template
    testTemplate = await SOPTemplate.create({
      sopId: 'TEST-SOP-001',
      title: 'Test SOP Template',
      description: 'Test template for workflow testing',
      category: 'Testing',
      version: '1.0',
      status: 'active',
      tenant: testTenant,
      createdBy: adminUser._id,
      formFields: [
        {
          id: 'temperature',
          type: 'number',
          label: 'Temperature (°F)',
          required: true,
          validation: { min: 32, max: 212 }
        },
        {
          id: 'notes',
          type: 'textarea',
          label: 'Notes',
          required: false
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

  describe('📝 Complete SOP Submission to Notification Workflow', () => {
    test('should create notifications when SOP is submitted', async () => {
      // Step 1: User submits SOP
      const submissionData = {
        sopTemplate: testTemplate._id,
        formData: {
          temperature: 165,
          notes: 'Temperature recorded during lunch prep'
        },
        status: 'submitted'
      };

      const submissionResponse = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${userToken}`)
        .send(submissionData);

      expect(submissionResponse.status).toBe(201);
      const submission = submissionResponse.body.data;

      // Step 2: Verify notifications were created for reviewers
      const adminNotifications = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(adminNotifications.status).toBe(200);
      const sopNotifications = adminNotifications.body.data.filter(n => 
        n.type === 'sop_submitted' && n.relatedSOP === submission._id
      );

      expect(sopNotifications.length).toBeGreaterThan(0);
      expect(sopNotifications[0].title).toContain('SOP Submitted');
      expect(sopNotifications[0].message).toContain(testTemplate.title);

      // Step 3: Verify notification stats
      const statsResponse = await request(app)
        .get('/api/notifications/stats')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(statsResponse.status).toBe(200);
      expect(statsResponse.body.data.total).toBeGreaterThan(0);
      expect(statsResponse.body.data.unread).toBeGreaterThan(0);
      expect(statsResponse.body.data.byType.sop_submitted).toBeGreaterThan(0);
    });

    test('should update notifications when SOP status changes', async () => {
      // Step 1: Create initial submission
      const submissionData = {
        sopTemplate: testTemplate._id,
        formData: { temperature: 180, notes: 'Evening prep' },
        status: 'submitted'
      };

      const submissionResponse = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${userToken}`)
        .send(submissionData);

      const submission = submissionResponse.body.data;

      // Step 2: Admin approves the SOP
      const approvalResponse = await request(app)
        .put(`/api/sop-submissions/${submission._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'approved',
          reviewNotes: 'Temperature is within acceptable range'
        });

      expect(approvalResponse.status).toBe(200);

      // Step 3: Verify approval notification was created for submitter
      const userNotifications = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${userToken}`);

      expect(userNotifications.status).toBe(200);
      const approvalNotifications = userNotifications.body.data.filter(n => 
        n.type === 'sop_approved' && n.relatedSOP === submission._id
      );

      expect(approvalNotifications.length).toBeGreaterThan(0);
      expect(approvalNotifications[0].title).toContain('Approved');
    });

    test('should create correction notifications when SOP needs revision', async () => {
      // Step 1: Create submission
      const submissionData = {
        sopTemplate: testTemplate._id,
        formData: { temperature: 50, notes: 'Temperature too low' },
        status: 'submitted'
      };

      const submissionResponse = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${userToken}`)
        .send(submissionData);

      const submission = submissionResponse.body.data;

      // Step 2: QA requests corrections
      const correctionResponse = await request(app)
        .put(`/api/sop-submissions/${submission._id}`)
        .set('Authorization', `Bearer ${qaToken}`)
        .send({
          status: 'requires-correction',
          reviewNotes: 'Temperature is below safe cooking temperature. Please verify and resubmit.',
          corrections: [
            {
              field: 'temperature',
              issue: 'Temperature too low',
              suggestion: 'Ensure temperature reaches at least 165°F'
            }
          ]
        });

      expect(correctionResponse.status).toBe(200);

      // Step 3: Verify correction notification for submitter
      const userNotifications = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${userToken}`);

      expect(userNotifications.status).toBe(200);
      const correctionNotifications = userNotifications.body.data.filter(n => 
        n.type === 'sop_needs_correction' && n.relatedSOP === submission._id
      );

      expect(correctionNotifications.length).toBeGreaterThan(0);
      expect(correctionNotifications[0].title).toContain('Correction');
      expect(correctionNotifications[0].message).toContain('requires corrections');

      // Step 4: Verify corrections count API
      const correctionsCountResponse = await request(app)
        .get('/api/sop-submissions/corrections-count')
        .set('Authorization', `Bearer ${userToken}`);

      expect(correctionsCountResponse.status).toBe(200);
      expect(correctionsCountResponse.body.count).toBeGreaterThan(0);
    });
  });

  describe('🔄 Notification Interaction Workflow', () => {
    let testNotification;

    beforeEach(async () => {
      // Create a test notification
      testNotification = await Notification.create({
        type: 'sop_submitted',
        title: 'Test Workflow Notification',
        message: 'Testing notification interaction workflow',
        recipients: [{ user: regularUser._id, email: regularUser.email, deliveryStatus: 'pending' }],
        tenant: testTenant,
        createdBy: adminUser._id,
        metadata: {
          actionUrl: '/submissions',
          actionText: 'Review Submission'
        }
      });
    });

    test('should complete mark-as-read workflow', async () => {
      // Step 1: Get notifications (should show as unread)
      const getResponse = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${userToken}`);

      expect(getResponse.status).toBe(200);
      const notification = getResponse.body.data.find(n => n._id === testNotification._id.toString());
      expect(notification).toBeTruthy();
      expect(notification.recipients[0].readAt).toBeFalsy();

      // Step 2: Mark as read
      const markResponse = await request(app)
        .put(`/api/notifications/${testNotification._id}/read`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(markResponse.status).toBe(200);
      expect(markResponse.body.success).toBe(true);

      // Step 3: Verify notification is now marked as read
      const verifyResponse = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${userToken}`);

      const updatedNotification = verifyResponse.body.data.find(n => n._id === testNotification._id.toString());
      expect(updatedNotification.recipients[0].readAt).toBeTruthy();
      expect(updatedNotification.recipients[0].deliveryStatus).toBe('delivered');

      // Step 4: Verify stats reflect the change
      const statsResponse = await request(app)
        .get('/api/notifications/stats')
        .set('Authorization', `Bearer ${userToken}`);

      expect(statsResponse.body.data.unread).toBe(0);
    });

    test('should complete mark-all-as-read workflow', async () => {
      // Create multiple unread notifications
      await Notification.insertMany([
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
          title: 'Notification 3',
          message: 'Message 3',
          recipients: [{ user: regularUser._id, email: regularUser.email, deliveryStatus: 'pending' }],
          tenant: testTenant,
          createdBy: adminUser._id
        }
      ]);

      // Step 1: Verify multiple unread notifications
      const initialStats = await request(app)
        .get('/api/notifications/stats')
        .set('Authorization', `Bearer ${userToken}`);

      expect(initialStats.body.data.unread).toBeGreaterThan(1);

      // Step 2: Mark all as read
      const markAllResponse = await request(app)
        .put('/api/notifications/mark-all-read')
        .set('Authorization', `Bearer ${userToken}`);

      expect(markAllResponse.status).toBe(200);
      expect(markAllResponse.body.data.modifiedCount).toBeGreaterThan(1);

      // Step 3: Verify all are now read
      const finalStats = await request(app)
        .get('/api/notifications/stats')
        .set('Authorization', `Bearer ${userToken}`);

      expect(finalStats.body.data.unread).toBe(0);
    });
  });

  describe('🔒 Multi-User Notification Isolation', () => {
    test('should maintain proper user isolation throughout workflow', async () => {
      // Step 1: Create notifications for different users
      await Notification.insertMany([
        {
          type: 'sop_submitted',
          title: 'Admin Notification',
          message: 'For admin only',
          recipients: [{ user: adminUser._id, email: adminUser.email }],
          tenant: testTenant,
          createdBy: regularUser._id
        },
        {
          type: 'sop_approved',
          title: 'User Notification',
          message: 'For user only',
          recipients: [{ user: regularUser._id, email: regularUser.email }],
          tenant: testTenant,
          createdBy: adminUser._id
        },
        {
          type: 'system_maintenance',
          title: 'QA Notification',
          message: 'For QA only',
          recipients: [{ user: qaUser._id, email: qaUser.email }],
          tenant: testTenant,
          createdBy: adminUser._id
        }
      ]);

      // Step 2: Verify each user sees only their notifications
      const adminNotifications = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${adminToken}`);

      const userNotifications = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${userToken}`);

      const qaNotifications = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${qaToken}`);

      // Verify isolation
      expect(adminNotifications.body.data.some(n => n.title === 'Admin Notification')).toBe(true);
      expect(adminNotifications.body.data.some(n => n.title === 'User Notification')).toBe(false);
      expect(adminNotifications.body.data.some(n => n.title === 'QA Notification')).toBe(false);

      expect(userNotifications.body.data.some(n => n.title === 'User Notification')).toBe(true);
      expect(userNotifications.body.data.some(n => n.title === 'Admin Notification')).toBe(false);
      expect(userNotifications.body.data.some(n => n.title === 'QA Notification')).toBe(false);

      expect(qaNotifications.body.data.some(n => n.title === 'QA Notification')).toBe(true);
      expect(qaNotifications.body.data.some(n => n.title === 'Admin Notification')).toBe(false);
      expect(qaNotifications.body.data.some(n => n.title === 'User Notification')).toBe(false);

      // Step 3: Verify stats are user-specific
      const adminStats = await request(app)
        .get('/api/notifications/stats')
        .set('Authorization', `Bearer ${adminToken}`);

      const userStats = await request(app)
        .get('/api/notifications/stats')
        .set('Authorization', `Bearer ${userToken}`);

      expect(adminStats.body.data.total).not.toBe(userStats.body.data.total);
    });
  });

  describe('⚡ Performance and Scalability', () => {
    test('should handle large numbers of notifications efficiently', async () => {
      // Create 100 notifications for user
      const notifications = [];
      for (let i = 1; i <= 100; i++) {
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

      // Test pagination performance
      const startTime = Date.now();
      
      const response = await request(app)
        .get('/api/notifications?page=1&limit=20')
        .set('Authorization', `Bearer ${userToken}`);

      const endTime = Date.now();
      const responseTime = endTime - startTime;

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(20);
      expect(response.body.meta.pagination.total).toBe(100);
      expect(responseTime).toBeLessThan(1000); // Should respond within 1 second
    });
  });
});
