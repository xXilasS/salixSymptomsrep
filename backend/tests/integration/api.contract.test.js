/**
 * CRITICAL: API Contract Integration Tests
 * 
 * Tests the complete API contract between frontend and backend.
 * Ensures all endpoints work as expected and maintain backward compatibility.
 */

const request = require('supertest');
const express = require('express');
const mongoose = require('mongoose');

// Import the actual server setup
const createApp = () => {
  const app = express();
  app.use(express.json());
  
  // Import all routes
  const authRoutes = require('../../src/routes/auth.routes');
  const sopTemplateRoutes = require('../../src/routes/sopTemplate.routes');
  const sopSubmissionRoutes = require('../../src/routes/sopSubmission.routes');
  const dashboardRoutes = require('../../src/routes/dashboard.routes');
  const userRoutes = require('../../src/routes/user.routes');
  
  // Setup routes
  app.use('/api/auth', authRoutes);
  app.use('/api/sop-templates', sopTemplateRoutes);
  app.use('/api/sop-submissions', sopSubmissionRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/users', userRoutes);
  
  return app;
};

describe('🔗 API Contract Tests - Frontend-Backend Integration', () => {
  let app;
  let testUser;
  let adminUser;
  let authToken;
  let adminToken;
  let testTenant;

  beforeAll(async () => {
    app = createApp();
    
    // Create test tenant
    testTenant = await global.testUtils.createTestTenant();
    
    // Create test users
    testUser = await global.testUtils.createTestUser({
      role: 'qa',
      tenant: testTenant._id
    });
    
    adminUser = await global.testUtils.createTestUser({
      role: 'admin',
      email: 'admin@test.com',
      tenant: testTenant._id
    });
    
    authToken = global.testUtils.generateJWT(testUser._id, testUser.role);
    adminToken = global.testUtils.generateJWT(adminUser._id, adminUser.role);
  });

  describe('🔐 Authentication Endpoints', () => {
    test('POST /api/auth/login - should authenticate valid user', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: 'password123'
        });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        token: expect.any(String),
        user: expect.objectContaining({
          _id: testUser._id.toString(),
          email: testUser.email,
          role: testUser.role
        })
      });
    });

    test('POST /api/auth/login - should reject invalid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: 'wrongpassword'
        });

      expect(response.status).toBe(401);
      expect(response.body).toMatchObject({
        success: false,
        message: expect.stringContaining('Invalid credentials')
      });
    });

    test('GET /api/auth/me - should return current user', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        data: expect.objectContaining({
          _id: testUser._id.toString(),
          email: testUser.email
        })
      });
    });

    test('POST /api/auth/logout - should logout user', async () => {
      const response = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        message: expect.stringContaining('Logged out')
      });
    });
  });

  describe('📋 SOP Template Endpoints', () => {
    let testTemplate;

    beforeEach(async () => {
      testTemplate = await global.testUtils.createTestSOPTemplate({
        formType: 'sop-check-1-species-verification',
        createdBy: adminUser._id,
        tenant: testTenant._id
      });
    });

    test('GET /api/sop-templates - should return templates list', async () => {
      const response = await request(app)
        .get('/api/sop-templates')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        data: expect.arrayContaining([
          expect.objectContaining({
            _id: testTemplate._id.toString(),
            title: testTemplate.title,
            formType: testTemplate.formType
          })
        ])
      });
    });

    test('GET /api/sop-templates/:id - should return specific template', async () => {
      const response = await request(app)
        .get(`/api/sop-templates/${testTemplate._id}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        data: expect.objectContaining({
          _id: testTemplate._id.toString(),
          title: testTemplate.title,
          formType: testTemplate.formType,
          fields: expect.any(Array)
        })
      });
    });

    test('POST /api/sop-templates - should create new template (admin only)', async () => {
      const newTemplate = {
        title: 'New Test Template',
        description: 'Test template description',
        formType: 'test-new-form',
        category: 'testing',
        documentNumber: 'SOP-TEST-NEW-001',
        fields: [
          {
            name: 'testField',
            type: 'text',
            label: 'Test Field',
            required: true
          }
        ]
      };

      const response = await request(app)
        .post('/api/sop-templates')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newTemplate);

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        success: true,
        data: expect.objectContaining({
          title: newTemplate.title,
          formType: newTemplate.formType,
          createdBy: adminUser._id.toString()
        })
      });
    });

    test('POST /api/sop-templates - should reject non-admin users', async () => {
      const newTemplate = {
        title: 'Unauthorized Template',
        formType: 'unauthorized-form'
      };

      const response = await request(app)
        .post('/api/sop-templates')
        .set('Authorization', `Bearer ${authToken}`) // Non-admin token
        .send(newTemplate);

      expect(response.status).toBe(403);
      expect(response.body).toMatchObject({
        success: false,
        message: expect.stringContaining('Not authorized')
      });
    });
  });

  describe('📝 SOP Submission Endpoints', () => {
    let testTemplate;
    let testSubmission;

    beforeEach(async () => {
      testTemplate = await global.testUtils.createTestSOPTemplate({
        formType: 'sop-check-1-species-verification',
        createdBy: adminUser._id,
        tenant: testTenant._id
      });

      testSubmission = await global.testUtils.createTestSOPSubmission({
        template: testTemplate._id,
        submittedBy: testUser._id,
        tenant: testTenant._id,
        formData: {
          formType: 'sop-check-1-species-verification',
          submitterName: 'Test User',
          submissionDate: '2024-01-15',
          entries: [{ species: 'beef', over30Months: 'no' }]
        }
      });
    });

    test('GET /api/sop-submissions - should return user submissions', async () => {
      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        data: expect.arrayContaining([
          expect.objectContaining({
            _id: testSubmission._id.toString(),
            template: testTemplate._id.toString(),
            submittedBy: testUser._id.toString()
          })
        ])
      });
    });

    test('POST /api/sop-submissions - should create new submission', async () => {
      const newSubmission = {
        template: testTemplate._id,
        formData: {
          formType: 'sop-check-1-species-verification',
          submitterName: 'John Doe',
          submissionDate: '2024-01-16',
          entries: [
            {
              species: 'swine',
              over30Months: 'no',
              firstHalfWeight: '120'
            }
          ]
        },
        status: 'draft'
      };

      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${authToken}`)
        .send(newSubmission);

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        success: true,
        data: expect.objectContaining({
          template: testTemplate._id.toString(),
          submittedBy: testUser._id.toString(),
          status: 'draft',
          formData: expect.objectContaining({
            formType: 'sop-check-1-species-verification',
            submitterName: 'John Doe'
          })
        })
      });
    });

    test('PUT /api/sop-submissions/:id - should update submission', async () => {
      const updateData = {
        formData: {
          ...testSubmission.formData,
          submitterName: 'Updated Name'
        }
      };

      const response = await request(app)
        .put(`/api/sop-submissions/${testSubmission._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        data: expect.objectContaining({
          formData: expect.objectContaining({
            submitterName: 'Updated Name'
          })
        })
      });
    });

    test('POST /api/sop-submissions/:id/submit - should submit draft', async () => {
      const response = await request(app)
        .post(`/api/sop-submissions/${testSubmission._id}/submit`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        data: expect.objectContaining({
          status: 'submitted'
        })
      });
    });

    test('POST /api/sop-submissions/:id/approve - should approve submission (admin only)', async () => {
      // First submit the submission
      await request(app)
        .post(`/api/sop-submissions/${testSubmission._id}/submit`)
        .set('Authorization', `Bearer ${authToken}`);

      const response = await request(app)
        .post(`/api/sop-submissions/${testSubmission._id}/approve`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          comments: 'Approved - meets all requirements'
        });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        data: expect.objectContaining({
          status: 'approved',
          reviewComments: 'Approved - meets all requirements',
          reviewedBy: adminUser._id.toString()
        })
      });
    });
  });

  describe('📊 Dashboard Endpoints', () => {
    beforeEach(async () => {
      // Create test data for dashboard
      const template = await global.testUtils.createTestSOPTemplate({
        createdBy: adminUser._id,
        tenant: testTenant._id
      });

      // Create submissions with different statuses
      await global.testUtils.createTestSOPSubmission({
        template: template._id,
        submittedBy: testUser._id,
        tenant: testTenant._id,
        status: 'draft'
      });

      await global.testUtils.createTestSOPSubmission({
        template: template._id,
        submittedBy: testUser._id,
        tenant: testTenant._id,
        status: 'submitted'
      });

      await global.testUtils.createTestSOPSubmission({
        template: template._id,
        submittedBy: testUser._id,
        tenant: testTenant._id,
        status: 'approved'
      });
    });

    test('GET /api/dashboard/stats - should return dashboard statistics', async () => {
      const response = await request(app)
        .get('/api/dashboard/stats')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        data: expect.objectContaining({
          totalSubmissions: expect.any(Number),
          pendingSubmissions: expect.any(Number),
          approvedSubmissions: expect.any(Number),
          draftSubmissions: expect.any(Number)
        })
      });
    });

    test('GET /api/dashboard/recent-submissions - should return recent submissions', async () => {
      const response = await request(app)
        .get('/api/dashboard/recent-submissions?limit=5')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        data: expect.arrayContaining([
          expect.objectContaining({
            _id: expect.any(String),
            template: expect.any(Object),
            status: expect.any(String),
            createdAt: expect.any(String)
          })
        ])
      });
    });
  });

  describe('👥 User Management Endpoints', () => {
    test('GET /api/users - should return users list (admin only)', async () => {
      const response = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        data: expect.arrayContaining([
          expect.objectContaining({
            _id: expect.any(String),
            email: expect.any(String),
            role: expect.any(String)
          })
        ])
      });
    });

    test('GET /api/users - should reject non-admin users', async () => {
      const response = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${authToken}`); // Non-admin token

      expect(response.status).toBe(403);
      expect(response.body).toMatchObject({
        success: false,
        message: expect.stringContaining('Not authorized')
      });
    });

    test('GET /api/users/profile - should return current user profile', async () => {
      const response = await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        data: expect.objectContaining({
          _id: testUser._id.toString(),
          email: testUser.email,
          role: testUser.role
        })
      });
    });
  });

  describe('🚨 Error Handling and Edge Cases', () => {
    test('should handle invalid ObjectId format', async () => {
      const response = await request(app)
        .get('/api/sop-templates/invalid-id')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({
        success: false,
        message: expect.stringContaining('Invalid')
      });
    });

    test('should handle non-existent resources', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();
      
      const response = await request(app)
        .get(`/api/sop-templates/${nonExistentId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({
        success: false,
        message: expect.stringContaining('not found')
      });
    });

    test('should handle malformed JSON requests', async () => {
      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${authToken}`)
        .set('Content-Type', 'application/json')
        .send('{ invalid json }');

      expect(response.status).toBe(400);
    });

    test('should handle missing authorization header', async () => {
      const response = await request(app)
        .get('/api/sop-templates');

      expect(response.status).toBe(401);
      expect(response.body).toMatchObject({
        success: false,
        message: expect.stringContaining('Not authorized')
      });
    });

    test('should handle rate limiting (if implemented)', async () => {
      // Make multiple rapid requests
      const promises = Array(100).fill().map(() =>
        request(app)
          .get('/api/sop-templates')
          .set('Authorization', `Bearer ${authToken}`)
      );

      const responses = await Promise.all(promises);
      
      // Should not crash the server
      responses.forEach(response => {
        expect([200, 429]).toContain(response.status); // 429 = Too Many Requests
      });
    });
  });
});
