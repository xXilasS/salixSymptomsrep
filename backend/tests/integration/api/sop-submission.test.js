/**
 * 📋 SOP SUBMISSION INTEGRATION TESTS
 * End-to-end testing of SOP submission workflows
 */

const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../../working-server');
const { 
  setupTestDB, 
  cleanupTestDB, 
  seedTestData,
  generateTestToken 
} = require('../../helpers/database');

describe('📋 SOP Submission Integration', () => {
  let mongoServer;
  let testData;
  let adminToken;
  let qaToken;
  let managerToken;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await setupTestDB(mongoServer.getUri());
    testData = await seedTestData();
    
    // Generate tokens for different user roles
    adminToken = generateTestToken(testData.users[0]._id);
    qaToken = generateTestToken(testData.users[1]._id);
    managerToken = generateTestToken(testData.users[2]._id);
  });

  afterAll(async () => {
    await cleanupTestDB();
    await mongoServer.stop();
  });

  describe('SOP Submission Lifecycle', () => {
    let submissionId;

    test('should create new SOP submission', async () => {
      const submissionData = {
        templateId: testData.templates[0]._id,
        locationId: testData.location._id,
        formData: {
          cleaning_start_time: '06:00',
          sanitizer_concentration: 150
        },
        notes: 'Daily morning sanitation completed'
      };

      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${qaToken}`)
        .send(submissionData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('submitted');
      expect(response.body.data.submittedBy).toBe(testData.users[1]._id.toString());
      expect(response.body.data.documentNumber).toMatch(/^DOC-\d{8}-\d{3}$/);

      submissionId = response.body.data._id;
    });

    test('should validate form data against template', async () => {
      const invalidSubmissionData = {
        templateId: testData.templates[0]._id,
        locationId: testData.location._id,
        formData: {
          cleaning_start_time: '06:00',
          sanitizer_concentration: 300 // Exceeds max limit of 200
        }
      };

      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${qaToken}`)
        .send(invalidSubmissionData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('validation');
    });

    test('should retrieve submission by ID', async () => {
      const response = await request(app)
        .get(`/api/sop-submissions/${submissionId}`)
        .set('Authorization', `Bearer ${qaToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data._id).toBe(submissionId);
      expect(response.body.data.template.title).toBe('Daily Sanitation Checklist');
    });

    test('should update submission status (manager approval)', async () => {
      const updateData = {
        status: 'approved',
        reviewNotes: 'All requirements met, approved for implementation'
      };

      const response = await request(app)
        .put(`/api/sop-submissions/${submissionId}/status`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('approved');
      expect(response.body.data.reviewedBy).toBe(testData.users[2]._id.toString());
      expect(response.body.data.reviewDate).toBeDefined();
    });

    test('should create audit log for status change', async () => {
      const response = await request(app)
        .get(`/api/audit-logs?resourceId=${submissionId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
      
      const statusChangeLog = response.body.data.find(
        log => log.action === 'status_change'
      );
      expect(statusChangeLog).toBeDefined();
      expect(statusChangeLog.changes.from).toBe('submitted');
      expect(statusChangeLog.changes.to).toBe('approved');
    });
  });

  describe('SOP Search and Filtering', () => {
    beforeEach(async () => {
      // Create multiple submissions for testing
      const submissions = [
        {
          templateId: testData.templates[0]._id,
          locationId: testData.location._id,
          formData: { cleaning_start_time: '06:00', sanitizer_concentration: 150 },
          status: 'submitted'
        },
        {
          templateId: testData.templates[1]._id,
          locationId: testData.location._id,
          formData: { equipment_id: 'EQ-001', temperature: 38 },
          status: 'approved'
        }
      ];

      for (const submission of submissions) {
        await request(app)
          .post('/api/sop-submissions')
          .set('Authorization', `Bearer ${qaToken}`)
          .send(submission);
      }
    });

    test('should search submissions by status', async () => {
      const response = await request(app)
        .get('/api/sop-submissions?status=approved')
        .set('Authorization', `Bearer ${qaToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
      expect(response.body.data.every(sub => sub.status === 'approved')).toBe(true);
    });

    test('should search submissions by date range', async () => {
      const today = new Date().toISOString().split('T')[0];
      
      const response = await request(app)
        .get(`/api/sop-submissions?dateFrom=${today}&dateTo=${today}`)
        .set('Authorization', `Bearer ${qaToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
    });

    test('should search submissions by template', async () => {
      const response = await request(app)
        .get(`/api/sop-submissions?template=${testData.templates[0]._id}`)
        .set('Authorization', `Bearer ${qaToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.every(
        sub => sub.template._id === testData.templates[0]._id.toString()
      )).toBe(true);
    });

    test('should paginate search results', async () => {
      const response = await request(app)
        .get('/api/sop-submissions?page=1&limit=1')
        .set('Authorization', `Bearer ${qaToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBe(1);
      expect(response.body.pagination.page).toBe(1);
      expect(response.body.pagination.total).toBeGreaterThan(1);
    });
  });

  describe('Authorization and Security', () => {
    let submissionId;

    beforeEach(async () => {
      // Create a submission for testing
      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${qaToken}`)
        .send({
          templateId: testData.templates[0]._id,
          locationId: testData.location._id,
          formData: { cleaning_start_time: '06:00', sanitizer_concentration: 150 }
        });
      
      submissionId = response.body.data._id;
    });

    test('should require authentication for all endpoints', async () => {
      await request(app)
        .get('/api/sop-submissions')
        .expect(401);

      await request(app)
        .post('/api/sop-submissions')
        .send({})
        .expect(401);

      await request(app)
        .get(`/api/sop-submissions/${submissionId}`)
        .expect(401);
    });

    test('should enforce role-based access for status updates', async () => {
      // QA user should not be able to approve submissions
      const response = await request(app)
        .put(`/api/sop-submissions/${submissionId}/status`)
        .set('Authorization', `Bearer ${qaToken}`)
        .send({ status: 'approved' })
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('authorized');
    });

    test('should validate submission ownership for updates', async () => {
      // Create another QA user
      const User = require('../../../src/models/User');
      const bcrypt = require('bcryptjs');
      
      const otherUser = await User.create({
        name: 'Other QA',
        email: 'other-qa@test.com',
        password: await bcrypt.hash('TestPass123!', 12),
        legacyRole: 'qa',
        emailVerified: true
      });

      const otherToken = generateTestToken(otherUser._id);

      // Other user should not be able to update submission they didn't create
      const response = await request(app)
        .put(`/api/sop-submissions/${submissionId}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({ notes: 'Updated notes' })
        .expect(403);

      expect(response.body.success).toBe(false);
    });

    test('should sanitize input data', async () => {
      const maliciousData = {
        templateId: testData.templates[0]._id,
        locationId: testData.location._id,
        formData: {
          cleaning_start_time: '<script>alert("xss")</script>',
          sanitizer_concentration: 150
        },
        notes: '<img src="x" onerror="alert(1)">'
      };

      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${qaToken}`)
        .send(maliciousData)
        .expect(201);

      expect(response.body.data.formData.cleaning_start_time).not.toContain('<script>');
      expect(response.body.data.notes).not.toContain('<img');
    });
  });

  describe('Performance and Scalability', () => {
    test('should handle concurrent submissions', async () => {
      const submissionData = {
        templateId: testData.templates[0]._id,
        locationId: testData.location._id,
        formData: { cleaning_start_time: '06:00', sanitizer_concentration: 150 }
      };

      // Create 10 concurrent submissions
      const promises = Array(10).fill().map((_, index) =>
        request(app)
          .post('/api/sop-submissions')
          .set('Authorization', `Bearer ${qaToken}`)
          .send({
            ...submissionData,
            notes: `Concurrent submission ${index + 1}`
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
        .set('Authorization', `Bearer ${qaToken}`)
        .expect(200);

      const queryTime = Date.now() - startTime;
      
      expect(response.body.success).toBe(true);
      expect(queryTime).toBeLessThan(1000); // Should complete within 1 second
    });
  });
});
