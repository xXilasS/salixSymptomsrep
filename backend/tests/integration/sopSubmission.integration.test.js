/**
 * CRITICAL PATH INTEGRATION TESTS - SOP Submission Flow
 * 
 * Tests the complete SOP submission workflow including:
 * - Template resolution and mapping
 * - Form validation for all SOP types
 * - Submission lifecycle (draft → submitted → approved/rejected)
 * - Error handling and edge cases
 * 
 * This is the most critical test suite for USDA compliance
 */

const request = require('supertest');
const express = require('express');
const mongoose = require('mongoose');
const SOPSubmission = require('../../src/models/SOPSubmission');
const SOPTemplate = require('../../src/models/SOPTemplate');
const User = require('../../src/models/User');
const Tenant = require('../../src/models/Tenant');
const sopSubmissionController = require('../../src/controllers/sopSubmission.controller');
const { protect } = require('../../src/middleware/auth');

describe('🔥 CRITICAL: SOP Submission Integration Tests', () => {
  let app;
  let testUser;
  let testTenant;
  let authToken;
  let sopTemplates = {};

  beforeAll(async () => {
    // Create test app with full middleware stack
    app = express();
    app.use(express.json());
    
    // Create test tenant
    testTenant = await global.testUtils.createTestTenant({
      name: 'Test Facility',
      subdomain: 'test-facility'
    });

    // Create test user with proper tenant association
    testUser = await global.testUtils.createTestUser({
      name: 'Test QA User',
      email: 'qa@testfacility.com',
      role: 'qa',
      tenant: testTenant._id
    });

    authToken = global.testUtils.generateJWT(testUser._id, testUser.role);

    // Create SOP templates for all form types
    await createAllSOPTemplates();

    // Setup routes with authentication
    setupTestRoutes();
  });

  /**
   * Create templates for all SOP form types
   * This ensures template resolution works for every form
   */
  async function createAllSOPTemplates() {
    const formTypes = [
      'sop-check-1-species-verification',
      'heat-pack-temperature-log', 
      'cooler-temperature-monitoring',
      'product-receiving-temperature-log',
      'weight-formulation-record-log'
    ];

    for (const formType of formTypes) {
      sopTemplates[formType] = await SOPTemplate.create({
        title: `${formType.replace(/-/g, ' ').toUpperCase()} Template`,
        description: `Template for ${formType}`,
        formType: formType,
        category: 'processing',
        documentNumber: `SOP-${formType.toUpperCase()}-001`,
        version: '1.0',
        isActive: true,
        createdBy: testUser._id,
        tenant: testTenant._id,
        fields: [
          {
            name: 'submitterName',
            type: 'text',
            label: 'Submitter Name',
            required: true
          },
          {
            name: 'submissionDate', 
            type: 'date',
            label: 'Submission Date',
            required: true
          }
        ]
      });
    }
  }

  function setupTestRoutes() {
    // Mock auth middleware for testing
    app.use('/api/sop-submissions', (req, res, next) => {
      req.user = testUser;
      next();
    });

    // SOP submission routes
    app.get('/api/sop-submissions', sopSubmissionController.getSubmissions);
    app.post('/api/sop-submissions', sopSubmissionController.createSubmission);
    app.get('/api/sop-submissions/:id', sopSubmissionController.getSubmission);
    app.put('/api/sop-submissions/:id', sopSubmissionController.updateSubmission);
    app.post('/api/sop-submissions/:id/submit', sopSubmissionController.submitSubmission);
    app.post('/api/sop-submissions/:id/approve', sopSubmissionController.approveSubmission);
    app.post('/api/sop-submissions/:id/reject', sopSubmissionController.rejectSubmission);
  }

  describe('🎯 Template Resolution - Critical Path', () => {
    test('should resolve template for each SOP form type', async () => {
      const formTypes = Object.keys(sopTemplates);
      
      for (const formType of formTypes) {
        const template = sopTemplates[formType];
        
        const response = await request(app)
          .post('/api/sop-submissions')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            template: template._id,
            formData: {
              formType: formType,
              submitterName: 'Test User',
              submissionDate: new Date().toISOString().split('T')[0],
              entries: [{ test: 'data' }]
            },
            status: 'draft'
          });

        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.data.template).toBe(template._id.toString());
        
        // Verify template metadata is preserved
        expect(response.body.data.documentNumber).toBe(template.documentNumber);
        expect(response.body.data.version).toBe(template.version);
      }
    });

    test('should fail with clear error for invalid template ID', async () => {
      const invalidTemplateId = new mongoose.Types.ObjectId();
      
      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          template: invalidTemplateId,
          formData: {
            formType: 'sop-check-1-species-verification',
            submitterName: 'Test User',
            submissionDate: new Date().toISOString().split('T')[0]
          }
        });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Template not found');
    });

    test('should fail for inactive template', async () => {
      // Create inactive template
      const inactiveTemplate = await SOPTemplate.create({
        title: 'Inactive Template',
        formType: 'test-inactive',
        isActive: false,
        createdBy: testUser._id,
        tenant: testTenant._id
      });

      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          template: inactiveTemplate._id,
          formData: { test: 'data' }
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('inactive');
    });
  });

  describe('🔍 Form Validation - All SOP Types', () => {
    test('SOP Check 1 - Species Verification validation', async () => {
      const template = sopTemplates['sop-check-1-species-verification'];
      
      // Valid submission
      const validData = {
        formType: 'sop-check-1-species-verification',
        submitterName: 'John Doe',
        submissionDate: '2024-01-15',
        entries: [
          {
            owner: 'Test Farm',
            species: 'beef',
            over30Months: 'no',
            firstHalfWeight: '150',
            secondHalfWeight: '148'
          }
        ]
      };

      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          template: template._id,
          formData: validData,
          status: 'draft'
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
    });

    test('Heat Pack Temperature Log validation', async () => {
      const template = sopTemplates['heat-pack-temperature-log'];
      
      const validData = {
        formType: 'heat-pack-temperature-log',
        submitterName: 'Jane Smith',
        submissionDate: '2024-01-15',
        entries: [
          {
            time: '08:00',
            temperature: '165',
            inspector: 'QA Inspector',
            notes: 'Temperature within range'
          }
        ]
      };

      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          template: template._id,
          formData: validData
        });

      expect(response.status).toBe(201);
      expect(response.body.data.formData.formType).toBe('heat-pack-temperature-log');
    });
  });

  describe('📋 Submission Lifecycle', () => {
    let draftSubmission;

    beforeEach(async () => {
      const template = sopTemplates['sop-check-1-species-verification'];
      
      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          template: template._id,
          formData: {
            formType: 'sop-check-1-species-verification',
            submitterName: 'Test User',
            submissionDate: '2024-01-15',
            entries: [{ species: 'beef', over30Months: 'no' }]
          },
          status: 'draft'
        });

      draftSubmission = response.body.data;
    });

    test('should transition from draft to submitted', async () => {
      const response = await request(app)
        .post(`/api/sop-submissions/${draftSubmission._id}/submit`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('submitted');
    });

    test('should approve submitted submission', async () => {
      // First submit
      await request(app)
        .post(`/api/sop-submissions/${draftSubmission._id}/submit`)
        .set('Authorization', `Bearer ${authToken}`);

      // Then approve
      const response = await request(app)
        .post(`/api/sop-submissions/${draftSubmission._id}/approve`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          comments: 'Approved - meets all requirements'
        });

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('approved');
      expect(response.body.data.reviewComments).toBe('Approved - meets all requirements');
    });

    test('should reject submitted submission with reason', async () => {
      // First submit
      await request(app)
        .post(`/api/sop-submissions/${draftSubmission._id}/submit`)
        .set('Authorization', `Bearer ${authToken}`);

      // Then reject
      const response = await request(app)
        .post(`/api/sop-submissions/${draftSubmission._id}/reject`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          rejectionReason: 'Temperature readings are outside acceptable range',
          correctionDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
        });

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('requires-correction');
      expect(response.body.data.reviewComments).toContain('Temperature readings');
    });
  });

  describe('🚨 Error Handling & Edge Cases', () => {
    test('should handle malformed form data gracefully', async () => {
      const template = sopTemplates['sop-check-1-species-verification'];
      
      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          template: template._id,
          formData: null // Invalid data
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should prevent submission without required fields', async () => {
      const template = sopTemplates['sop-check-1-species-verification'];
      
      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          template: template._id,
          formData: {
            formType: 'sop-check-1-species-verification'
            // Missing required submitterName and submissionDate
          }
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('required');
    });

    test('should handle concurrent submission attempts', async () => {
      const template = sopTemplates['sop-check-1-species-verification'];
      
      const submissionData = {
        template: template._id,
        formData: {
          formType: 'sop-check-1-species-verification',
          submitterName: 'Concurrent User',
          submissionDate: '2024-01-15',
          entries: [{ species: 'beef' }]
        }
      };

      // Create multiple concurrent requests
      const promises = Array(5).fill().map(() => 
        request(app)
          .post('/api/sop-submissions')
          .set('Authorization', `Bearer ${authToken}`)
          .send(submissionData)
      );

      const responses = await Promise.all(promises);
      
      // All should succeed (no race conditions)
      responses.forEach(response => {
        expect(response.status).toBe(201);
      });
    });
  });
});
