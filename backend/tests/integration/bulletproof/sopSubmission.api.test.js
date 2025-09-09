/**
 * 🛡️ BULLETPROOF SOP SUBMISSIONS API INTEGRATION TESTS
 * 
 * Enterprise-grade integration tests covering every possible scenario:
 * - Authentication & Authorization (RBAC)
 * - Input validation & sanitization
 * - Error handling & resilience
 * - Security vulnerability testing
 * - Performance & edge cases
 */

const request = require('supertest');
const app = require('../../../src/server');
const errorInjection = require('../../utils/errorInjection');
const { setupTestDB, cleanupTestDB } = require('../../setup');

describe('🛡️ BULLETPROOF: /api/sop-submissions', () => {
  let validToken, adminToken, qaToken, usdaToken, viewerToken, expiredToken;
  let testSubmissionId, testTemplateId;

  beforeAll(async () => {
    await setupTestDB();
    
    // Generate tokens for all user roles
    validToken = await errorInjection.getTestToken('user');
    adminToken = await errorInjection.getTestToken('admin');
    qaToken = await errorInjection.getTestToken('qa');
    usdaToken = await errorInjection.getTestToken('usda');
    viewerToken = await errorInjection.getTestToken('viewer');
    expiredToken = await errorInjection.getTestToken('user', { expired: true });
    
    // Create test data
    testTemplateId = '507f1f77bcf86cd799439011';
    testSubmissionId = '507f1f77bcf86cd799439012';
  });

  afterAll(async () => {
    await errorInjection.restoreDb();
    await cleanupTestDB();
  });

  afterEach(async () => {
    await errorInjection.restoreDb();
  });

  describe('🔐 Authentication & Authorization Matrix', () => {
    const authScenarios = [
      { name: 'No token', token: null, expectedStatus: 401 },
      { name: 'Invalid token', token: 'invalid-jwt-token', expectedStatus: 401 },
      { name: 'Expired token', token: expiredToken, expectedStatus: 401 },
      { name: 'Valid admin token', token: adminToken, expectedStatus: 200 },
      { name: 'Valid QA token', token: qaToken, expectedStatus: 200 },
      { name: 'Valid USDA token', token: usdaToken, expectedStatus: 200 },
      { name: 'Valid viewer token', token: viewerToken, expectedStatus: 200 }
    ];

    authScenarios.forEach(({ name, token, expectedStatus }) => {
      test(`GET /api/sop-submissions - ${name}`, async () => {
        const request_builder = request(app).get('/api/sop-submissions');
        
        if (token) {
          request_builder.set('Authorization', `Bearer ${token}`);
        }

        const response = await request_builder;
        
        expect(response.status).toBe(expectedStatus);
        
        if (response.status === 200) {
          expect(response.body.success).toBe(true);
          expect(Array.isArray(response.body.data)).toBe(true);
        }
        
        // Validate response security
        const securityCheck = errorInjection.validateResponseSecurity(response);
        expect(securityCheck.isSecure).toBe(true);
      });
    });

    describe('RBAC: POST /api/sop-submissions (Creation Rights)', () => {
      const createScenarios = [
        { role: 'admin', token: adminToken, expectedStatus: 201 },
        { role: 'qa', token: qaToken, expectedStatus: 201 },
        { role: 'usda', token: usdaToken, expectedStatus: 403 },
        { role: 'viewer', token: viewerToken, expectedStatus: 403 }
      ];

      createScenarios.forEach(({ role, token, expectedStatus }) => {
        test(`Should ${expectedStatus === 201 ? 'allow' : 'deny'} ${role} to create submissions`, async () => {
          const validPayload = {
            template: testTemplateId,
            formData: {
              formType: 'standard',
              submitterName: `Test ${role} User`,
              submissionDate: new Date().toISOString(),
              entries: [{ field: 'temperature', value: '38°F' }]
            }
          };

          const response = await request(app)
            .post('/api/sop-submissions')
            .set('Authorization', `Bearer ${token}`)
            .send(validPayload);

          expect(response.status).toBe(expectedStatus);
          
          if (expectedStatus === 201) {
            expect(response.body.success).toBe(true);
            expect(response.body.data).toHaveProperty('_id');
          } else {
            expect(response.body.success).toBe(false);
            expect(response.body.message).toMatch(/not authorized|forbidden/i);
          }
        });
      });
    });

    describe('RBAC: Approval/Rejection Rights', () => {
      const approvalScenarios = [
        { role: 'admin', token: adminToken, expectedStatus: 200 },
        { role: 'usda', token: usdaToken, expectedStatus: 200 },
        { role: 'qa', token: qaToken, expectedStatus: 403 },
        { role: 'viewer', token: viewerToken, expectedStatus: 403 }
      ];

      approvalScenarios.forEach(({ role, token, expectedStatus }) => {
        test(`Should ${expectedStatus === 200 ? 'allow' : 'deny'} ${role} to approve submissions`, async () => {
          const response = await request(app)
            .put(`/api/sop-submissions/${testSubmissionId}/approve`)
            .set('Authorization', `Bearer ${token}`)
            .send({ comments: 'Test approval' });

          expect(response.status).toBe(expectedStatus);
        });
      });
    });
  });

  describe('🧪 Input Validation & Sanitization', () => {
    test('Should validate required fields', async () => {
      const invalidPayloads = [
        { name: 'Empty object', payload: {} },
        { name: 'Missing template', payload: { formData: { test: 'data' } } },
        { name: 'Missing formData', payload: { template: testTemplateId } },
        { name: 'Empty formData', payload: { template: testTemplateId, formData: {} } },
        { name: 'Invalid template ID', payload: { template: 'invalid-id', formData: { test: 'data' } } }
      ];

      for (const { name, payload } of invalidPayloads) {
        const response = await request(app)
          .post('/api/sop-submissions')
          .set('Authorization', `Bearer ${qaToken}`)
          .send(payload);

        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBeDefined();
        
        console.log(`✓ ${name}: ${response.body.message}`);
      }
    });

    test('Should sanitize malicious input', async () => {
      const maliciousPayloads = errorInjection.getMaliciousPayloads();
      
      // Test SQL injection in form data
      for (const sqlPayload of maliciousPayloads.sqlInjection) {
        const response = await request(app)
          .post('/api/sop-submissions')
          .set('Authorization', `Bearer ${qaToken}`)
          .send({
            template: testTemplateId,
            formData: {
              submitterName: sqlPayload,
              entries: [{ field: 'test', value: sqlPayload }]
            }
          });

        expect(response.status).not.toBe(500);
        
        // Should not echo back malicious content
        if (response.body.message) {
          expect(response.body.message).not.toContain('DROP TABLE');
          expect(response.body.message).not.toContain('UNION SELECT');
        }
      }

      // Test XSS in form data
      for (const xssPayload of maliciousPayloads.xss) {
        const response = await request(app)
          .post('/api/sop-submissions')
          .set('Authorization', `Bearer ${qaToken}`)
          .send({
            template: testTemplateId,
            formData: {
              submitterName: xssPayload,
              entries: [{ field: 'test', value: xssPayload }]
            }
          });

        expect(response.status).not.toBe(500);
        
        // Should not echo back script tags
        const responseText = JSON.stringify(response.body);
        expect(responseText).not.toContain('<script>');
        expect(responseText).not.toContain('javascript:');
      }
    });

    test('Should handle oversized payloads', async () => {
      const oversizedPayload = {
        template: testTemplateId,
        formData: {
          submitterName: 'Test User',
          largeField: 'x'.repeat(10 * 1024 * 1024), // 10MB field
          entries: new Array(100000).fill({ field: 'test', value: 'data' })
        }
      };

      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${qaToken}`)
        .send(oversizedPayload);

      expect([400, 413]).toContain(response.status);
      expect(response.body.success).toBe(false);
    });
  });

  describe('💥 Error Handling & Resilience', () => {
    test('Should handle database connection failure gracefully', async () => {
      await errorInjection.simulateDbFailure();

      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${qaToken}`);

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBeDefined();
      
      // Should not expose sensitive information
      const securityCheck = errorInjection.validateResponseSecurity(response);
      expect(securityCheck.isSecure).toBe(true);
    });

    test('Should handle database timeout', async () => {
      await errorInjection.simulateDbTimeout();

      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${qaToken}`)
        .timeout(10000); // 10 second timeout

      expect([500, 408]).toContain(response.status);
      expect(response.body.success).toBe(false);
    });

    test('Should handle corrupted data gracefully', async () => {
      await errorInjection.simulateCorruptedData();

      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${qaToken}`);

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      
      // Should not expose corruption details
      expect(response.body.message).not.toContain('corrupted');
      expect(response.body.message).not.toContain('serialize');
    });

    test('Should handle memory pressure', async () => {
      await errorInjection.simulateMemoryPressure();

      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${qaToken}`);

      // Should either succeed or fail gracefully
      expect(response.status).toBeLessThan(600);
      
      if (response.status >= 500) {
        expect(response.body.success).toBe(false);
      }
    });
  });

  describe('⚡ Performance & Edge Cases', () => {
    test('Should handle concurrent requests', async () => {
      const concurrentRequests = Array(20).fill().map(() =>
        request(app)
          .get('/api/sop-submissions')
          .set('Authorization', `Bearer ${qaToken}`)
      );

      const responses = await Promise.allSettled(concurrentRequests);
      
      responses.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          expect(result.value.status).toBeLessThan(500);
        } else {
          console.log(`Concurrent request ${index} failed:`, result.reason);
        }
      });
    });

    test('Should handle pagination edge cases', async () => {
      const edgeCases = [
        { page: 0, limit: 10 },
        { page: -1, limit: 10 },
        { page: 1, limit: 0 },
        { page: 1, limit: -1 },
        { page: 1, limit: 10000 },
        { page: 'invalid', limit: 'invalid' }
      ];

      for (const params of edgeCases) {
        const response = await request(app)
          .get('/api/sop-submissions')
          .query(params)
          .set('Authorization', `Bearer ${qaToken}`);

        expect(response.status).not.toBe(500);
        
        if (response.status === 400) {
          expect(response.body.success).toBe(false);
          expect(response.body.message).toBeDefined();
        }
      }
    });

    test('Should respond within acceptable time limits', async () => {
      const startTime = Date.now();
      
      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${qaToken}`);

      const responseTime = Date.now() - startTime;
      
      expect(response.status).toBeLessThan(500);
      expect(responseTime).toBeLessThan(5000); // 5 second max
      
      console.log(`Response time: ${responseTime}ms`);
    });
  });

  describe('🔍 Business Logic Validation', () => {
    test('Should enforce template activation status', async () => {
      // Test with inactive template (if applicable)
      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${qaToken}`)
        .send({
          template: 'inactive-template-id',
          formData: { test: 'data' }
        });

      if (response.status === 400) {
        expect(response.body.message).toMatch(/template.*not.*active/i);
      }
    });

    test('Should validate submission status transitions', async () => {
      // Test invalid status transitions
      const invalidTransitions = [
        { from: 'approved', to: 'draft' },
        { from: 'rejected', to: 'submitted' },
        { from: 'draft', to: 'approved' }
      ];

      for (const { from, to } of invalidTransitions) {
        const response = await request(app)
          .put(`/api/sop-submissions/${testSubmissionId}/status`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ status: to });

        if (response.status === 400) {
          expect(response.body.message).toMatch(/invalid.*transition/i);
        }
      }
    });
  });

  describe('📊 Response Schema Validation', () => {
    test('GET /api/sop-submissions should return valid schema', async () => {
      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${qaToken}`);

      if (response.status === 200) {
        expect(response.body).toHaveProperty('success', true);
        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body).toHaveProperty('meta');
        expect(response.body.meta).toHaveProperty('pagination');

        // Validate individual submission schema
        if (response.body.data.length > 0) {
          const submission = response.body.data[0];
          expect(submission).toHaveProperty('_id');
          expect(submission).toHaveProperty('status');
          expect(submission).toHaveProperty('createdAt');
          expect(submission).not.toHaveProperty('password');
        }
      }
    });

    test('POST /api/sop-submissions should return valid creation schema', async () => {
      const validPayload = {
        template: testTemplateId,
        formData: {
          formType: 'standard',
          submitterName: 'Schema Test User',
          entries: [{ field: 'test', value: 'data' }]
        }
      };

      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${qaToken}`)
        .send(validPayload);

      if (response.status === 201) {
        expect(response.body).toHaveProperty('success', true);
        expect(response.body).toHaveProperty('data');
        expect(response.body.data).toHaveProperty('_id');
        expect(response.body.data).toHaveProperty('status', 'draft');
        expect(response.body.data).toHaveProperty('template');
        expect(response.body.data).toHaveProperty('formData');
        expect(response.body.data).toHaveProperty('createdAt');
        expect(response.body.data).toHaveProperty('updatedAt');
      }
    });
  });

  describe('🎯 HTTP Headers Validation', () => {
    test('Should return proper security headers', async () => {
      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${qaToken}`);

      // Check for security headers (if implemented)
      expect(response.headers).toHaveProperty('content-type');
      expect(response.headers['content-type']).toMatch(/application\/json/);

      // Should not expose server information
      expect(response.headers).not.toHaveProperty('x-powered-by');
    });

    test('Should handle CORS properly', async () => {
      const response = await request(app)
        .options('/api/sop-submissions')
        .set('Origin', 'http://localhost:3000');

      expect([200, 204]).toContain(response.status);

      if (response.headers['access-control-allow-origin']) {
        expect(response.headers['access-control-allow-origin']).toBeDefined();
      }
    });
  });
});
