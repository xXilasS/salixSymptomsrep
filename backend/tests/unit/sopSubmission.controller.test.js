/**
 * CRITICAL: SOP Submission Controller Unit Tests
 * 
 * Tests all controller methods with comprehensive edge case coverage.
 * This controller handles the core business logic for SOP submissions.
 */

const sopSubmissionController = require('../../src/controllers/sopSubmission.controller');
const SOPSubmission = require('../../src/models/SOPSubmission');
const SOPTemplate = require('../../src/models/SOPTemplate');
const User = require('../../src/models/User');
const mongoose = require('mongoose');

// Mock response object
const createMockResponse = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

// Mock request object
const createMockRequest = (overrides = {}) => ({
  user: {
    _id: new mongoose.Types.ObjectId(),
    role: 'qa',
    tenant: new mongoose.Types.ObjectId()
  },
  body: {},
  params: {},
  query: {},
  ...overrides
});

describe('🎯 SOP Submission Controller - Critical Business Logic', () => {
  let mockReq;
  let mockRes;
  let testUser;
  let testTemplate;

  beforeEach(async () => {
    mockReq = createMockRequest();
    mockRes = createMockResponse();
    
    // Create test user and template
    testUser = await global.testUtils.createTestUser();
    testTemplate = await global.testUtils.createTestSOPTemplate({
      formType: 'standard'
    });
    
    mockReq.user = testUser;
  });

  describe('createSubmission - Core Functionality', () => {
    test('should create submission with valid data', async () => {
      const validSubmissionData = {
        template: testTemplate._id,
        location: testUser.tenant, // Use tenant as location for simplicity
        formData: {
          formType: 'standard',
          submitterName: 'John Doe',
          submissionDate: '2024-01-15',
          entries: [
            {
              species: 'beef',
              over30Months: 'no',
              firstHalfWeight: '150'
            }
          ]
        },
        status: 'draft'
      };

      mockReq.body = validSubmissionData;

      await sopSubmissionController.createSubmission(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(201);
      // Extract and validate response using enterprise matchers
      const responseCall = mockRes.json.mock.calls[0][0];

      // Validate API response structure
      expect(responseCall).toMatchAPIResponse();
      expect(responseCall.success).toBe(true);
      expect(responseCall.message).toBe('SOP submission created successfully');

      // Validate enterprise SOPSubmission schema
      expect(responseCall.data).toMatchSOPSubmissionSchema();

      // Validate specific business logic
      expect(responseCall.data).toMatchObject({
        status: 'draft',
        version: 1,
        documentNumber: expect.stringMatching(/^SOP-TEST-/),
        formData: expect.objectContaining({
          formType: 'standard',
          submitterName: 'John Doe',
          submissionDate: '2024-01-15'
        })
      });

      // Validate form data structure
      expect(responseCall.data.formData).toMatchFormDataSchema('standard');

      // Validate enterprise arrays are properly initialized
      const enterpriseArrays = [
        'attachments', 'ccpValidations', 'changeLog',
        'correctiveActions', 'signatures', 'previousVersions'
      ];

      enterpriseArrays.forEach(field => {
        expect(responseCall.data[field]).toBeArrayOfObjects();
        expect(responseCall.data[field]).toHaveLength(0);
      });

      // Validate nested AI analysis structure without strict mode issues
      expect(responseCall.data).toHaveNestedProperty('aiAnalysis._analyzed');
      expect(responseCall.data).toHaveNestedProperty('aiAnalysis.anomalyDetection.factors');
      expect(responseCall.data.aiAnalysis._analyzed).toBe(false);
    });

    test('should fail with invalid template ID', async () => {
      const invalidTemplateId = new mongoose.Types.ObjectId();
      
      mockReq.body = {
        template: invalidTemplateId,
        location: testUser.tenant,
        formData: { test: 'data' }
      };

      await sopSubmissionController.createSubmission(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(404);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringContaining('Template not found')
        })
      );
    });

    test('should validate required form data fields', async () => {
      mockReq.body = {
        template: testTemplate._id,
        location: testUser.tenant,
        formData: {} // Missing required fields
      };

      await sopSubmissionController.createSubmission(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringContaining('required')
        })
      );
    });

    test('should handle inactive template', async () => {
      // Create inactive template
      const inactiveTemplate = await global.testUtils.createTestSOPTemplate({
        isActive: false
      });

      mockReq.body = {
        template: inactiveTemplate._id,
        location: testUser.tenant,
        formData: { test: 'data' }
      };

      await sopSubmissionController.createSubmission(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringContaining('not active')
        })
      );
    });
  });

  describe('getSubmissions - Query and Filtering', () => {
    beforeEach(async () => {
      // Create test submissions with different statuses
      await SOPSubmission.create({
        template: testTemplate._id,
        submittedBy: testUser._id,
        tenant: testUser.tenant,
        location: testUser.tenant,
        documentNumber: 'SOP-TEST-001',
        version: 1,
        formData: { test: 'data1' },
        status: 'draft'
      });

      await SOPSubmission.create({
        template: testTemplate._id,
        submittedBy: testUser._id,
        tenant: testUser.tenant,
        location: testUser.tenant,
        documentNumber: 'SOP-TEST-002',
        version: 1,
        formData: { test: 'data2' },
        status: 'submitted'
      });

      await SOPSubmission.create({
        template: testTemplate._id,
        submittedBy: testUser._id,
        tenant: testUser.tenant,
        location: testUser.tenant,
        documentNumber: 'SOP-TEST-003',
        version: 1,
        formData: { test: 'data3' },
        status: 'approved'
      });
    });

    test('should return all submissions for user', async () => {
      await sopSubmissionController.getSubmissions(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.arrayContaining([
            expect.objectContaining({ status: 'draft' }),
            expect.objectContaining({ status: 'submitted' }),
            expect.objectContaining({ status: 'approved' })
          ])
        })
      );
    });

    test('should filter by status', async () => {
      mockReq.query = { status: 'submitted' };

      await sopSubmissionController.getSubmissions(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      const responseData = mockRes.json.mock.calls[0][0].data;
      expect(responseData).toHaveLength(1);
      expect(responseData[0].status).toBe('submitted');
    });

    test('should handle pagination', async () => {
      mockReq.query = { page: '1', limit: '2' };

      await sopSubmissionController.getSubmissions(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      const response = mockRes.json.mock.calls[0][0];
      expect(response.data.length).toBeLessThanOrEqual(2);
      expect(response.meta.pagination).toBeDefined();
    });
  });

  describe('submitSubmission - Status Transitions', () => {
    let draftSubmission;

    beforeEach(async () => {
      draftSubmission = await SOPSubmission.create({
        template: testTemplate._id,
        submittedBy: testUser._id,
        tenant: testUser.tenant,
        location: testUser.tenant,
        documentNumber: 'SOP-DRAFT-001',
        version: 1,
        formData: {
          formType: 'standard',
          submitterName: 'Test User',
          submissionDate: '2024-01-15'
        },
        status: 'draft'
      });
    });

    test('should transition draft to submitted', async () => {
      mockReq.params = { id: draftSubmission._id.toString() };

      await sopSubmissionController.submitSubmission(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            status: 'submitted'
          })
        })
      );
    });

    test('should prevent submitting non-draft submission', async () => {
      // Update to submitted status
      await SOPSubmission.findByIdAndUpdate(draftSubmission._id, { 
        status: 'submitted' 
      });

      mockReq.params = { id: draftSubmission._id.toString() };

      await sopSubmissionController.submitSubmission(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringContaining('Only draft submissions')
        })
      );
    });
  });

  describe('approveSubmission - Approval Workflow', () => {
    let submittedSubmission;

    beforeEach(async () => {
      submittedSubmission = await SOPSubmission.create({
        template: testTemplate._id,
        submittedBy: testUser._id,
        tenant: testUser.tenant,
        location: testUser.tenant,
        documentNumber: 'SOP-SUBMIT-001',
        version: 1,
        formData: { test: 'data' },
        status: 'submitted'
      });

      // Mock admin user
      mockReq.user.legacyRole = 'admin';
    });

    test('should approve submitted submission', async () => {
      // Ensure admin role is set for this test (use legacyRole for string-based auth)
      mockReq.user.legacyRole = 'admin';
      mockReq.params = { id: submittedSubmission._id.toString() };
      mockReq.body = { comments: 'Approved - meets requirements' };

      await sopSubmissionController.approveSubmission(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            status: 'approved',
            reviewComments: 'Approved - meets requirements'
          })
        })
      );
    });

    test('should prevent non-admin from approving', async () => {
      mockReq.user.legacyRole = 'qa'; // Non-admin role
      mockReq.params = { id: submittedSubmission._id.toString() };

      await sopSubmissionController.approveSubmission(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringContaining('authorized')
        })
      );
    });
  });

  describe('rejectSubmission - Rejection Workflow', () => {
    let submittedSubmission;

    beforeEach(async () => {
      submittedSubmission = await SOPSubmission.create({
        template: testTemplate._id,
        submittedBy: testUser._id,
        tenant: testUser.tenant,
        location: testUser.tenant,
        documentNumber: 'SOP-REJECT-001',
        version: 1,
        formData: { test: 'data' },
        status: 'submitted'
      });

      mockReq.user.role = 'admin';
    });

    test('should reject submission with reason', async () => {
      mockReq.params = { id: submittedSubmission._id.toString() };
      mockReq.body = {
        comments: 'Temperature readings outside acceptable range',
        correctionDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
      };

      await sopSubmissionController.rejectSubmission(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            status: 'requires-correction',
            reviewComments: expect.stringContaining('Temperature readings')
          })
        })
      );
    });

    test('should require rejection reason', async () => {
      mockReq.params = { id: submittedSubmission._id.toString() };
      mockReq.body = {}; // Missing rejection reason

      await sopSubmissionController.rejectSubmission(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringContaining('comments')
        })
      );
    });
  });

  describe('Error Handling', () => {
    test('should handle database errors gracefully', async () => {
      // Mock database error
      jest.spyOn(SOPSubmission, 'create').mockRejectedValueOnce(
        new Error('Database connection failed')
      );

      mockReq.body = {
        template: testTemplate._id,
        formData: { test: 'data' }
      };

      await sopSubmissionController.createSubmission(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringContaining('Server error')
        })
      );
    });

    test('should handle invalid ObjectId format', async () => {
      mockReq.params = { id: 'invalid-id-format' };

      await sopSubmissionController.getSubmission(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringContaining('Invalid')
        })
      );
    });

    test('should handle missing submission', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();
      mockReq.params = { id: nonExistentId.toString() };

      await sopSubmissionController.getSubmission(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(404);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringContaining('not found')
        })
      );
    });
  });
});
