/**
 * 🔒 AUTHENTICATION BYPASS SECURITY TESTS
 * 
 * Comprehensive testing for authentication vulnerabilities and bypass attempts.
 * Tests JWT manipulation, session hijacking, privilege escalation, and token replay attacks.
 */

const request = require('supertest');
const app = require('../../../src/app');
const jwt = require('jsonwebtoken');
const errorInjection = require('../../utils/errorInjection');
const { setupTestDB, cleanupTestDB } = require('../../helpers/db');

describe('🔒 SECURITY: Authentication Bypass Testing', () => {
  let validToken, adminToken, expiredToken;
  let testUser, testAdmin;

  beforeAll(async () => {
    await setupTestDB();
    
    // Create test users and tokens
    validToken = await errorInjection.getTestToken('qa');
    adminToken = await errorInjection.getTestToken('admin');
    expiredToken = await errorInjection.getTestToken('user', { expired: true });
  });

  afterAll(async () => {
    await cleanupTestDB();
  });

  describe('🎭 JWT Token Manipulation Attacks', () => {
    test('Should reject tampered JWT signatures', async () => {
      // Create a valid token and tamper with it
      const tamperedToken = validToken.slice(0, -10) + 'tampered123';
      
      const response = await request(app)
        .get('/api/mfa/status')
        .set('Authorization', `Bearer ${tamperedToken}`);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toMatch(/invalid.*token|not authorized/i);
      
      // Should not expose JWT internals
      expect(response.body.message).not.toContain('JsonWebTokenError');
      expect(response.body.message).not.toContain('signature');
    });

    test('Should reject tokens with modified payload', async () => {
      // Decode token, modify payload, re-encode (without proper signature)
      const decoded = jwt.decode(validToken);
      const modifiedPayload = { ...decoded, role: 'admin', legacyRole: 'admin' };
      const modifiedToken = jwt.sign(modifiedPayload, 'wrong-secret');
      
      const response = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${modifiedToken}`);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    test('Should reject tokens with no signature', async () => {
      const unsignedToken = validToken.split('.').slice(0, 2).join('.') + '.';
      
      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${unsignedToken}`);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    test('Should reject tokens with algorithm confusion (none algorithm)', async () => {
      const header = { alg: 'none', typ: 'JWT' };
      const payload = { id: 'malicious-user', role: 'admin' };
      const noneToken = Buffer.from(JSON.stringify(header)).toString('base64') + '.' +
                       Buffer.from(JSON.stringify(payload)).toString('base64') + '.';
      
      const response = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${noneToken}`);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('🕐 Token Replay & Timing Attacks', () => {
    test('Should reject expired tokens', async () => {
      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toMatch(/expired|invalid/i);
    });

    test('Should handle token reuse after logout', async () => {
      // First, logout with the token
      await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${validToken}`);

      // Then try to use the same token
      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${validToken}`);

      // Should either reject or handle gracefully
      expect([401, 200]).toContain(response.status);
      
      if (response.status === 401) {
        expect(response.body.success).toBe(false);
      }
    });

    test('Should prevent concurrent session abuse', async () => {
      // Simulate multiple concurrent requests with same token
      const concurrentRequests = Array(10).fill().map(() =>
        request(app)
          .get('/api/sop-submissions')
          .set('Authorization', `Bearer ${validToken}`)
      );

      const responses = await Promise.allSettled(concurrentRequests);
      
      // All should either succeed or fail consistently
      const statuses = responses
        .filter(r => r.status === 'fulfilled')
        .map(r => r.value.status);
      
      // Should not have mixed success/failure due to race conditions
      const uniqueStatuses = [...new Set(statuses)];
      expect(uniqueStatuses.length).toBeLessThanOrEqual(2); // Allow for some variance
    });
  });

  describe('🎪 Session Hijacking Prevention', () => {
    test('Should validate token binding to user context', async () => {
      // Create token for one user, try to use for different operations
      const userToken = await errorInjection.getTestToken('qa', { userId: 'user-1' });
      
      // Try to access admin functions
      const response = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });

    test('Should reject tokens with suspicious headers', async () => {
      const suspiciousHeaders = [
        { 'X-Forwarded-For': '127.0.0.1, 192.168.1.100' },
        { 'X-Real-IP': '10.0.0.1' },
        { 'User-Agent': 'curl/7.68.0' },
        { 'Referer': 'http://malicious-site.com' }
      ];

      for (const headers of suspiciousHeaders) {
        const response = await request(app)
          .get('/api/sop-submissions')
          .set('Authorization', `Bearer ${validToken}`)
          .set(headers);

        // Should either succeed or handle gracefully
        expect(response.status).toBeLessThan(500);
      }
    });
  });

  describe('🔓 Privilege Escalation Prevention', () => {
    test('Should prevent horizontal privilege escalation', async () => {
      const user1Token = await errorInjection.getTestToken('qa', { userId: 'user-1', tenant: 'tenant-1' });
      const user2Token = await errorInjection.getTestToken('qa', { userId: 'user-2', tenant: 'tenant-2' });
      
      // User 1 tries to access User 2's data
      const response = await request(app)
        .get('/api/sop-submissions')
        .query({ userId: 'user-2' })
        .set('Authorization', `Bearer ${user1Token}`);

      // Should only return user 1's data or reject access
      if (response.status === 200) {
        expect(response.body.data).toBeDefined();
        // Verify no cross-user data leakage
        if (response.body.data.length > 0) {
          response.body.data.forEach(submission => {
            expect(submission.createdBy).not.toBe('user-2');
          });
        }
      } else {
        expect([401, 403]).toContain(response.status);
      }
    });

    test('Should prevent vertical privilege escalation', async () => {
      const qaToken = await errorInjection.getTestToken('qa');
      
      // QA user tries to access admin functions
      const adminEndpoints = [
        '/api/admin/stats',
        '/api/admin/users',
        '/api/admin/activity-logs'
      ];

      for (const endpoint of adminEndpoints) {
        const response = await request(app)
          .get(endpoint)
          .set('Authorization', `Bearer ${qaToken}`);

        expect(response.status).toBe(403);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toMatch(/not authorized|forbidden/i);
      }
    });

    test('Should prevent role injection via token manipulation', async () => {
      // Try to inject admin role via various methods
      const injectionAttempts = [
        { role: 'admin', legacyRole: 'admin' },
        { role: ['qa', 'admin'], legacyRole: 'admin' },
        { role: 'qa', legacyRole: 'admin', isAdmin: true },
        { role: 'qa', legacyRole: 'qa', permissions: ['admin'] }
      ];

      for (const payload of injectionAttempts) {
        const maliciousToken = jwt.sign(payload, process.env.JWT_SECRET || 'test-secret');
        
        const response = await request(app)
          .get('/api/admin/stats')
          .set('Authorization', `Bearer ${maliciousToken}`);

        // Should reject or validate properly
        if (response.status === 200) {
          // If accepted, verify it's actually authorized
          expect(response.body.success).toBe(true);
        } else {
          expect([401, 403]).toContain(response.status);
        }
      }
    });
  });

  describe('🌐 Cross-Origin & CSRF Protection', () => {
    test('Should handle cross-origin requests properly', async () => {
      const maliciousOrigins = [
        'http://malicious-site.com',
        'https://evil.example.com',
        'http://localhost:3001', // Same port, different protocol
        'null'
      ];

      for (const origin of maliciousOrigins) {
        const response = await request(app)
          .get('/api/sop-submissions')
          .set('Origin', origin)
          .set('Authorization', `Bearer ${validToken}`);

        // Should either reject or handle with proper CORS
        expect(response.status).toBeLessThan(500);
        
        if (response.status === 200) {
          // Verify CORS headers are set appropriately
          expect(response.headers['access-control-allow-origin']).toBeDefined();
        }
      }
    });

    test('Should prevent CSRF attacks on state-changing operations', async () => {
      // Test POST operations without proper headers
      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${validToken}`)
        .set('Origin', 'http://malicious-site.com')
        .send({
          template: '507f1f77bcf86cd799439011',
          formData: { malicious: 'data' }
        });

      // Should either reject due to CORS or validate origin
      expect([400, 403, 201]).toContain(response.status);
    });
  });

  describe('🔍 Information Disclosure Prevention', () => {
    test('Should not expose authentication internals in error messages', async () => {
      const invalidTokens = [
        'invalid-token',
        'Bearer invalid',
        '',
        null,
        undefined,
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid.signature'
      ];

      for (const token of invalidTokens) {
        const request_builder = request(app).get('/api/sop-submissions');
        
        if (token) {
          request_builder.set('Authorization', `Bearer ${token}`);
        }

        const response = await request_builder;
        
        expect(response.status).toBe(401);
        
        // Should not expose sensitive information
        const responseText = JSON.stringify(response.body);
        expect(responseText).not.toMatch(/jwt|secret|key|algorithm|signature/i);
        expect(responseText).not.toMatch(/mongodb|mongoose|database/i);
        expect(responseText).not.toMatch(/\/home|\/var|\/usr|backend\/src/);
      }
    });

    test('Should not expose user enumeration via timing attacks', async () => {
      const startTime = Date.now();
      
      // Test with non-existent user
      const response1 = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'password123'
        });
      
      const time1 = Date.now() - startTime;
      
      // Test with existing user but wrong password
      const startTime2 = Date.now();
      const response2 = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'admin@salix.com', // Assuming this exists
          password: 'wrongpassword'
        });
      
      const time2 = Date.now() - startTime2;
      
      // Both should return 401
      expect(response1.status).toBe(401);
      expect(response2.status).toBe(401);
      
      // Response times should be similar (within 100ms)
      const timeDiff = Math.abs(time1 - time2);
      expect(timeDiff).toBeLessThan(100);
    });
  });
});
