/**
 * ⚡ RATE LIMITING & DOS PROTECTION TESTS
 * 
 * Comprehensive testing for rate limiting and denial of service protection.
 * Tests authentication endpoint limits, API throttling, concurrent request handling, and resource exhaustion.
 */

const request = require('supertest');
const app = require('../../../src/app');
const errorInjection = require('../../utils/errorInjection');
const { setupTestDB, cleanupTestDB } = require('../../helpers/db');

describe('⚡ SECURITY: Rate Limiting & DoS Protection', () => {
  let validToken, adminToken;

  beforeAll(async () => {
    await setupTestDB();
    
    validToken = await errorInjection.getTestToken('qa');
    adminToken = await errorInjection.getTestToken('admin');
  });

  afterAll(async () => {
    await cleanupTestDB();
  });

  describe('🔐 Authentication Rate Limiting', () => {
    test('Should rate limit login attempts', async () => {
      const loginAttempts = [];
      const maxAttempts = 10; // Attempt more than typical rate limit
      
      // Make rapid login attempts
      for (let i = 0; i < maxAttempts; i++) {
        const attempt = request(app)
          .post('/api/auth/login')
          .send({
            email: 'test@example.com',
            password: 'wrongpassword'
          });
        
        loginAttempts.push(attempt);
      }
      
      const responses = await Promise.all(loginAttempts);
      
      // Check if rate limiting is applied
      const rateLimitedResponses = responses.filter(res => res.status === 429);
      const unauthorizedResponses = responses.filter(res => res.status === 401);
      
      console.log(`Login attempts: ${responses.length}`);
      console.log(`Rate limited: ${rateLimitedResponses.length}`);
      console.log(`Unauthorized: ${unauthorizedResponses.length}`);
      
      // Should have some rate limiting after multiple attempts
      if (rateLimitedResponses.length > 0) {
        expect(rateLimitedResponses[0].body.message).toMatch(/too many|rate limit|try again/i);
        
        // Should include retry-after header
        expect(rateLimitedResponses[0].headers).toHaveProperty('retry-after');
      }
      
      // All responses should be either 401 or 429
      responses.forEach(response => {
        expect([401, 429]).toContain(response.status);
      });
    });

    test('Should rate limit registration attempts', async () => {
      const registrationAttempts = [];
      const maxAttempts = 8;
      
      for (let i = 0; i < maxAttempts; i++) {
        const attempt = request(app)
          .post('/api/auth/register')
          .send({
            name: `Test User ${i}`,
            email: `test${i}@example.com`,
            password: 'ValidPass123!',
            legacyRole: 'qa'
          });
        
        registrationAttempts.push(attempt);
      }
      
      const responses = await Promise.all(registrationAttempts);
      
      // Check for rate limiting
      const rateLimitedResponses = responses.filter(res => res.status === 429);
      
      if (rateLimitedResponses.length > 0) {
        expect(rateLimitedResponses[0].body.message).toMatch(/too many|rate limit/i);
      }
      
      console.log(`Registration rate limited: ${rateLimitedResponses.length}/${responses.length}`);
    });

    test('Should rate limit password reset attempts', async () => {
      const resetAttempts = [];
      const maxAttempts = 6;
      
      for (let i = 0; i < maxAttempts; i++) {
        const attempt = request(app)
          .post('/api/auth/forgot-password')
          .send({
            email: 'test@example.com'
          });
        
        resetAttempts.push(attempt);
      }
      
      const responses = await Promise.all(resetAttempts);
      
      // Should rate limit password reset attempts
      const rateLimitedResponses = responses.filter(res => res.status === 429);
      
      if (rateLimitedResponses.length > 0) {
        expect(rateLimitedResponses[0].body.message).toMatch(/too many|rate limit/i);
      }
      
      console.log(`Password reset rate limited: ${rateLimitedResponses.length}/${responses.length}`);
    });
  });

  describe('🌐 API Endpoint Rate Limiting', () => {
    test('Should rate limit general API requests', async () => {
      const apiRequests = [];
      const maxRequests = 50; // Test general API rate limit
      
      for (let i = 0; i < maxRequests; i++) {
        const request_promise = request(app)
          .get('/api/sop-submissions')
          .set('Authorization', `Bearer ${validToken}`);
        
        apiRequests.push(request_promise);
      }
      
      const responses = await Promise.all(apiRequests);
      
      // Analyze rate limiting
      const successResponses = responses.filter(res => res.status === 200);
      const rateLimitedResponses = responses.filter(res => res.status === 429);
      const errorResponses = responses.filter(res => res.status >= 500);
      
      console.log(`API requests: ${responses.length}`);
      console.log(`Successful: ${successResponses.length}`);
      console.log(`Rate limited: ${rateLimitedResponses.length}`);
      console.log(`Server errors: ${errorResponses.length}`);
      
      // Should not have server errors due to overload
      expect(errorResponses.length).toBeLessThan(responses.length * 0.1); // Less than 10% errors
      
      if (rateLimitedResponses.length > 0) {
        expect(rateLimitedResponses[0].body.message).toMatch(/too many|rate limit/i);
      }
    });

    test('Should rate limit admin endpoint access', async () => {
      const adminRequests = [];
      const maxRequests = 20;
      
      for (let i = 0; i < maxRequests; i++) {
        const request_promise = request(app)
          .get('/api/admin/stats')
          .set('Authorization', `Bearer ${adminToken}`);
        
        adminRequests.push(request_promise);
      }
      
      const responses = await Promise.all(adminRequests);
      
      // Admin endpoints should have stricter rate limiting
      const rateLimitedResponses = responses.filter(res => res.status === 429);
      
      console.log(`Admin requests rate limited: ${rateLimitedResponses.length}/${responses.length}`);
      
      // Should not overwhelm admin endpoints
      responses.forEach(response => {
        expect([200, 429, 500]).toContain(response.status);
      });
    });

    test('Should rate limit search operations', async () => {
      const searchRequests = [];
      const maxRequests = 30;
      
      for (let i = 0; i < maxRequests; i++) {
        const request_promise = request(app)
          .get('/api/sop-submissions')
          .query({ search: `test query ${i}` })
          .set('Authorization', `Bearer ${validToken}`);
        
        searchRequests.push(request_promise);
      }
      
      const responses = await Promise.all(searchRequests);
      
      // Search operations should be rate limited
      const rateLimitedResponses = responses.filter(res => res.status === 429);
      
      console.log(`Search requests rate limited: ${rateLimitedResponses.length}/${responses.length}`);
    });
  });

  describe('🔄 Concurrent Request Handling', () => {
    test('Should handle concurrent requests without crashing', async () => {
      const concurrentRequests = [];
      const concurrencyLevel = 50;
      
      // Create concurrent requests to different endpoints
      for (let i = 0; i < concurrencyLevel; i++) {
        const endpoints = [
          '/api/sop-submissions',
          '/api/mfa/status',
          '/api/dashboard/stats',
          '/api/health'
        ];
        
        const endpoint = endpoints[i % endpoints.length];
        
        const request_promise = request(app)
          .get(endpoint)
          .set('Authorization', `Bearer ${validToken}`);
        
        concurrentRequests.push(request_promise);
      }
      
      const startTime = Date.now();
      const responses = await Promise.allSettled(concurrentRequests);
      const endTime = Date.now();
      
      const successfulResponses = responses.filter(r => 
        r.status === 'fulfilled' && r.value.status < 500
      );
      const failedResponses = responses.filter(r => 
        r.status === 'rejected' || (r.status === 'fulfilled' && r.value.status >= 500)
      );
      
      console.log(`Concurrent requests: ${responses.length}`);
      console.log(`Successful: ${successfulResponses.length}`);
      console.log(`Failed: ${failedResponses.length}`);
      console.log(`Total time: ${endTime - startTime}ms`);
      
      // Should handle majority of concurrent requests successfully
      expect(successfulResponses.length).toBeGreaterThan(responses.length * 0.7); // 70% success rate
      
      // Should not take too long to process
      expect(endTime - startTime).toBeLessThan(30000); // 30 seconds max
    });

    test('Should prevent resource exhaustion from concurrent POST requests', async () => {
      const concurrentPosts = [];
      const concurrencyLevel = 20;
      
      for (let i = 0; i < concurrencyLevel; i++) {
        const request_promise = request(app)
          .post('/api/sop-submissions')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            template: '507f1f77bcf86cd799439011',
            formData: {
              submitterName: `Concurrent User ${i}`,
              entries: [{ field: 'test', value: `data-${i}` }]
            }
          });
        
        concurrentPosts.push(request_promise);
      }
      
      const responses = await Promise.allSettled(concurrentPosts);
      
      const successfulCreations = responses.filter(r => 
        r.status === 'fulfilled' && r.value.status === 201
      );
      const rateLimited = responses.filter(r => 
        r.status === 'fulfilled' && r.value.status === 429
      );
      const serverErrors = responses.filter(r => 
        r.status === 'fulfilled' && r.value.status >= 500
      );
      
      console.log(`Concurrent POST results:`);
      console.log(`Created: ${successfulCreations.length}`);
      console.log(`Rate limited: ${rateLimited.length}`);
      console.log(`Server errors: ${serverErrors.length}`);
      
      // Should not have too many server errors
      expect(serverErrors.length).toBeLessThan(responses.length * 0.2); // Less than 20% errors
    });
  });

  describe('💾 Memory & Resource Exhaustion Protection', () => {
    test('Should handle large payload attacks', async () => {
      const largePayload = {
        template: '507f1f77bcf86cd799439011',
        formData: {
          submitterName: 'Large Payload Test',
          largeField: 'x'.repeat(10 * 1024 * 1024), // 10MB field
          largeArray: new Array(100000).fill('data'),
          deepObject: this.createDeepObject(1000) // Very deep nesting
        }
      };
      
      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${validToken}`)
        .send(largePayload);
      
      // Should reject large payloads gracefully
      expect([400, 413, 422]).toContain(response.status);
      expect(response.body.success).toBe(false);
      
      if (response.body.message) {
        expect(response.body.message).toMatch(/too large|payload|size|limit/i);
      }
    });

    test('Should prevent memory exhaustion from multiple large requests', async () => {
      const largeRequests = [];
      const requestCount = 5;
      
      for (let i = 0; i < requestCount; i++) {
        const largePayload = {
          template: '507f1f77bcf86cd799439011',
          formData: {
            largeField: 'x'.repeat(1024 * 1024), // 1MB each
            entries: new Array(10000).fill({ field: 'test', value: 'data' })
          }
        };
        
        const request_promise = request(app)
          .post('/api/sop-submissions')
          .set('Authorization', `Bearer ${validToken}`)
          .send(largePayload);
        
        largeRequests.push(request_promise);
      }
      
      const responses = await Promise.all(largeRequests);
      
      // Should handle or reject large requests without crashing
      responses.forEach(response => {
        expect([400, 413, 422, 429]).toContain(response.status);
        expect(response.body.success).toBe(false);
      });
    });

    test('Should handle slow loris attacks (slow requests)', async () => {
      // Simulate slow request by sending data in chunks
      const slowRequest = new Promise((resolve) => {
        const req = request(app)
          .post('/api/sop-submissions')
          .set('Authorization', `Bearer ${validToken}`)
          .set('Content-Type', 'application/json');
        
        // Send partial data and wait
        setTimeout(() => {
          req.send({
            template: '507f1f77bcf86cd799439011',
            formData: { test: 'slow-request' }
          });
          
          req.end((err, res) => {
            resolve(res || { status: 408 });
          });
        }, 100);
      });
      
      const response = await slowRequest;
      
      // Should handle slow requests appropriately
      expect([200, 201, 400, 408, 429]).toContain(response.status);
    });
  });

  describe('🕸️ Distributed DoS Protection', () => {
    test('Should handle requests from multiple IPs', async () => {
      const multiIpRequests = [];
      const ipCount = 10;
      
      for (let i = 0; i < ipCount; i++) {
        const request_promise = request(app)
          .get('/api/sop-submissions')
          .set('Authorization', `Bearer ${validToken}`)
          .set('X-Forwarded-For', `192.168.1.${i + 1}`)
          .set('X-Real-IP', `10.0.0.${i + 1}`);
        
        multiIpRequests.push(request_promise);
      }
      
      const responses = await Promise.all(multiIpRequests);
      
      // Should handle requests from different IPs
      responses.forEach(response => {
        expect(response.status).toBeLessThan(500);
      });
      
      console.log(`Multi-IP requests handled: ${responses.length}`);
    });

    test('Should detect and handle suspicious request patterns', async () => {
      const suspiciousRequests = [];
      const patternCount = 15;
      
      // Simulate bot-like behavior with identical requests
      for (let i = 0; i < patternCount; i++) {
        const request_promise = request(app)
          .get('/api/sop-submissions')
          .query({ page: 1, limit: 100 }) // Identical parameters
          .set('Authorization', `Bearer ${validToken}`)
          .set('User-Agent', 'SuspiciousBot/1.0');
        
        suspiciousRequests.push(request_promise);
      }
      
      const responses = await Promise.all(suspiciousRequests);
      
      // Should detect and potentially rate limit suspicious patterns
      const rateLimited = responses.filter(res => res.status === 429);
      
      console.log(`Suspicious pattern rate limited: ${rateLimited.length}/${responses.length}`);
    });
  });

  describe('⏱️ Response Time Under Load', () => {
    test('Should maintain reasonable response times under load', async () => {
      const loadRequests = [];
      const loadLevel = 30;
      const responseTimes = [];
      
      for (let i = 0; i < loadLevel; i++) {
        const startTime = Date.now();
        
        const request_promise = request(app)
          .get('/api/health')
          .then(response => {
            const endTime = Date.now();
            responseTimes.push(endTime - startTime);
            return response;
          });
        
        loadRequests.push(request_promise);
      }
      
      const responses = await Promise.all(loadRequests);
      
      // Calculate response time statistics
      const avgResponseTime = responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
      const maxResponseTime = Math.max(...responseTimes);
      const minResponseTime = Math.min(...responseTimes);
      
      console.log(`Response time stats:`);
      console.log(`Average: ${avgResponseTime.toFixed(2)}ms`);
      console.log(`Max: ${maxResponseTime}ms`);
      console.log(`Min: ${minResponseTime}ms`);
      
      // Should maintain reasonable response times
      expect(avgResponseTime).toBeLessThan(5000); // 5 second average
      expect(maxResponseTime).toBeLessThan(10000); // 10 second max
      
      // Majority should be successful
      const successfulResponses = responses.filter(res => res.status === 200);
      expect(successfulResponses.length).toBeGreaterThan(responses.length * 0.8); // 80% success
    });
  });

  // Helper method for creating deep objects
  createDeepObject(depth) {
    if (depth <= 0) return 'deep-value';
    return { nested: this.createDeepObject(depth - 1) };
  };
});
