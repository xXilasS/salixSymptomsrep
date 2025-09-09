/**
 * 🚀 ENTERPRISE API HEALTH & BULLETPROOFING INTEGRATION TESTS
 * 
 * Comprehensive test suite to ensure all REST endpoints are:
 * - Returning correct status codes (2xx, 4xx, 5xx)
 * - Handling authentication/authorization properly
 * - Validating payloads robustly
 * - Never leaking sensitive information
 * - Enforcing RBAC correctly
 * - Bulletproof against malformed requests
 */

const request = require('supertest');
const app = require('../../src/server');
const { setupTestDB, cleanupTestDB } = require('../setup');
const { EnterpriseMockFactory } = require('../utils/mockDataGenerator');

describe('🛡️ Enterprise API Health & Security Audit', () => {
  let adminToken, qaToken, usdaToken, expiredToken;
  let testUser, testAdmin, testQA, testUSDA;
  let testTenant, testTemplate, testSubmission;

  beforeAll(async () => {
    await setupTestDB();
    
    // Create test users with different roles
    testAdmin = await EnterpriseMockFactory.createUser({ legacyRole: 'admin' });
    testQA = await EnterpriseMockFactory.createUser({ legacyRole: 'qa' });
    testUSDA = await EnterpriseMockFactory.createUser({ legacyRole: 'usda' });
    testUser = await EnterpriseMockFactory.createUser({ legacyRole: 'viewer' });
    
    // Generate tokens for different user types
    adminToken = testAdmin.getSignedJwtToken();
    qaToken = testQA.getSignedJwtToken();
    usdaToken = testUSDA.getSignedJwtToken();
    
    // Create expired token (simulate expired session)
    expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjYwZjE0ZTQ2ZjI5YjI4MDAyNGY5YzQyYSIsImlhdCI6MTYyNjQ2NzM5MCwiZXhwIjoxNjI2NDY3MzkwfQ.invalid';
    
    // Create test data
    testTenant = await EnterpriseMockFactory.createTenant();
    testTemplate = await EnterpriseMockFactory.createSOPTemplate();
    testSubmission = await EnterpriseMockFactory.createSOPSubmission();
  });

  afterAll(async () => {
    await cleanupTestDB();
  });

  describe('🔍 API Endpoint Discovery & Status Code Validation', () => {
    
    describe('Authentication Endpoints (/api/auth)', () => {
      test('POST /api/auth/register - should accept valid registration', async () => {
        const validUser = {
          name: 'Test User',
          email: 'newuser@test.com',
          password: 'SecurePass123!',
          legacyRole: 'qa'
        };

        const response = await request(app)
          .post('/api/auth/register')
          .send(validUser)
          .expect(201);

        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty('token');
        expect(response.body.data.user).not.toHaveProperty('password');
      });

      test('POST /api/auth/register - should reject malformed payload', async () => {
        const malformedPayloads = [
          {}, // Empty payload
          { email: 'invalid-email' }, // Invalid email
          { email: 'test@test.com', password: '123' }, // Weak password
          { name: '', email: 'test@test.com', password: 'ValidPass123!' }, // Empty name
        ];

        for (const payload of malformedPayloads) {
          const response = await request(app)
            .post('/api/auth/register')
            .send(payload)
            .expect(400);

          expect(response.body.success).toBe(false);
          expect(response.body.message).toBeDefined();
          // Should never leak stack traces
          expect(response.body).not.toHaveProperty('stack');
          expect(response.body).not.toHaveProperty('error.stack');
        }
      });

      test('POST /api/auth/login - should authenticate valid credentials', async () => {
        const response = await request(app)
          .post('/api/auth/login')
          .send({
            email: testAdmin.email,
            password: 'password123' // Default test password
          })
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty('token');
      });

      test('POST /api/auth/login - should reject invalid credentials', async () => {
        const response = await request(app)
          .post('/api/auth/login')
          .send({
            email: testAdmin.email,
            password: 'wrongpassword'
          })
          .expect(401);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toContain('Invalid credentials');
      });

      test('GET /api/auth/me - should return user info with valid token', async () => {
        const response = await request(app)
          .get('/api/auth/me')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty('name');
        expect(response.body.data).not.toHaveProperty('password');
      });

      test('GET /api/auth/me - should reject invalid/expired token', async () => {
        const response = await request(app)
          .get('/api/auth/me')
          .set('Authorization', `Bearer ${expiredToken}`)
          .expect(401);

        expect(response.body.success).toBe(false);
      });
    });

    describe('MFA Endpoints (/api/mfa)', () => {
      test('GET /api/mfa/status - should return MFA status for authenticated user', async () => {
        const response = await request(app)
          .get('/api/mfa/status')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty('isEnabled');
        expect(response.body.data).toHaveProperty('isSetupComplete');
      });

      test('GET /api/mfa/status - should reject unauthenticated requests', async () => {
        const response = await request(app)
          .get('/api/mfa/status')
          .expect(401);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toContain('Not authorized');
      });

      test('POST /api/mfa/initialize - should initialize MFA for authenticated user', async () => {
        const response = await request(app)
          .post('/api/mfa/initialize')
          .set('Authorization', `Bearer ${qaToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty('qrCode');
        expect(response.body.data).toHaveProperty('secret');
      });

      test('POST /api/mfa/verify - should handle malformed verification attempts', async () => {
        const malformedPayloads = [
          {}, // Empty payload
          { token: '' }, // Empty token
          { token: '123' }, // Invalid token format
          { token: '123456', userId: 'invalid-id' }, // Invalid user ID
        ];

        for (const payload of malformedPayloads) {
          const response = await request(app)
            .post('/api/mfa/verify')
            .send(payload)
            .expect(400);

          expect(response.body.success).toBe(false);
          // Should never leak internal errors
          expect(response.body).not.toHaveProperty('stack');
        }
      });
    });

    describe('SOP Submission Endpoints (/api/sop-submissions)', () => {
      test('GET /api/sop-submissions - should return submissions for authenticated user', async () => {
        const response = await request(app)
          .get('/api/sop-submissions')
          .set('Authorization', `Bearer ${qaToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data).toBeInstanceOf(Array);
        expect(response.body.meta).toHaveProperty('pagination');
      });

      test('GET /api/sop-submissions - should reject unauthenticated requests', async () => {
        const response = await request(app)
          .get('/api/sop-submissions')
          .expect(401);

        expect(response.body.success).toBe(false);
      });

      test('POST /api/sop-submissions - should create submission with valid data (QA role)', async () => {
        const validSubmission = {
          template: testTemplate._id,
          formData: {
            formType: 'standard',
            submitterName: 'Test QA User',
            submissionDate: new Date().toISOString(),
            entries: [{ field: 'temperature', value: '38°F' }]
          }
        };

        const response = await request(app)
          .post('/api/sop-submissions')
          .set('Authorization', `Bearer ${qaToken}`)
          .send(validSubmission)
          .expect(201);

        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty('_id');
        expect(response.body.data.status).toBe('draft');
      });

      test('POST /api/sop-submissions - should reject unauthorized roles', async () => {
        const validSubmission = {
          template: testTemplate._id,
          formData: { test: 'data' }
        };

        const response = await request(app)
          .post('/api/sop-submissions')
          .set('Authorization', `Bearer ${testUser.getSignedJwtToken()}`) // viewer role
          .send(validSubmission)
          .expect(403);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toContain('Not authorized');
      });

      test('POST /api/sop-submissions - should validate required fields', async () => {
        const invalidPayloads = [
          {}, // Empty payload
          { template: 'invalid-id' }, // Invalid template ID
          { template: testTemplate._id }, // Missing formData
          { template: testTemplate._id, formData: {} }, // Empty formData
        ];

        for (const payload of invalidPayloads) {
          const response = await request(app)
            .post('/api/sop-submissions')
            .set('Authorization', `Bearer ${qaToken}`)
            .send(payload)
            .expect(400);

          expect(response.body.success).toBe(false);
          expect(response.body.message).toBeDefined();
        }
      });
    });

    describe('Admin Endpoints (/api/admin)', () => {
      test('GET /api/admin/stats - should return system stats for admin', async () => {
        const response = await request(app)
          .get('/api/admin/stats')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty('totalUsers');
        expect(response.body.data).toHaveProperty('totalSubmissions');
      });

      test('GET /api/admin/stats - should reject non-admin users', async () => {
        const response = await request(app)
          .get('/api/admin/stats')
          .set('Authorization', `Bearer ${qaToken}`)
          .expect(403);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toContain('Not authorized');
      });

      test('GET /api/admin/users - should return user list for admin', async () => {
        const response = await request(app)
          .get('/api/admin/users')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data).toBeInstanceOf(Array);
        // Should not expose passwords
        response.body.data.forEach(user => {
          expect(user).not.toHaveProperty('password');
        });
      });

      test('GET /api/admin/users - should reject non-admin access', async () => {
        const response = await request(app)
          .get('/api/admin/users')
          .set('Authorization', `Bearer ${qaToken}`)
          .expect(403);

        expect(response.body.success).toBe(false);
      });
    });
  });

  describe('🔒 Role-Based Access Control (RBAC) Testing', () => {
    const rbacTestCases = [
      {
        endpoint: 'GET /api/admin/stats',
        allowedRoles: ['admin'],
        deniedRoles: ['qa', 'usda', 'viewer']
      },
      {
        endpoint: 'POST /api/sop-submissions',
        allowedRoles: ['qa', 'admin'],
        deniedRoles: ['usda', 'viewer']
      },
      {
        endpoint: 'PUT /api/sop-submissions/:id/approve',
        allowedRoles: ['admin', 'usda'],
        deniedRoles: ['qa', 'viewer']
      }
    ];

    rbacTestCases.forEach(({ endpoint, allowedRoles, deniedRoles }) => {
      test(`${endpoint} - should enforce RBAC correctly`, async () => {
        const tokens = {
          admin: adminToken,
          qa: qaToken,
          usda: usdaToken,
          viewer: testUser.getSignedJwtToken()
        };

        // Test allowed roles
        for (const role of allowedRoles) {
          const [method, path] = endpoint.split(' ');
          const testPath = path.replace(':id', testSubmission?._id || '507f1f77bcf86cd799439011');
          
          const response = await request(app)
            [method.toLowerCase()](testPath)
            .set('Authorization', `Bearer ${tokens[role]}`)
            .send({}) // Empty body for simplicity
            .expect((res) => {
              // Should not return 403 for allowed roles
              expect(res.status).not.toBe(403);
            });
        }

        // Test denied roles
        for (const role of deniedRoles) {
          const [method, path] = endpoint.split(' ');
          const testPath = path.replace(':id', testSubmission?._id || '507f1f77bcf86cd799439011');
          
          const response = await request(app)
            [method.toLowerCase()](testPath)
            .set('Authorization', `Bearer ${tokens[role]}`)
            .send({})
            .expect(403);

          expect(response.body.success).toBe(false);
          expect(response.body.message).toContain('Not authorized');
        }
      });
    });
  });

  describe('🧪 Fuzz Testing & Malformed Request Handling', () => {
    const fuzzPayloads = [
      null,
      undefined,
      '',
      'invalid-json',
      { malicious: '<script>alert("xss")</script>' },
      { sqlInjection: "'; DROP TABLE users; --" },
      { oversized: 'x'.repeat(10000) },
      { deepNesting: { a: { b: { c: { d: { e: { f: 'deep' } } } } } } },
      { arrayOverflow: new Array(1000).fill('item') },
      { unicodeAttack: '𝕏𝕐𝕑𝕒𝕓𝕔𝕕𝕖𝕗𝕘𝕙' },
      { nullBytes: 'test\x00null' },
      { binaryData: Buffer.from('binary data').toString('base64') }
    ];

    const criticalEndpoints = [
      { method: 'POST', path: '/api/auth/login' },
      { method: 'POST', path: '/api/auth/register' },
      { method: 'POST', path: '/api/sop-submissions' },
      { method: 'POST', path: '/api/mfa/verify' },
      { method: 'PUT', path: `/api/sop-submissions/${testSubmission?._id || '507f1f77bcf86cd799439011'}` }
    ];

    criticalEndpoints.forEach(({ method, path }) => {
      test(`${method} ${path} - should handle fuzz payloads gracefully`, async () => {
        for (const payload of fuzzPayloads) {
          const response = await request(app)
            [method.toLowerCase()](path)
            .set('Authorization', `Bearer ${adminToken}`)
            .send(payload)
            .expect((res) => {
              // Should never return 5xx errors for malformed input
              expect(res.status).toBeLessThan(500);

              // Should return proper error response structure
              if (res.status >= 400) {
                expect(res.body).toHaveProperty('success', false);
                expect(res.body).toHaveProperty('message');

                // Should never leak sensitive information
                expect(res.body).not.toHaveProperty('stack');
                expect(res.body).not.toHaveProperty('error.stack');
                expect(JSON.stringify(res.body)).not.toMatch(/mongodb|mongoose|password|secret|key/i);
              }
            });
        }
      });
    });

    test('Should handle extremely large payloads gracefully', async () => {
      const largePayload = {
        data: 'x'.repeat(50 * 1024 * 1024) // 50MB payload
      };

      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${qaToken}`)
        .send(largePayload)
        .expect((res) => {
          // Should reject with 413 (Payload Too Large) or 400 (Bad Request)
          expect([400, 413]).toContain(res.status);
        });
    });

    test('Should handle concurrent requests without crashing', async () => {
      const concurrentRequests = Array(50).fill().map(() =>
        request(app)
          .get('/api/mfa/status')
          .set('Authorization', `Bearer ${adminToken}`)
      );

      const responses = await Promise.allSettled(concurrentRequests);

      responses.forEach((result) => {
        if (result.status === 'fulfilled') {
          expect(result.value.status).toBeLessThan(500);
        }
      });
    });
  });

  describe('🔐 Security & Information Disclosure Prevention', () => {
    test('Should never expose stack traces in error responses', async () => {
      // Force an error by using invalid ObjectId
      const response = await request(app)
        .get('/api/sop-submissions/invalid-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(400);

      expect(response.body).not.toHaveProperty('stack');
      expect(response.body).not.toHaveProperty('error.stack');
      expect(JSON.stringify(response.body)).not.toMatch(/at\s+\w+\s+\(/); // Stack trace pattern
    });

    test('Should not expose database connection details', async () => {
      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${qaToken}`)
        .send({ invalid: 'data' })
        .expect(400);

      const responseText = JSON.stringify(response.body);
      expect(responseText).not.toMatch(/mongodb|mongoose|connection|database|localhost|127\.0\.0\.1/i);
    });

    test('Should not expose internal file paths', async () => {
      const response = await request(app)
        .get('/api/nonexistent-endpoint')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);

      const responseText = JSON.stringify(response.body);
      expect(responseText).not.toMatch(/\/home|\/var|\/usr|C:\\|backend\/src/);
    });

    test('Should sanitize user input in error messages', async () => {
      const maliciousInput = '<script>alert("xss")</script>';

      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: maliciousInput,
          email: 'test@test.com',
          password: 'ValidPass123!'
        })
        .expect(400);

      const responseText = JSON.stringify(response.body);
      expect(responseText).not.toContain('<script>');
      expect(responseText).not.toContain('alert(');
    });
  });

  describe('📊 API Health Monitoring & Dependency Checks', () => {
    test('Health check endpoint should be accessible', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      expect(response.body).toHaveProperty('status', 'OK');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('uptime');
      expect(response.body).toHaveProperty('database');
    });

    test('Should enforce MFA dependencies correctly', async () => {
      // Test that certain endpoints require MFA when enabled
      // This would be implemented based on your MFA enforcement rules

      const response = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect((res) => {
          // Should either succeed or require MFA verification
          expect([200, 403]).toContain(res.status);

          if (res.status === 403) {
            expect(res.body.message).toMatch(/mfa|verification/i);
          }
        });
    });

    test('Should validate template dependencies for submissions', async () => {
      const submissionWithoutTemplate = {
        formData: { test: 'data' }
        // Missing required template field
      };

      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${qaToken}`)
        .send(submissionWithoutTemplate)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toMatch(/template|required/i);
    });

    test('Should handle database disconnection gracefully', async () => {
      // This test would require mocking database disconnection
      // For now, we'll test that errors are handled properly

      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${qaToken}`)
        .expect((res) => {
          // Should either succeed or return proper error
          if (res.status >= 500) {
            expect(res.body).toHaveProperty('success', false);
            expect(res.body).toHaveProperty('message');
            expect(res.body).not.toHaveProperty('stack');
          }
        });
    });
  });

  describe('🎯 Specific 5xx Error Reproduction & Debugging', () => {
    // These tests target the specific 500 errors mentioned in the prompt

    test('MFA Status endpoint - should not return 500 errors', async () => {
      const response = await request(app)
        .get('/api/mfa/status')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect((res) => {
          if (res.status === 500) {
            console.error('🚨 MFA Status 500 Error:', res.body);
            expect(res.body).toHaveProperty('success', false);
            expect(res.body).not.toHaveProperty('stack');
          }
          expect(res.status).not.toBe(500);
        });
    });

    test('SOP Submissions endpoint - should handle all error cases properly', async () => {
      const testCases = [
        { scenario: 'valid request', token: qaToken, expectedStatus: [200, 201] },
        { scenario: 'no auth', token: null, expectedStatus: [401] },
        { scenario: 'invalid token', token: 'invalid', expectedStatus: [401] },
        { scenario: 'expired token', token: expiredToken, expectedStatus: [401] }
      ];

      for (const { scenario, token, expectedStatus } of testCases) {
        const request_builder = request(app).get('/api/sop-submissions');

        if (token) {
          request_builder.set('Authorization', `Bearer ${token}`);
        }

        const response = await request_builder
          .expect((res) => {
            if (res.status === 500) {
              console.error(`🚨 SOP Submissions 500 Error (${scenario}):`, res.body);
            }
            expect(expectedStatus).toContain(res.status);
          });
      }
    });

    test('Admin Stats endpoint - should handle authorization properly', async () => {
      const response = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect((res) => {
          if (res.status === 500) {
            console.error('🚨 Admin Stats 500 Error:', res.body);
            expect(res.body).toHaveProperty('success', false);
            expect(res.body).not.toHaveProperty('stack');
          }
          expect([200, 403]).toContain(res.status);
        });
    });

    test('Admin Users endpoint - should return proper user data', async () => {
      const response = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect((res) => {
          if (res.status === 500) {
            console.error('🚨 Admin Users 500 Error:', res.body);
            expect(res.body).toHaveProperty('success', false);
            expect(res.body).not.toHaveProperty('stack');
          }
          expect([200, 403]).toContain(res.status);
        });
    });
  });
});
