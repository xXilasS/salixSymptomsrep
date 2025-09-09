/**
 * 👤 USER CONTROLLER TESTS
 * Comprehensive test suite for user management
 */

const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const app = require('../../../working-server');
const User = require('../../../src/models/User');
const { setupTestDB, cleanupTestDB, generateTestToken } = require('../../helpers/database');

describe('👤 User Controller', () => {
  let mongoServer;
  let adminUser;
  let adminToken;
  let testUser;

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

    // Create test user
    testUser = await User.create({
      name: 'Test User',
      email: 'test@example.com',
      password: 'TestPass123!',
      legacyRole: 'qa',
      emailVerified: true
    });
  });

  afterEach(async () => {
    await User.deleteMany({});
  });

  describe('GET /api/users', () => {
    test('should get all users for admin', async () => {
      const response = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.data.length).toBe(2);
      expect(response.body.data[0].password).toBeUndefined();
    });

    test('should prevent non-admin access', async () => {
      const userToken = generateTestToken(testUser._id);

      await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    test('should require authentication', async () => {
      await request(app)
        .get('/api/users')
        .expect(401);
    });

    test('should paginate users', async () => {
      // Create additional users
      const users = Array(15).fill().map((_, i) => ({
        name: `User ${i + 1}`,
        email: `user${i + 1}@example.com`,
        password: 'TestPass123!',
        legacyRole: 'qa',
        emailVerified: true
      }));

      await User.create(users);

      const response = await request(app)
        .get('/api/users?page=1&limit=5')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.data.length).toBe(5);
      expect(response.body.pagination).toBeDefined();
      expect(response.body.pagination.total).toBeGreaterThan(5);
    });

    test('should filter users by role', async () => {
      // Create manager user
      await User.create({
        name: 'Manager User',
        email: 'manager@example.com',
        password: 'TestPass123!',
        legacyRole: 'manager',
        emailVerified: true
      });

      const response = await request(app)
        .get('/api/users?role=manager')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.data.every(user => user.legacyRole === 'manager')).toBe(true);
    });

    test('should search users by name or email', async () => {
      const response = await request(app)
        .get('/api/users?search=test')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.data.length).toBeGreaterThan(0);
      expect(response.body.data.some(user => 
        user.name.toLowerCase().includes('test') || 
        user.email.toLowerCase().includes('test')
      )).toBe(true);
    });
  });

  describe('GET /api/users/:id', () => {
    test('should get user by ID for admin', async () => {
      const response = await request(app)
        .get(`/api/users/${testUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data._id).toBe(testUser._id.toString());
      expect(response.body.data.password).toBeUndefined();
    });

    test('should allow users to get their own profile', async () => {
      const userToken = generateTestToken(testUser._id);

      const response = await request(app)
        .get(`/api/users/${testUser._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data._id).toBe(testUser._id.toString());
    });

    test('should prevent users from accessing other profiles', async () => {
      const userToken = generateTestToken(testUser._id);

      await request(app)
        .get(`/api/users/${adminUser._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    test('should return 404 for non-existent user', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();

      await request(app)
        .get(`/api/users/${nonExistentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });

    test('should handle invalid ObjectId format', async () => {
      await request(app)
        .get('/api/users/invalid-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(400);
    });
  });

  describe('POST /api/users', () => {
    test('should create new user with valid data', async () => {
      const userData = {
        name: 'New User',
        email: 'newuser@example.com',
        password: 'NewPass123!',
        legacyRole: 'qa'
      };

      const response = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(userData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.email).toBe(userData.email);
      expect(response.body.data.legacyRole).toBe(userData.legacyRole);
      expect(response.body.data.password).toBeUndefined();

      // Verify user was created in database
      const createdUser = await User.findById(response.body.data._id);
      expect(createdUser).toBeDefined();
      expect(createdUser.password).not.toBe(userData.password); // Should be hashed
    });

    test('should validate required fields', async () => {
      const incompleteUserData = {
        name: 'Incomplete User'
        // Missing email and password
      };

      const response = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(incompleteUserData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('email');
    });

    test('should prevent duplicate email addresses', async () => {
      const duplicateUserData = {
        name: 'Duplicate User',
        email: testUser.email, // Same as existing user
        password: 'DupePass123!',
        legacyRole: 'qa'
      };

      const response = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(duplicateUserData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already exists');
    });

    test('should validate password strength', async () => {
      const weakPasswordData = {
        name: 'Weak Password User',
        email: 'weak@example.com',
        password: '123', // Too weak
        legacyRole: 'qa'
      };

      const response = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(weakPasswordData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('password');
    });

    test('should validate email format', async () => {
      const invalidEmailData = {
        name: 'Invalid Email User',
        email: 'not-an-email',
        password: 'ValidPass123!',
        legacyRole: 'qa'
      };

      const response = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(invalidEmailData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('email');
    });

    test('should prevent non-admin user creation', async () => {
      const userToken = generateTestToken(testUser._id);
      
      const userData = {
        name: 'Unauthorized User',
        email: 'unauthorized@example.com',
        password: 'UnauthorizedPass123!',
        legacyRole: 'qa'
      };

      await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${userToken}`)
        .send(userData)
        .expect(403);
    });
  });

  describe('PUT /api/users/:id', () => {
    test('should update user with valid data', async () => {
      const updateData = {
        name: 'Updated Name',
        email: 'updated@example.com',
        legacyRole: 'manager'
      };

      const response = await request(app)
        .put(`/api/users/${testUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe(updateData.name);
      expect(response.body.data.email).toBe(updateData.email);
      expect(response.body.data.legacyRole).toBe(updateData.legacyRole);
    });

    test('should allow users to update their own profile', async () => {
      const userToken = generateTestToken(testUser._id);
      
      const updateData = {
        name: 'Self Updated Name'
      };

      const response = await request(app)
        .put(`/api/users/${testUser._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe(updateData.name);
    });

    test('should prevent users from updating other profiles', async () => {
      const userToken = generateTestToken(testUser._id);
      
      const updateData = {
        name: 'Unauthorized Update'
      };

      await request(app)
        .put(`/api/users/${adminUser._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(updateData)
        .expect(403);
    });

    test('should prevent role escalation by non-admin users', async () => {
      const userToken = generateTestToken(testUser._id);
      
      const updateData = {
        legacyRole: 'admin' // Trying to escalate to admin
      };

      const response = await request(app)
        .put(`/api/users/${testUser._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(updateData)
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('role');
    });

    test('should hash password when updated', async () => {
      const updateData = {
        password: 'NewPassword123!'
      };

      const response = await request(app)
        .put(`/api/users/${testUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify password was hashed
      const updatedUser = await User.findById(testUser._id).select('+password');
      expect(updatedUser.password).not.toBe(updateData.password);
      expect(updatedUser.password.startsWith('$2a$')).toBe(true);
    });

    test('should validate email uniqueness on update', async () => {
      const updateData = {
        email: adminUser.email // Try to use admin's email
      };

      const response = await request(app)
        .put(`/api/users/${testUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('email');
    });

    test('should return 404 for non-existent user', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();
      
      const updateData = {
        name: 'Non-existent User'
      };

      await request(app)
        .put(`/api/users/${nonExistentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(404);
    });
  });

  describe('DELETE /api/users/:id', () => {
    test('should delete user as admin', async () => {
      const response = await request(app)
        .delete(`/api/users/${testUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify user was deleted
      const deletedUser = await User.findById(testUser._id);
      expect(deletedUser).toBeNull();
    });

    test('should prevent non-admin user deletion', async () => {
      const userToken = generateTestToken(testUser._id);

      await request(app)
        .delete(`/api/users/${testUser._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    test('should prevent self-deletion', async () => {
      const response = await request(app)
        .delete(`/api/users/${adminUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('delete yourself');
    });

    test('should return 404 for non-existent user', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();

      await request(app)
        .delete(`/api/users/${nonExistentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });

    test('should handle cascade deletion of user data', async () => {
      // This would test cleanup of related data like submissions, notifications, etc.
      // Implementation depends on your cascade deletion strategy
      
      const response = await request(app)
        .delete(`/api/users/${testUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      
      // Verify related data cleanup
      // This is a placeholder - implement based on your cascade deletion logic
    });
  });

  describe('Security Tests', () => {
    test('should prevent password enumeration', async () => {
      // Test that error messages don't reveal whether email exists
      const userData = {
        name: 'Test User',
        email: 'existing@example.com',
        password: 'TestPass123!',
        legacyRole: 'qa'
      };

      // First create a user
      await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(userData)
        .expect(201);

      // Try to create another user with same email
      const response = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(userData)
        .expect(400);

      // Error message should be generic
      expect(response.body.message).not.toContain('exists');
      expect(response.body.message).toContain('validation');
    });

    test('should sanitize user input', async () => {
      const maliciousUserData = {
        name: '<script>alert("xss")</script>',
        email: 'malicious@example.com',
        password: 'MaliciousPass123!',
        legacyRole: 'qa'
      };

      const response = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(maliciousUserData)
        .expect(201);

      expect(response.body.data.name).not.toContain('<script>');
    });

    test('should prevent injection attacks in search', async () => {
      const maliciousQuery = {
        $where: 'function() { return true; }',
        search: '<script>alert("xss")</script>'
      };

      const response = await request(app)
        .get('/api/users')
        .query(maliciousQuery)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      // Should not execute malicious code
    });

    test('should rate limit user creation attempts', async () => {
      // This would test rate limiting on user creation
      // Implementation depends on your rate limiting strategy
      
      const userData = {
        name: 'Rate Limited User',
        email: 'ratelimited@example.com',
        password: 'RateLimitedPass123!',
        legacyRole: 'qa'
      };

      // Make multiple rapid requests
      const promises = Array(10).fill().map((_, i) =>
        request(app)
          .post('/api/users')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            ...userData,
            email: `ratelimited${i}@example.com`
          })
      );

      const responses = await Promise.all(promises);
      
      // Some requests should be rate limited
      const rateLimitedResponses = responses.filter(r => r.status === 429);
      expect(rateLimitedResponses.length).toBeGreaterThan(0);
    });
  });

  describe('Performance Tests', () => {
    test('should handle large user datasets efficiently', async () => {
      // Create 100 users
      const users = Array(100).fill().map((_, i) => ({
        name: `Performance User ${i + 1}`,
        email: `perf${i + 1}@example.com`,
        password: 'PerfPass123!',
        legacyRole: 'qa',
        emailVerified: true
      }));

      await User.create(users);

      const startTime = Date.now();
      
      const response = await request(app)
        .get('/api/users?limit=50')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const queryTime = Date.now() - startTime;

      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBe(50);
      expect(queryTime).toBeLessThan(1000); // Should complete within 1 second
    });

    test('should efficiently search users', async () => {
      const startTime = Date.now();
      
      const response = await request(app)
        .get('/api/users?search=test')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const searchTime = Date.now() - startTime;

      expect(response.body.success).toBe(true);
      expect(searchTime).toBeLessThan(500); // Should complete within 500ms
    });
  });
});
