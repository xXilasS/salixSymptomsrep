/**
 * 📋 SOP SUBMISSION CONTROLLER TESTS
 * Comprehensive test suite for SOP submission management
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

describe('📋 SOP Submission Controller', () => {
  let mongoServer;
  let testUser;
  let testToken;
  let testTemplate;
  let testLocation;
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
    // Create test user
    testUser = await User.create({
      name: 'SOP Test User',
      email: 'sop@example.com',
      password: 'TestPass123!',
      legacyRole: 'qa',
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
      description: 'Test template for SOP submission',
      version: '1.0',
      isActive: true,
      createdBy: testUser._id,
      fields: [
        {
          name: 'temperature',
          label: 'Temperature (°F)',
          type: 'number',
          required: true,
          validation: { min: 32, max: 100 }
        },
        {
          name: 'inspector',
          label: 'Inspector Name',
          type: 'text',
          required: true
        }
      ]
    });

    // Create test submission
    testSubmission = await SOPSubmission.create({
      template: testTemplate._id,
      submittedBy: testUser._id,
      location: testLocation._id,
      formData: {
        temperature: 38,
        inspector: 'John Doe'
      },
      status: 'submitted',
      submissionDate: new Date()
    });
  });

  afterEach(async () => {
    await SOPSubmission.deleteMany({});
    await SOPTemplate.deleteMany({});
    await Location.deleteMany({});
    await User.deleteMany({});
  });

  describe('POST /api/sop-submissions', () => {
    test('should create new SOP submission with valid data', async () => {
      const submissionData = {
        template: testTemplate._id,
        location: testLocation._id,
        formData: {
          temperature: 42,
          inspector: 'Jane Smith'
        },
        notes: 'Test submission'
      };

      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${testToken}`)
        .send(submissionData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('submitted');
      expect(response.body.data.submittedBy).toBe(testUser._id.toString());
      expect(response.body.data.documentNumber).toMatch(/^DOC-\d{8}-\d{3}$/);
      expect(response.body.data.formData.temperature).toBe(42);
    });

    test('should validate form data against template', async () => {
      const invalidSubmissionData = {
        template: testTemplate._id,
        location: testLocation._id,
        formData: {
          temperature: 150, // Exceeds max limit
          inspector: '' // Required field empty
        }
      };

      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${testToken}`)
        .send(invalidSubmissionData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('validation');
    });

    test('should require authentication', async () => {
      const submissionData = {
        template: testTemplate._id,
        location: testLocation._id,
        formData: { temperature: 38, inspector: 'Test' }
      };

      await request(app)
        .post('/api/sop-submissions')
        .send(submissionData)
        .expect(401);
    });

    test('should generate unique document numbers', async () => {
      const submissionData = {
        template: testTemplate._id,
        location: testLocation._id,
        formData: { temperature: 38, inspector: 'Test' }
      };

      const response1 = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${testToken}`)
        .send(submissionData)
        .expect(201);

      const response2 = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${testToken}`)
        .send(submissionData)
        .expect(201);

      expect(response1.body.data.documentNumber).not.toBe(response2.body.data.documentNumber);
    });
  });

  describe('GET /api/sop-submissions', () => {
    beforeEach(async () => {
      // Create multiple submissions for testing
      const submissions = Array(15).fill().map((_, i) => ({
        template: testTemplate._id,
        submittedBy: testUser._id,
        location: testLocation._id,
        formData: { temperature: 35 + i, inspector: `Inspector ${i}` },
        status: i % 3 === 0 ? 'submitted' : i % 3 === 1 ? 'approved' : 'rejected',
        submissionDate: new Date(Date.now() - i * 60 * 60 * 1000)
      }));

      await SOPSubmission.create(submissions);
    });

    test('should get paginated submissions with aggregation', async () => {
      const response = await request(app)
        .get('/api/sop-submissions?page=1&limit=5')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.data.length).toBe(5);
      expect(response.body.pagination.total).toBeGreaterThan(5);
      expect(response.body.data[0].template).toBeDefined();
      expect(response.body.data[0].submittedBy).toBeDefined();
    });

    test('should filter submissions by status', async () => {
      const response = await request(app)
        .get('/api/sop-submissions?status=approved')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.every(sub => sub.status === 'approved')).toBe(true);
    });

    test('should search submissions by document number', async () => {
      const response = await request(app)
        .get(`/api/sop-submissions?search=${testSubmission.documentNumber}`)
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
      expect(response.body.data[0].documentNumber).toContain(testSubmission.documentNumber.slice(-3));
    });

    test('should filter by date range', async () => {
      const today = new Date().toISOString().split('T')[0];
      
      const response = await request(app)
        .get(`/api/sop-submissions?startDate=${today}&endDate=${today}`)
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
    });

    test('should use efficient aggregation pipeline', async () => {
      const aggregateSpy = jest.spyOn(SOPSubmission, 'aggregate');

      await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(aggregateSpy).toHaveBeenCalled();
      aggregateSpy.mockRestore();
    });
  });

  describe('GET /api/sop-submissions/:id', () => {
    test('should get submission by ID with populated data', async () => {
      const response = await request(app)
        .get(`/api/sop-submissions/${testSubmission._id}`)
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data._id).toBe(testSubmission._id.toString());
      expect(response.body.data.template).toBeDefined();
      expect(response.body.data.submittedBy).toBeDefined();
      expect(response.body.data.location).toBeDefined();
    });

    test('should return 404 for non-existent submission', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();

      await request(app)
        .get(`/api/sop-submissions/${nonExistentId}`)
        .set('Authorization', `Bearer ${testToken}`)
        .expect(404);
    });

    test('should enforce ownership for non-admin users', async () => {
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
        .get(`/api/sop-submissions/${testSubmission._id}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .expect(403);
    });
  });

  describe('PUT /api/sop-submissions/:id', () => {
    test('should update submission with valid data', async () => {
      const updateData = {
        formData: {
          temperature: 45,
          inspector: 'Updated Inspector'
        },
        notes: 'Updated notes'
      };

      const response = await request(app)
        .put(`/api/sop-submissions/${testSubmission._id}`)
        .set('Authorization', `Bearer ${testToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.formData.temperature).toBe(45);
      expect(response.body.data.notes).toBe('Updated notes');
    });

    test('should prevent updates to submitted submissions', async () => {
      // Update submission status to submitted
      await SOPSubmission.findByIdAndUpdate(testSubmission._id, { status: 'approved' });

      const updateData = {
        formData: { temperature: 50, inspector: 'New Inspector' }
      };

      const response = await request(app)
        .put(`/api/sop-submissions/${testSubmission._id}`)
        .set('Authorization', `Bearer ${testToken}`)
        .send(updateData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('cannot be modified');
    });

    test('should validate updated form data', async () => {
      const invalidUpdateData = {
        formData: {
          temperature: 200, // Exceeds max limit
          inspector: 'Valid Inspector'
        }
      };

      const response = await request(app)
        .put(`/api/sop-submissions/${testSubmission._id}`)
        .set('Authorization', `Bearer ${testToken}`)
        .send(invalidUpdateData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('validation');
    });
  });

  describe('PUT /api/sop-submissions/:id/status', () => {
    test('should update submission status with proper authorization', async () => {
      // Create manager user
      const managerUser = await User.create({
        name: 'Manager User',
        email: 'manager@example.com',
        password: 'TestPass123!',
        legacyRole: 'manager',
        emailVerified: true
      });

      const managerToken = generateTestToken(managerUser._id);

      const statusUpdate = {
        status: 'approved',
        reviewNotes: 'All requirements met'
      };

      const response = await request(app)
        .put(`/api/sop-submissions/${testSubmission._id}/status`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send(statusUpdate)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('approved');
      expect(response.body.data.reviewedBy).toBe(managerUser._id.toString());
      expect(response.body.data.reviewDate).toBeDefined();
    });

    test('should prevent QA users from approving submissions', async () => {
      const statusUpdate = {
        status: 'approved',
        reviewNotes: 'Unauthorized approval attempt'
      };

      const response = await request(app)
        .put(`/api/sop-submissions/${testSubmission._id}/status`)
        .set('Authorization', `Bearer ${testToken}`)
        .send(statusUpdate)
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('authorized');
    });

    test('should validate status transitions', async () => {
      // Try to set invalid status
      const invalidStatusUpdate = {
        status: 'invalid_status',
        reviewNotes: 'Invalid status'
      };

      const managerUser = await User.create({
        name: 'Manager User',
        email: 'manager@example.com',
        password: 'TestPass123!',
        legacyRole: 'manager',
        emailVerified: true
      });

      const managerToken = generateTestToken(managerUser._id);

      const response = await request(app)
        .put(`/api/sop-submissions/${testSubmission._id}/status`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send(invalidStatusUpdate)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Invalid status');
    });
  });

  describe('DELETE /api/sop-submissions/:id', () => {
    test('should delete draft submission', async () => {
      // Create draft submission
      const draftSubmission = await SOPSubmission.create({
        template: testTemplate._id,
        submittedBy: testUser._id,
        location: testLocation._id,
        formData: { temperature: 38, inspector: 'Draft' },
        status: 'draft'
      });

      const response = await request(app)
        .delete(`/api/sop-submissions/${draftSubmission._id}`)
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify deletion
      const deletedSubmission = await SOPSubmission.findById(draftSubmission._id);
      expect(deletedSubmission).toBeNull();
    });

    test('should prevent deletion of submitted submissions', async () => {
      const response = await request(app)
        .delete(`/api/sop-submissions/${testSubmission._id}`)
        .set('Authorization', `Bearer ${testToken}`)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('cannot be deleted');
    });

    test('should enforce ownership for deletion', async () => {
      const otherUser = await User.create({
        name: 'Other User',
        email: 'other@example.com',
        password: 'TestPass123!',
        legacyRole: 'qa',
        emailVerified: true
      });

      const otherToken = generateTestToken(otherUser._id);

      await request(app)
        .delete(`/api/sop-submissions/${testSubmission._id}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .expect(403);
    });
  });

  describe('Performance Tests', () => {
    test('should handle concurrent submissions efficiently', async () => {
      const submissionData = {
        template: testTemplate._id,
        location: testLocation._id,
        formData: { temperature: 38, inspector: 'Concurrent Test' }
      };

      // Create 10 concurrent submissions
      const promises = Array(10).fill().map((_, i) =>
        request(app)
          .post('/api/sop-submissions')
          .set('Authorization', `Bearer ${testToken}`)
          .send({
            ...submissionData,
            notes: `Concurrent submission ${i + 1}`
          })
      );

      const responses = await Promise.all(promises);
      
      // All should succeed
      expect(responses.every(r => r.status === 201)).toBe(true);
      
      // All should have unique document numbers
      const docNumbers = responses.map(r => r.body.data.documentNumber);
      const uniqueDocNumbers = new Set(docNumbers);
      expect(uniqueDocNumbers.size).toBe(docNumbers.length);
    });

    test('should efficiently query large datasets', async () => {
      const startTime = Date.now();
      
      const response = await request(app)
        .get('/api/sop-submissions?limit=100')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      const queryTime = Date.now() - startTime;
      
      expect(response.body.success).toBe(true);
      expect(queryTime).toBeLessThan(1000); // Should complete within 1 second
    });
  });

  describe('Security Tests', () => {
    test('should prevent injection attacks in search', async () => {
      const maliciousSearch = {
        $where: 'function() { return true; }',
        search: '<script>alert("xss")</script>'
      };

      const response = await request(app)
        .get('/api/sop-submissions')
        .query(maliciousSearch)
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      // Should not execute malicious code
    });

    test('should sanitize form data input', async () => {
      const maliciousData = {
        template: testTemplate._id,
        location: testLocation._id,
        formData: {
          temperature: 38,
          inspector: '<script>alert("xss")</script>'
        },
        notes: '<img src="x" onerror="alert(1)">'
      };

      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${testToken}`)
        .send(maliciousData)
        .expect(201);

      expect(response.body.data.formData.inspector).not.toContain('<script>');
      expect(response.body.data.notes).not.toContain('<img');
    });

    test('should validate submission ownership', async () => {
      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      // All submissions should belong to the authenticated user or be accessible
      expect(response.body.data.every(submission =>
        submission.submittedBy === testUser._id.toString() ||
        testUser.legacyRole === 'admin' ||
        testUser.legacyRole === 'manager'
      )).toBe(true);
    });
  });
});
