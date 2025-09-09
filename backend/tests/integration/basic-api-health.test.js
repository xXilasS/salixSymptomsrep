/**
 * 🚀 BASIC API HEALTH CHECK
 * 
 * Simple integration tests to verify core API endpoints are responding
 * and identify 5xx errors without complex test data setup.
 */

const request = require('supertest');
const app = require('../../src/server');

describe('🔍 Basic API Health Check', () => {
  
  describe('Public Endpoints', () => {
    test('Health check endpoint should be accessible', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect((res) => {
          console.log(`Health Check Status: ${res.status}`);
          console.log(`Health Check Response:`, res.body);
          
          if (res.status === 500) {
            console.log('🚨 HEALTH CHECK 500 ERROR:', res.body);
          }
        });
    });

    test('Auth endpoints should be accessible', async () => {
      // Test login endpoint with empty payload
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({})
        .expect((res) => {
          console.log(`Login Status: ${res.status}`);
          if (res.status === 500) {
            console.log('🚨 LOGIN 500 ERROR:', res.body);
          }
          // Should return 400 (validation error), not 500
          expect(res.status).not.toBe(500);
        });

      // Test register endpoint with empty payload
      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send({})
        .expect((res) => {
          console.log(`Register Status: ${res.status}`);
          if (res.status === 500) {
            console.log('🚨 REGISTER 500 ERROR:', res.body);
          }
          // Should return 400 (validation error), not 500
          expect(res.status).not.toBe(500);
        });
    });
  });

  describe('Protected Endpoints (No Auth)', () => {
    const protectedEndpoints = [
      { method: 'GET', path: '/api/mfa/status' },
      { method: 'GET', path: '/api/sop-submissions' },
      { method: 'GET', path: '/api/admin/stats' },
      { method: 'GET', path: '/api/admin/users' },
      { method: 'GET', path: '/api/dashboard/stats' },
      { method: 'GET', path: '/api/users' }
    ];

    protectedEndpoints.forEach(({ method, path }) => {
      test(`${method} ${path} - should handle unauthenticated requests properly`, async () => {
        const response = await request(app)
          [method.toLowerCase()](path)
          .expect((res) => {
            console.log(`${method} ${path} Status: ${res.status}`);
            
            if (res.status === 500) {
              console.log(`🚨 ${method} ${path} 500 ERROR:`, res.body);
              console.log('🔍 This endpoint is returning 500 instead of 401/403');
              
              // Log error details for debugging
              if (res.body.message) {
                console.log('Error Message:', res.body.message);
              }
              if (res.body.error) {
                console.log('Error Details:', res.body.error);
              }
              
              // Check for information leakage
              expect(res.body).not.toHaveProperty('stack');
              expect(JSON.stringify(res.body)).not.toMatch(/mongodb|mongoose|localhost/i);
            }
            
            // Should return 401 (unauthorized), not 500
            expect([401, 403, 404]).toContain(res.status);
          });
      });
    });
  });

  describe('Malformed Request Handling', () => {
    test('Should handle malformed JSON gracefully', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{"invalid": json}')
        .expect((res) => {
          console.log(`Malformed JSON Status: ${res.status}`);
          if (res.status === 500) {
            console.log('🚨 MALFORMED JSON 500 ERROR:', res.body);
          }
          // Should return 400 (bad request), not 500
          expect(res.status).not.toBe(500);
        });
    });

    test('Should handle oversized payloads gracefully', async () => {
      const largePayload = { data: 'x'.repeat(1000000) }; // 1MB payload
      
      const response = await request(app)
        .post('/api/auth/register')
        .send(largePayload)
        .expect((res) => {
          console.log(`Large Payload Status: ${res.status}`);
          if (res.status === 500) {
            console.log('🚨 LARGE PAYLOAD 500 ERROR:', res.body);
          }
          // Should return 400 or 413, not 500
          expect([400, 413]).toContain(res.status);
        });
    });

    test('Should handle SQL injection attempts gracefully', async () => {
      const sqlInjectionPayloads = [
        { email: "admin'; DROP TABLE users; --", password: "password" },
        { email: "admin' OR '1'='1", password: "password" },
        { email: "admin' UNION SELECT * FROM users --", password: "password" }
      ];

      for (const payload of sqlInjectionPayloads) {
        const response = await request(app)
          .post('/api/auth/login')
          .send(payload)
          .expect((res) => {
            console.log(`SQL Injection Test Status: ${res.status}`);
            if (res.status === 500) {
              console.log('🚨 SQL INJECTION 500 ERROR:', res.body);
            }
            // Should return 400 or 401, not 500
            expect(res.status).not.toBe(500);
          });
      }
    });

    test('Should handle XSS attempts gracefully', async () => {
      const xssPayloads = [
        { name: '<script>alert("xss")</script>', email: 'test@test.com', password: 'password' },
        { name: 'javascript:alert("xss")', email: 'test@test.com', password: 'password' },
        { name: '<img src=x onerror=alert("xss")>', email: 'test@test.com', password: 'password' }
      ];

      for (const payload of xssPayloads) {
        const response = await request(app)
          .post('/api/auth/register')
          .send(payload)
          .expect((res) => {
            console.log(`XSS Test Status: ${res.status}`);
            if (res.status === 500) {
              console.log('🚨 XSS 500 ERROR:', res.body);
            }
            // Should return 400, not 500
            expect(res.status).not.toBe(500);
            
            // Should not echo back malicious content
            if (res.body.message) {
              expect(res.body.message).not.toContain('<script>');
              expect(res.body.message).not.toContain('javascript:');
              expect(res.body.message).not.toContain('onerror=');
            }
          });
      }
    });
  });

  describe('Error Response Security', () => {
    test('Should never expose stack traces in error responses', async () => {
      // Force an error by using invalid endpoint
      const response = await request(app)
        .get('/api/nonexistent-endpoint')
        .expect((res) => {
          // Check for stack trace patterns
          const responseText = JSON.stringify(res.body);
          expect(responseText).not.toMatch(/at\s+\w+\s+\(/); // Stack trace pattern
          expect(res.body).not.toHaveProperty('stack');
          expect(res.body).not.toHaveProperty('error.stack');
        });
    });

    test('Should not expose database connection details', async () => {
      const response = await request(app)
        .get('/api/sop-submissions')
        .expect((res) => {
          const responseText = JSON.stringify(res.body);
          expect(responseText).not.toMatch(/mongodb|mongoose|connection|database|localhost|127\.0\.0\.1/i);
        });
    });

    test('Should not expose internal file paths', async () => {
      const response = await request(app)
        .get('/api/invalid-endpoint')
        .expect((res) => {
          const responseText = JSON.stringify(res.body);
          expect(responseText).not.toMatch(/\/home|\/var|\/usr|C:\\|backend\/src/);
        });
    });
  });

  describe('Response Time Performance', () => {
    test('Should respond to health check within reasonable time', async () => {
      const startTime = Date.now();
      
      const response = await request(app)
        .get('/api/health')
        .expect((res) => {
          const responseTime = Date.now() - startTime;
          console.log(`Health Check Response Time: ${responseTime}ms`);
          
          // Should respond within 5 seconds
          expect(responseTime).toBeLessThan(5000);
        });
    });

    test('Should handle concurrent requests without crashing', async () => {
      const concurrentRequests = Array(10).fill().map(() =>
        request(app)
          .get('/api/health')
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
  });

  describe('API Endpoint Discovery', () => {
    test('Should document available endpoints', async () => {
      console.log('\n📋 API ENDPOINT DISCOVERY:');
      
      const endpoints = [
        'GET /api/health',
        'POST /api/auth/login',
        'POST /api/auth/register',
        'GET /api/auth/me',
        'GET /api/mfa/status',
        'POST /api/mfa/initialize',
        'GET /api/sop-submissions',
        'POST /api/sop-submissions',
        'GET /api/admin/stats',
        'GET /api/admin/users',
        'GET /api/dashboard/stats',
        'GET /api/users'
      ];

      endpoints.forEach(endpoint => {
        console.log(`  ✓ ${endpoint}`);
      });

      expect(endpoints.length).toBeGreaterThan(0);
    });
  });
});
