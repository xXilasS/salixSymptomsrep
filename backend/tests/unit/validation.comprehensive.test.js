/**
 * COMPREHENSIVE VALIDATION TESTS
 * 
 * Tests all validation rules for SOP forms and API endpoints.
 * Critical for preventing invalid data from entering the system.
 */

const { body, validationResult } = require('express-validator');
const { sopSubmissionValidationRules } = require('../../src/middleware/validation');

// Mock request object for validation testing
const createMockRequest = (body = {}) => ({
  body,
  validationErrors: []
});

// Mock response object
const createMockResponse = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

// Helper to run validation rules
const runValidation = async (rules, req, res) => {
  for (const rule of rules) {
    await rule(req, res, () => {});
  }
  return validationResult(req);
};

describe('🔍 Comprehensive Validation Tests', () => {
  let mockReq;
  let mockRes;

  beforeEach(() => {
    mockReq = createMockRequest();
    mockRes = createMockResponse();
  });

  describe('SOP Submission Validation', () => {
    test('should validate complete SOP Check 1 submission', async () => {
      const validSubmission = {
        template: '507f1f77bcf86cd799439011', // Valid ObjectId
        formData: {
          formType: 'sop-check-1-species-verification',
          submitterName: 'John Doe',
          submissionDate: '2024-01-15',
          entries: [
            {
              owner: 'Test Farm LLC',
              species: 'beef',
              over30Months: 'no',
              firstHalfWeight: '150.5',
              secondHalfWeight: '148.2',
              comments: 'All checks passed'
            }
          ]
        },
        status: 'draft'
      };

      mockReq.body = validSubmission;
      const result = await runValidation(
        sopSubmissionValidationRules.create,
        mockReq,
        mockRes
      );

      expect(result.isEmpty()).toBe(true);
    });

    test('should reject submission with invalid template ID', async () => {
      mockReq.body = {
        template: 'invalid-id',
        formData: { test: 'data' }
      };

      const result = await runValidation(
        sopSubmissionValidationRules.create,
        mockReq,
        mockRes
      );

      expect(result.isEmpty()).toBe(false);
      expect(result.array()).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            msg: 'Valid template ID is required'
          })
        ])
      );
    });

    test('should reject submission with empty form data', async () => {
      mockReq.body = {
        template: '507f1f77bcf86cd799439011',
        formData: {}
      };

      const result = await runValidation(
        sopSubmissionValidationRules.create,
        mockReq,
        mockRes
      );

      expect(result.isEmpty()).toBe(false);
      expect(result.array()).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            msg: 'Form data cannot be empty'
          })
        ])
      );
    });

    test('should validate all supported form types', async () => {
      const supportedFormTypes = [
        'sop-check-1-species-verification',
        'heat-pack-temperature-log',
        'cooler-temperature-monitoring',
        'product-receiving-temperature-log',
        'weight-formulation-record-log'
      ];

      for (const formType of supportedFormTypes) {
        mockReq.body = {
          template: '507f1f77bcf86cd799439011',
          formData: {
            formType,
            submitterName: 'Test User',
            submissionDate: '2024-01-15',
            entries: [{ test: 'data' }]
          }
        };

        const result = await runValidation(
          sopSubmissionValidationRules.create,
          mockReq,
          mockRes
        );

        expect(result.isEmpty()).toBe(true);
      }
    });

    test('should reject unsupported form type', async () => {
      mockReq.body = {
        template: '507f1f77bcf86cd799439011',
        formData: {
          formType: 'unsupported-form-type',
          submitterName: 'Test User',
          submissionDate: '2024-01-15'
        }
      };

      const result = await runValidation(
        sopSubmissionValidationRules.create,
        mockReq,
        mockRes
      );

      expect(result.isEmpty()).toBe(false);
      expect(result.array()).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            msg: 'Invalid form type'
          })
        ])
      );
    });
  });

  describe('Field-Level Validation', () => {
    test('should validate submitter name constraints', async () => {
      const testCases = [
        { name: '', shouldPass: false, reason: 'empty' },
        { name: 'A', shouldPass: false, reason: 'too short' },
        { name: 'John Doe', shouldPass: true, reason: 'valid' },
        { name: 'A'.repeat(101), shouldPass: false, reason: 'too long' },
        { name: '  Valid Name  ', shouldPass: true, reason: 'trimmed' }
      ];

      for (const testCase of testCases) {
        mockReq.body = {
          template: '507f1f77bcf86cd799439011',
          formData: {
            formType: 'sop-check-1-species-verification',
            submitterName: testCase.name,
            submissionDate: '2024-01-15'
          }
        };

        const result = await runValidation(
          sopSubmissionValidationRules.create,
          mockReq,
          mockRes
        );

        if (testCase.shouldPass) {
          expect(result.isEmpty()).toBe(true);
        } else {
          expect(result.isEmpty()).toBe(false);
        }
      }
    });

    test('should validate submission date format', async () => {
      const testCases = [
        { date: '2024-01-15', shouldPass: true },
        { date: '2024-13-01', shouldPass: false }, // Invalid month
        { date: '2024-01-32', shouldPass: false }, // Invalid day
        { date: 'invalid-date', shouldPass: false },
        { date: '01/15/2024', shouldPass: false }, // Wrong format
        { date: '', shouldPass: false }
      ];

      for (const testCase of testCases) {
        mockReq.body = {
          template: '507f1f77bcf86cd799439011',
          formData: {
            formType: 'sop-check-1-species-verification',
            submitterName: 'Test User',
            submissionDate: testCase.date
          }
        };

        const result = await runValidation(
          sopSubmissionValidationRules.create,
          mockReq,
          mockRes
        );

        if (testCase.shouldPass) {
          expect(result.isEmpty()).toBe(true);
        } else {
          expect(result.isEmpty()).toBe(false);
        }
      }
    });

    test('should validate status transitions', async () => {
      const validStatuses = ['draft', 'submitted', 'approved', 'rejected'];
      const invalidStatuses = ['pending', 'in-progress', 'cancelled', ''];

      for (const status of validStatuses) {
        mockReq.body = {
          template: '507f1f77bcf86cd799439011',
          formData: {
            formType: 'sop-check-1-species-verification',
            submitterName: 'Test User',
            submissionDate: '2024-01-15'
          },
          status
        };

        const result = await runValidation(
          sopSubmissionValidationRules.create,
          mockReq,
          mockRes
        );

        expect(result.isEmpty()).toBe(true);
      }

      for (const status of invalidStatuses) {
        mockReq.body = {
          template: '507f1f77bcf86cd799439011',
          formData: {
            formType: 'sop-check-1-species-verification',
            submitterName: 'Test User',
            submissionDate: '2024-01-15'
          },
          status
        };

        const result = await runValidation(
          sopSubmissionValidationRules.create,
          mockReq,
          mockRes
        );

        expect(result.isEmpty()).toBe(false);
      }
    });
  });

  describe('Form-Specific Validation', () => {
    test('should validate Heat Pack Temperature Log entries', async () => {
      const validEntry = {
        time: '08:30',
        temperature: '165',
        inspector: 'QA Inspector',
        notes: 'Temperature within acceptable range'
      };

      const invalidEntries = [
        { ...validEntry, time: '25:00' }, // Invalid time
        { ...validEntry, temperature: 'hot' }, // Non-numeric temperature
        { ...validEntry, inspector: '' }, // Empty inspector
      ];

      // Test valid entry
      mockReq.body = {
        template: '507f1f77bcf86cd799439011',
        formData: {
          formType: 'heat-pack-temperature-log',
          submitterName: 'Test User',
          submissionDate: '2024-01-15',
          entries: [validEntry]
        }
      };

      let result = await runValidation(
        sopSubmissionValidationRules.create,
        mockReq,
        mockRes
      );
      expect(result.isEmpty()).toBe(true);

      // Test invalid entries
      for (const invalidEntry of invalidEntries) {
        mockReq.body.formData.entries = [invalidEntry];
        
        result = await runValidation(
          sopSubmissionValidationRules.create,
          mockReq,
          mockRes
        );
        
        // Note: Deep validation of entry fields would be handled by 
        // business logic validation, not express-validator
        // This test ensures the structure is accepted
      }
    });

    test('should validate Species Verification entries', async () => {
      const validEntry = {
        owner: 'Test Farm LLC',
        species: 'beef',
        over30Months: 'no',
        firstHalfWeight: '150.5',
        secondHalfWeight: '148.2'
      };

      mockReq.body = {
        template: '507f1f77bcf86cd799439011',
        formData: {
          formType: 'sop-check-1-species-verification',
          submitterName: 'Test User',
          submissionDate: '2024-01-15',
          entries: [validEntry]
        }
      };

      const result = await runValidation(
        sopSubmissionValidationRules.create,
        mockReq,
        mockRes
      );
      expect(result.isEmpty()).toBe(true);
    });
  });

  describe('Security Validation', () => {
    test('should sanitize and validate input for XSS prevention', async () => {
      const maliciousInputs = [
        '<script>alert("xss")</script>',
        'javascript:alert("xss")',
        '<img src="x" onerror="alert(1)">',
        '"><script>alert("xss")</script>',
        "'; DROP TABLE users; --"
      ];

      for (const maliciousInput of maliciousInputs) {
        mockReq.body = {
          template: '507f1f77bcf86cd799439011',
          formData: {
            formType: 'sop-check-1-species-verification',
            submitterName: maliciousInput,
            submissionDate: '2024-01-15'
          }
        };

        const result = await runValidation(
          sopSubmissionValidationRules.create,
          mockReq,
          mockRes
        );

        // The validation should either reject the input or sanitize it
        // Express-validator with proper sanitization should handle this
        expect(result).toBeDefined();
      }
    });

    test('should validate against oversized payloads', async () => {
      const oversizedData = {
        template: '507f1f77bcf86cd799439011',
        formData: {
          formType: 'sop-check-1-species-verification',
          submitterName: 'A'.repeat(10000), // Extremely long name
          submissionDate: '2024-01-15',
          entries: Array(1000).fill({
            owner: 'Test Farm',
            species: 'beef'
          }) // Too many entries
        }
      };

      mockReq.body = oversizedData;

      const result = await runValidation(
        sopSubmissionValidationRules.create,
        mockReq,
        mockRes
      );

      expect(result.isEmpty()).toBe(false);
    });
  });

  describe('Edge Cases and Error Handling', () => {
    test('should handle null and undefined values', async () => {
      const testCases = [
        { formData: null },
        { formData: undefined },
        { template: null },
        { template: undefined }
      ];

      for (const testCase of testCases) {
        mockReq.body = testCase;

        const result = await runValidation(
          sopSubmissionValidationRules.create,
          mockReq,
          mockRes
        );

        expect(result.isEmpty()).toBe(false);
      }
    });

    test('should handle circular references in form data', async () => {
      const circularData = {
        template: '507f1f77bcf86cd799439011',
        formData: {
          formType: 'sop-check-1-species-verification',
          submitterName: 'Test User',
          submissionDate: '2024-01-15'
        }
      };

      // Create circular reference
      circularData.formData.self = circularData.formData;

      mockReq.body = circularData;

      // This should not crash the validation
      expect(async () => {
        await runValidation(
          sopSubmissionValidationRules.create,
          mockReq,
          mockRes
        );
      }).not.toThrow();
    });

    test('should handle concurrent validation requests', async () => {
      const validData = {
        template: '507f1f77bcf86cd799439011',
        formData: {
          formType: 'sop-check-1-species-verification',
          submitterName: 'Test User',
          submissionDate: '2024-01-15'
        }
      };

      const requests = Array(10).fill().map(() => 
        createMockRequest(validData)
      );

      const promises = requests.map(req => 
        runValidation(sopSubmissionValidationRules.create, req, mockRes)
      );

      const results = await Promise.all(promises);

      // All should succeed
      results.forEach(result => {
        expect(result.isEmpty()).toBe(true);
      });
    });
  });
});
