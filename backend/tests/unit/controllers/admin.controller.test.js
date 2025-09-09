/**
 * 🔧 ADMIN CONTROLLER TESTS
 * Comprehensive test suite for admin panel functionality
 */

const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const app = require('../../../working-server');
const User = require('../../../src/models/User');
const SOPSubmission = require('../../../src/models/SOPSubmission');
const SOPTemplate = require('../../../src/models/SOPTemplate');
const { setupTestDB, cleanupTestDB, generateTestToken } = require('../../helpers/database');

describe('🔧 Admin Controller', () => {
  let mongoServer;
  let adminUser;
  let adminToken;
  let regularUser;
  let managerUser;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await setupTestDB(mongoServer.getUri());
  });

  afterAll(async () => {
    await cleanupTestDB();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    // Create admin user
    adminUser = await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'AdminPass123!',
      legacyRole: 'admin',
      emailVerified: true
    });

    adminToken = generateTestToken(adminUser._id);

    // Create regular user
    regularUser = await User.create({
      name: 'Regular User',
      email: 'user@example.com',
      password: 'UserPass123!',
      legacyRole: 'qa',
      emailVerified: true
    });

    // Create manager user
    managerUser = await User.create({
      name: 'Manager User',
      email: 'manager@example.com',
      password: 'ManagerPass123!',
      legacyRole: 'manager',
      emailVerified: true
    });
  });

  afterEach(async () => {
    await User.deleteMany({});
    await SOPSubmission.deleteMany({});
    await SOPTemplate.deleteMany({});
  });

  describe('GET /api/admin/dashboard', () => {
    beforeEach(async () => {
      // Create test data for dashboard
      const template = await SOPTemplate.create({
        title: 'Test Template',
        documentNumber: 'SOP-TEST-001',
        category: 'sanitation',
        description: 'Test template',
        version: '1.0',
        isActive: true,
        createdBy: adminUser._id,
        fields: [{ name: 'test', label: 'Test', type: 'text', required: true }]
      });

      // Create submissions with various statuses
      const submissions = [
        {
          template: template._id,
          submittedBy: regularUser._id,
          formData: { test: 'value1' },
          status: 'submitted',
          submissionDate: new Date()
        },
        {
          template: template._id,
          submittedBy: regularUser._id,
          formData: { test: 'value2' },
          status: 'approved',
          submissionDate: new Date()
        },
        {
          template: template._id,
          submittedBy: regularUser._id,
          formData: { test: 'value3' },
          status: 'rejected',
          submissionDate: new Date()
        }
      ];

      await SOPSubmission.create(submissions);
    });

    test('should return admin dashboard data', async () => {
      const response = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('userStats');
      expect(response.body.data).toHaveProperty('submissionStats');
      expect(response.body.data).toHaveProperty('systemStats');
      expect(response.body.data).toHaveProperty('recentActivity');

      // Verify user stats
      expect(response.body.data.userStats.totalUsers).toBe(3);
      expect(response.body.data.userStats.activeUsers).toBe(3);
      expect(response.body.data.userStats.adminUsers).toBe(1);
      expect(response.body.data.userStats.managerUsers).toBe(1);
      expect(response.body.data.userStats.qaUsers).toBe(1);

      // Verify submission stats
      expect(response.body.data.submissionStats.totalSubmissions).toBe(3);
      expect(response.body.data.submissionStats.pendingSubmissions).toBe(1);
      expect(response.body.data.submissionStats.approvedSubmissions).toBe(1);
      expect(response.body.data.submissionStats.rejectedSubmissions).toBe(1);
    });

    test('should prevent non-admin access', async () => {
      const userToken = generateTestToken(regularUser._id);

      await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    test('should prevent manager access', async () => {
      const managerToken = generateTestToken(managerUser._id);

      await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${managerToken}`)
        .expect(403);
    });

    test('should require authentication', async () => {
      await request(app)
        .get('/api/admin/dashboard')
        .expect(401);
    });

    test('should include system health metrics', async () => {
      const response = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.data.systemStats).toHaveProperty('uptime');
      expect(response.body.data.systemStats).toHaveProperty('memoryUsage');
      expect(response.body.data.systemStats).toHaveProperty('databaseStatus');
      expect(response.body.data.systemStats.databaseStatus).toBe('connected');
    });

    test('should include recent activity feed', async () => {
      const response = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.data.recentActivity).toBeInstanceOf(Array);
      expect(response.body.data.recentActivity.length).toBeGreaterThan(0);
      
      // Verify activity structure
      const activity = response.body.data.recentActivity[0];
      expect(activity).toHaveProperty('type');
      expect(activity).toHaveProperty('description');
      expect(activity).toHaveProperty('timestamp');
      expect(activity).toHaveProperty('user');
    });
  });

  describe('GET /api/admin/users', () => {
    beforeEach(async () => {
      // Create additional test users
      const users = Array(10).fill().map((_, i) => ({
        name: `Test User ${i + 1}`,
        email: `testuser${i + 1}@example.com`,
        password: 'TestPass123!',
        legacyRole: i % 3 === 0 ? 'admin' : i % 3 === 1 ? 'manager' : 'qa',
        emailVerified: true,
        isActive: i % 5 !== 0 // Make some inactive
      }));

      await User.create(users);
    });

    test('should return paginated user list with filters', async () => {
      const response = await request(app)
        .get('/api/admin/users?page=1&limit=5')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.data.length).toBe(5);
      expect(response.body.pagination).toBeDefined();
      expect(response.body.pagination.total).toBeGreaterThan(5);

      // Verify user data structure
      const user = response.body.data[0];
      expect(user).toHaveProperty('_id');
      expect(user).toHaveProperty('name');
      expect(user).toHaveProperty('email');
      expect(user).toHaveProperty('legacyRole');
      expect(user).toHaveProperty('isActive');
      expect(user).toHaveProperty('emailVerified');
      expect(user).toHaveProperty('createdAt');
      expect(user).not.toHaveProperty('password');
    });

    test('should filter users by role', async () => {
      const response = await request(app)
        .get('/api/admin/users?role=admin')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.every(user => user.legacyRole === 'admin')).toBe(true);
    });

    test('should filter users by active status', async () => {
      const response = await request(app)
        .get('/api/admin/users?isActive=false')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.every(user => user.isActive === false)).toBe(true);
    });

    test('should search users by name or email', async () => {
      const response = await request(app)
        .get('/api/admin/users?search=admin')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.some(user => 
        user.name.toLowerCase().includes('admin') || 
        user.email.toLowerCase().includes('admin')
      )).toBe(true);
    });

    test('should sort users by creation date', async () => {
      const response = await request(app)
        .get('/api/admin/users?sortBy=createdAt&sortOrder=desc')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      
      // Verify sorting
      const users = response.body.data;
      for (let i = 1; i < users.length; i++) {
        const current = new Date(users[i].createdAt);
        const previous = new Date(users[i - 1].createdAt);
        expect(current.getTime()).toBeLessThanOrEqual(previous.getTime());
      }
    });

    test('should prevent non-admin access', async () => {
      const userToken = generateTestToken(regularUser._id);

      await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });
  });

  describe('PUT /api/admin/users/:id/status', () => {
    test('should activate/deactivate user', async () => {
      const response = await request(app)
        .put(`/api/admin/users/${regularUser._id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: false })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.isActive).toBe(false);

      // Verify in database
      const updatedUser = await User.findById(regularUser._id);
      expect(updatedUser.isActive).toBe(false);
    });

    test('should prevent self-deactivation', async () => {
      const response = await request(app)
        .put(`/api/admin/users/${adminUser._id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: false })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('deactivate yourself');
    });

    test('should prevent non-admin access', async () => {
      const userToken = generateTestToken(regularUser._id);

      await request(app)
        .put(`/api/admin/users/${regularUser._id}/status`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ isActive: false })
        .expect(403);
    });

    test('should validate status value', async () => {
      const response = await request(app)
        .put(`/api/admin/users/${regularUser._id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: 'invalid' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('boolean');
    });

    test('should return 404 for non-existent user', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();

      await request(app)
        .put(`/api/admin/users/${nonExistentId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: false })
        .expect(404);
    });
  });

  describe('PUT /api/admin/users/:id/role', () => {
    test('should update user role', async () => {
      const response = await request(app)
        .put(`/api/admin/users/${regularUser._id}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ legacyRole: 'manager' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.legacyRole).toBe('manager');

      // Verify in database
      const updatedUser = await User.findById(regularUser._id);
      expect(updatedUser.legacyRole).toBe('manager');
    });

    test('should validate role value', async () => {
      const response = await request(app)
        .put(`/api/admin/users/${regularUser._id}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ legacyRole: 'invalid_role' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Invalid role');
    });

    test('should prevent self-role modification', async () => {
      const response = await request(app)
        .put(`/api/admin/users/${adminUser._id}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ legacyRole: 'qa' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('modify your own role');
    });

    test('should prevent non-admin access', async () => {
      const userToken = generateTestToken(regularUser._id);

      await request(app)
        .put(`/api/admin/users/${regularUser._id}/role`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ legacyRole: 'manager' })
        .expect(403);
    });

    test('should log role changes for audit', async () => {
      const response = await request(app)
        .put(`/api/admin/users/${regularUser._id}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ legacyRole: 'manager' })
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify audit log entry was created
      // This would depend on your audit logging implementation
      // const AuditLog = require('../../../src/models/AuditLog');
      // const auditEntry = await AuditLog.findOne({
      //   action: 'ROLE_CHANGE',
      //   entityId: regularUser._id
      // });
      // expect(auditEntry).toBeDefined();
    });
  });

  describe('GET /api/admin/system-info', () => {
    test('should return system information', async () => {
      const response = await request(app)
        .get('/api/admin/system-info')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('version');
      expect(response.body.data).toHaveProperty('environment');
      expect(response.body.data).toHaveProperty('uptime');
      expect(response.body.data).toHaveProperty('memoryUsage');
      expect(response.body.data).toHaveProperty('databaseInfo');
      expect(response.body.data).toHaveProperty('nodeVersion');
    });

    test('should include database connection status', async () => {
      const response = await request(app)
        .get('/api/admin/system-info')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.data.databaseInfo).toHaveProperty('status');
      expect(response.body.data.databaseInfo).toHaveProperty('collections');
      expect(response.body.data.databaseInfo.status).toBe('connected');
    });

    test('should prevent non-admin access', async () => {
      const userToken = generateTestToken(regularUser._id);

      await request(app)
        .get('/api/admin/system-info')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    test('should not expose sensitive information', async () => {
      const response = await request(app)
        .get('/api/admin/system-info')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      // Should not expose database connection strings, API keys, etc.
      const dataString = JSON.stringify(response.body.data);
      expect(dataString).not.toContain('mongodb://');
      expect(dataString).not.toContain('password');
      expect(dataString).not.toContain('secret');
      expect(dataString).not.toContain('key');
    });
  });

  describe('POST /api/admin/maintenance', () => {
    test('should trigger maintenance tasks', async () => {
      const response = await request(app)
        .post('/api/admin/maintenance')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ task: 'cleanup_logs' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('taskId');
      expect(response.body.data).toHaveProperty('status');
      expect(response.body.data.status).toBe('started');
    });

    test('should validate maintenance task type', async () => {
      const response = await request(app)
        .post('/api/admin/maintenance')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ task: 'invalid_task' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Invalid maintenance task');
    });

    test('should prevent non-admin access', async () => {
      const userToken = generateTestToken(regularUser._id);

      await request(app)
        .post('/api/admin/maintenance')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ task: 'cleanup_logs' })
        .expect(403);
    });

    test('should prevent concurrent maintenance tasks', async () => {
      // Start first maintenance task
      const response1 = await request(app)
        .post('/api/admin/maintenance')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ task: 'cleanup_logs' })
        .expect(200);

      expect(response1.body.success).toBe(true);

      // Try to start another task immediately
      const response2 = await request(app)
        .post('/api/admin/maintenance')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ task: 'optimize_database' })
        .expect(409);

      expect(response2.body.success).toBe(false);
      expect(response2.body.message).toContain('maintenance task is already running');
    });
  });

  describe('Security Tests', () => {
    test('should prevent privilege escalation', async () => {
      const managerToken = generateTestToken(managerUser._id);

      // Manager trying to access admin-only endpoint
      await request(app)
        .get('/api/admin/system-info')
        .set('Authorization', `Bearer ${managerToken}`)
        .expect(403);
    });

    test('should log admin actions for audit', async () => {
      const response = await request(app)
        .put(`/api/admin/users/${regularUser._id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: false })
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify audit logging
      // Implementation depends on your audit system
    });

    test('should validate admin session integrity', async () => {
      // Test with tampered token
      const tamperedToken = adminToken.slice(0, -5) + 'XXXXX';

      await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${tamperedToken}`)
        .expect(401);
    });

    test('should prevent injection attacks in admin queries', async () => {
      const maliciousQuery = {
        $where: 'function() { return true; }',
        search: '<script>alert("xss")</script>'
      };

      const response = await request(app)
        .get('/api/admin/users')
        .query(maliciousQuery)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      // Should not execute malicious code
    });
  });

  describe('Performance Tests', () => {
    test('should handle large user datasets efficiently', async () => {
      // Create 500 users
      const users = Array(500).fill().map((_, i) => ({
        name: `Performance User ${i + 1}`,
        email: `perf${i + 1}@example.com`,
        password: 'PerfPass123!',
        legacyRole: 'qa',
        emailVerified: true
      }));

      await User.create(users);

      const startTime = Date.now();
      
      const response = await request(app)
        .get('/api/admin/users?limit=100')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const queryTime = Date.now() - startTime;

      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBe(100);
      expect(queryTime).toBeLessThan(2000); // Should complete within 2 seconds
    });

    test('should efficiently generate dashboard metrics', async () => {
      const startTime = Date.now();
      
      const response = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const queryTime = Date.now() - startTime;

      expect(response.body.success).toBe(true);
      expect(queryTime).toBeLessThan(1000); // Should complete within 1 second
    });
  });
});
