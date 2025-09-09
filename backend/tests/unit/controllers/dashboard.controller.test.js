/**
 * 📊 DASHBOARD CONTROLLER TESTS
 * Comprehensive test suite for dashboard metrics and data
 */

const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const app = require('../../../working-server');
const SOPSubmission = require('../../../src/models/SOPSubmission');
const SOPTemplate = require('../../../src/models/SOPTemplate');
const User = require('../../../src/models/User');
const Location = require('../../../src/models/Location');
const { setupTestDB, cleanupTestDB, generateTestToken } = require('../../helpers/database');

describe('📊 Dashboard Controller', () => {
  let mongoServer;
  let testUser;
  let testToken;
  let testTemplate;
  let testLocation;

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
      name: 'Dashboard User',
      email: 'dashboard@example.com',
      password: 'TestPass123!',
      legacyRole: 'manager',
      emailVerified: true
    });

    testToken = generateTestToken(testUser._id);

    // Create test location
    testLocation = await Location.create({
      name: 'Test Facility',
      code: 'TEST001',
      type: 'processing',
      address: {
        street: '123 Test St',
        city: 'Test City',
        state: 'TS',
        zipCode: '12345',
        country: 'USA'
      }
    });

    // Create test template
    testTemplate = await SOPTemplate.create({
      title: 'Test SOP Template',
      documentNumber: 'SOP-TEST-001',
      category: 'sanitation',
      description: 'Test template for dashboard',
      version: '1.0',
      isActive: true,
      createdBy: testUser._id,
      fields: [
        {
          name: 'test_field',
          label: 'Test Field',
          type: 'text',
          required: true
        }
      ]
    });
  });

  afterEach(async () => {
    await SOPSubmission.deleteMany({});
    await SOPTemplate.deleteMany({});
    await Location.deleteMany({});
    await User.deleteMany({});
  });

  describe('GET /api/dashboard/metrics', () => {
    beforeEach(async () => {
      // Create test submissions with various statuses
      const submissions = [
        {
          template: testTemplate._id,
          submittedBy: testUser._id,
          location: testLocation._id,
          status: 'submitted',
          formData: { test_field: 'value1' },
          submissionDate: new Date()
        },
        {
          template: testTemplate._id,
          submittedBy: testUser._id,
          location: testLocation._id,
          status: 'approved',
          formData: { test_field: 'value2' },
          submissionDate: new Date()
        },
        {
          template: testTemplate._id,
          submittedBy: testUser._id,
          location: testLocation._id,
          status: 'rejected',
          formData: { test_field: 'value3' },
          submissionDate: new Date(Date.now() - 24 * 60 * 60 * 1000) // Yesterday
        }
      ];

      await SOPSubmission.create(submissions);
    });

    test('should return comprehensive dashboard metrics', async () => {
      const response = await request(app)
        .get('/api/dashboard/metrics')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('totalSubmissions');
      expect(response.body.data).toHaveProperty('pendingApprovals');
      expect(response.body.data).toHaveProperty('approvedToday');
      expect(response.body.data).toHaveProperty('complianceScore');
      expect(response.body.data).toHaveProperty('statusBreakdown');
      expect(response.body.data).toHaveProperty('categoryBreakdown');
      expect(response.body.data).toHaveProperty('monthlyTrends');
    });

    test('should calculate metrics correctly', async () => {
      const response = await request(app)
        .get('/api/dashboard/metrics')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      const metrics = response.body.data;
      
      expect(metrics.totalSubmissions).toBe(3);
      expect(metrics.pendingApprovals).toBe(1); // Only 'submitted' status
      expect(metrics.approvedToday).toBe(1); // Only today's approved
      expect(metrics.complianceScore).toBeGreaterThan(0);
      expect(metrics.statusBreakdown).toHaveProperty('submitted', 1);
      expect(metrics.statusBreakdown).toHaveProperty('approved', 1);
      expect(metrics.statusBreakdown).toHaveProperty('rejected', 1);
    });

    test('should filter metrics by date range', async () => {
      const today = new Date().toISOString().split('T')[0];
      
      const response = await request(app)
        .get(`/api/dashboard/metrics?startDate=${today}&endDate=${today}`)
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      const metrics = response.body.data;
      
      // Should only include today's submissions
      expect(metrics.totalSubmissions).toBe(2);
    });

    test('should handle empty data gracefully', async () => {
      // Clear all submissions
      await SOPSubmission.deleteMany({});

      const response = await request(app)
        .get('/api/dashboard/metrics')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      const metrics = response.body.data;
      
      expect(metrics.totalSubmissions).toBe(0);
      expect(metrics.pendingApprovals).toBe(0);
      expect(metrics.approvedToday).toBe(0);
      expect(metrics.complianceScore).toBe(0);
    });

    test('should require authentication', async () => {
      await request(app)
        .get('/api/dashboard/metrics')
        .expect(401);
    });

    test('should use aggregation pipeline for performance', async () => {
      const aggregateSpy = jest.spyOn(SOPSubmission, 'aggregate');

      await request(app)
        .get('/api/dashboard/metrics')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(aggregateSpy).toHaveBeenCalled();
      aggregateSpy.mockRestore();
    });
  });

  describe('GET /api/dashboard/recent-submissions', () => {
    beforeEach(async () => {
      // Create multiple submissions for testing
      const submissions = Array(15).fill().map((_, i) => ({
        template: testTemplate._id,
        submittedBy: testUser._id,
        location: testLocation._id,
        status: i % 3 === 0 ? 'submitted' : i % 3 === 1 ? 'approved' : 'rejected',
        formData: { test_field: `value${i}` },
        submissionDate: new Date(Date.now() - i * 60 * 60 * 1000) // Spread over hours
      }));

      await SOPSubmission.create(submissions);
    });

    test('should return recent submissions with pagination', async () => {
      const response = await request(app)
        .get('/api/dashboard/recent-submissions?limit=5')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.data.length).toBe(5);
      expect(response.body.pagination).toBeDefined();
      expect(response.body.pagination.total).toBe(15);
    });

    test('should return submissions in chronological order', async () => {
      const response = await request(app)
        .get('/api/dashboard/recent-submissions?limit=10')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      const submissions = response.body.data;
      
      // Check if sorted by creation date (newest first)
      for (let i = 1; i < submissions.length; i++) {
        const current = new Date(submissions[i].createdAt);
        const previous = new Date(submissions[i - 1].createdAt);
        expect(current.getTime()).toBeLessThanOrEqual(previous.getTime());
      }
    });

    test('should include populated template and user data', async () => {
      const response = await request(app)
        .get('/api/dashboard/recent-submissions?limit=1')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      const submission = response.body.data[0];
      
      expect(submission.template).toBeDefined();
      expect(submission.template.title).toBeDefined();
      expect(submission.submittedBy).toBeDefined();
      expect(submission.submittedBy.name).toBeDefined();
    });

    test('should filter by status', async () => {
      const response = await request(app)
        .get('/api/dashboard/recent-submissions?status=approved')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.data.every(sub => sub.status === 'approved')).toBe(true);
    });

    test('should handle pagination correctly', async () => {
      const page1 = await request(app)
        .get('/api/dashboard/recent-submissions?page=1&limit=5')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      const page2 = await request(app)
        .get('/api/dashboard/recent-submissions?page=2&limit=5')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(page1.body.data.length).toBe(5);
      expect(page2.body.data.length).toBe(5);
      expect(page1.body.pagination.page).toBe(1);
      expect(page2.body.pagination.page).toBe(2);
      
      // Ensure no duplicate submissions
      const page1Ids = page1.body.data.map(s => s._id);
      const page2Ids = page2.body.data.map(s => s._id);
      const intersection = page1Ids.filter(id => page2Ids.includes(id));
      expect(intersection.length).toBe(0);
    });

    test('should require authentication', async () => {
      await request(app)
        .get('/api/dashboard/recent-submissions')
        .expect(401);
    });
  });

  describe('GET /api/dashboard/pending-approvals', () => {
    beforeEach(async () => {
      // Create submissions with different statuses
      const submissions = [
        {
          template: testTemplate._id,
          submittedBy: testUser._id,
          location: testLocation._id,
          status: 'submitted',
          formData: { test_field: 'pending1' },
          submissionDate: new Date(Date.now() - 2 * 60 * 60 * 1000) // 2 hours ago
        },
        {
          template: testTemplate._id,
          submittedBy: testUser._id,
          location: testLocation._id,
          status: 'submitted',
          formData: { test_field: 'pending2' },
          submissionDate: new Date(Date.now() - 1 * 60 * 60 * 1000) // 1 hour ago
        },
        {
          template: testTemplate._id,
          submittedBy: testUser._id,
          location: testLocation._id,
          status: 'approved',
          formData: { test_field: 'approved1' },
          submissionDate: new Date()
        }
      ];

      await SOPSubmission.create(submissions);
    });

    test('should return only pending submissions', async () => {
      const response = await request(app)
        .get('/api/dashboard/pending-approvals')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.data.length).toBe(2);
      expect(response.body.data.every(sub => sub.status === 'submitted')).toBe(true);
    });

    test('should sort by submission date (oldest first)', async () => {
      const response = await request(app)
        .get('/api/dashboard/pending-approvals')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      const submissions = response.body.data;
      
      // Check if sorted by submission date (oldest first for approvals)
      for (let i = 1; i < submissions.length; i++) {
        const current = new Date(submissions[i].submissionDate);
        const previous = new Date(submissions[i - 1].submissionDate);
        expect(current.getTime()).toBeGreaterThanOrEqual(previous.getTime());
      }
    });

    test('should include populated data for approval context', async () => {
      const response = await request(app)
        .get('/api/dashboard/pending-approvals')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      const submission = response.body.data[0];
      
      expect(submission.template).toBeDefined();
      expect(submission.template.title).toBeDefined();
      expect(submission.submittedBy).toBeDefined();
      expect(submission.submittedBy.name).toBeDefined();
    });

    test('should require authentication', async () => {
      await request(app)
        .get('/api/dashboard/pending-approvals')
        .expect(401);
    });
  });

  describe('Performance Tests', () => {
    test('should handle large datasets efficiently', async () => {
      // Create 1000 submissions
      const submissions = Array(1000).fill().map((_, i) => ({
        template: testTemplate._id,
        submittedBy: testUser._id,
        location: testLocation._id,
        status: i % 4 === 0 ? 'submitted' : i % 4 === 1 ? 'approved' : i % 4 === 2 ? 'rejected' : 'draft',
        formData: { test_field: `performance_test_${i}` },
        submissionDate: new Date(Date.now() - i * 60 * 1000) // Spread over minutes
      }));

      await SOPSubmission.create(submissions);

      const startTime = Date.now();
      
      const response = await request(app)
        .get('/api/dashboard/metrics')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      const queryTime = Date.now() - startTime;

      expect(response.body.success).toBe(true);
      expect(queryTime).toBeLessThan(1000); // Should complete within 1 second
    });

    test('should use efficient aggregation pipelines', async () => {
      const aggregateSpy = jest.spyOn(SOPSubmission, 'aggregate');

      await request(app)
        .get('/api/dashboard/recent-submissions')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(aggregateSpy).toHaveBeenCalled();
      
      // Verify aggregation pipeline is used instead of populate
      const calls = aggregateSpy.mock.calls;
      expect(calls.length).toBeGreaterThan(0);
      expect(calls[0][0]).toBeInstanceOf(Array); // Pipeline should be an array
      
      aggregateSpy.mockRestore();
    });
  });

  describe('Security Tests', () => {
    test('should prevent data injection in query parameters', async () => {
      const maliciousQuery = {
        $where: 'function() { return true; }',
        status: { $ne: null }
      };

      const response = await request(app)
        .get('/api/dashboard/metrics')
        .query(maliciousQuery)
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      // Should not execute malicious code
    });

    test('should validate date range parameters', async () => {
      const response = await request(app)
        .get('/api/dashboard/metrics?startDate=invalid&endDate=also-invalid')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Invalid date');
    });
  });
});
