/**
 * 🔍 INFORMATION DISCLOSURE PREVENTION TESTS
 * 
 * Comprehensive testing for information disclosure vulnerabilities.
 * Tests error message sanitization, stack trace exposure, database schema leakage, and internal system information.
 */

const request = require('supertest');
const app = require('../../../src/app');
const errorInjection = require('../../utils/errorInjection');
const { setupTestDB, cleanupTestDB } = require('../../helpers/db');

describe('🔍 SECURITY: Information Disclosure Prevention', () => {
  let validToken, adminToken;

  beforeAll(async () => {
    await setupTestDB();
    
    validToken = await errorInjection.getTestToken('qa');
    adminToken = await errorInjection.getTestToken('admin');
  });

  afterAll(async () => {
    await cleanupTestDB();
  });

  describe('🚫 Stack Trace Exposure Prevention', () => {
    test('Should not expose stack traces in 500 errors', async () => {
      // Force a server error by simulating database failure
      await errorInjection.simulateDbFailure();

      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${validToken}`);

      if (response.status === 500) {
        const responseText = JSON.stringify(response.body);
        
        // Should not contain stack trace patterns
        expect(responseText).not.toMatch(/at\s+\w+\s+\(/); // Stack trace pattern
        expect(responseText).not.toMatch(/Error:\s+.*\n\s+at/); // Multi-line stack trace
        expect(responseText).not.toMatch(/\.js:\d+:\d+/); // File:line:column
        expect(responseText).not.toMatch(/backend\/src\//); // Internal file paths
        
        // Should not expose specific error properties
        expect(response.body).not.toHaveProperty('stack');
        expect(response.body).not.toHaveProperty('error.stack');
        expect(response.body).not.toHaveProperty('trace');
      }

      await errorInjection.restoreDb();
    });

    test('Should not expose stack traces in validation errors', async () => {
      // Send malformed data to trigger validation errors
      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          template: 'invalid-object-id',
          formData: null
        });

      expect(response.status).toBe(400);
      
      const responseText = JSON.stringify(response.body);
      expect(responseText).not.toMatch(/at\s+\w+\s+\(/);
      expect(responseText).not.toMatch(/ValidationError/);
      expect(responseText).not.toMatch(/CastError/);
    });

    test('Should not expose stack traces in authentication errors', async () => {
      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', 'Bearer invalid-token-format');

      expect(response.status).toBe(401);
      
      const responseText = JSON.stringify(response.body);
      expect(responseText).not.toMatch(/JsonWebTokenError/);
      expect(responseText).not.toMatch(/TokenExpiredError/);
      expect(responseText).not.toMatch(/at\s+\w+\s+\(/);
    });
  });

  describe('🗄️ Database Information Disclosure Prevention', () => {
    test('Should not expose database connection details', async () => {
      await errorInjection.simulateDbFailure();

      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${validToken}`);

      if (response.status === 500) {
        const responseText = JSON.stringify(response.body);
        
        // Should not expose database connection information
        expect(responseText).not.toMatch(/mongodb|mongoose/i);
        expect(responseText).not.toMatch(/localhost|127\.0\.0\.1/);
        expect(responseText).not.toMatch(/connection|database/i);
        expect(responseText).not.toMatch(/port.*27017|port.*5432/);
        expect(responseText).not.toMatch(/username|password|auth/i);
        expect(responseText).not.toMatch(/cluster.*mongodb\.net/);
      }

      await errorInjection.restoreDb();
    });

    test('Should not expose database schema information', async () => {
      // Try to trigger schema-related errors
      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          template: '507f1f77bcf86cd799439011',
          formData: {
            invalidField: 'should-not-expose-schema',
            _id: 'should-not-allow-id-override',
            __v: 'should-not-allow-version-override'
          }
        });

      const responseText = JSON.stringify(response.body);
      
      // Should not expose Mongoose schema details
      expect(responseText).not.toMatch(/Schema|SchemaType/);
      expect(responseText).not.toMatch(/ValidationError.*Path/);
      expect(responseText).not.toMatch(/Cast to ObjectId failed/);
      expect(responseText).not.toMatch(/E11000.*duplicate key/);
    });

    test('Should not expose collection names or structure', async () => {
      // Try to access non-existent resources
      const response = await request(app)
        .get('/api/sop-submissions/invalid-id-format')
        .set('Authorization', `Bearer ${validToken}`);

      expect([400, 404]).toContain(response.status);
      
      const responseText = JSON.stringify(response.body);
      expect(responseText).not.toMatch(/collection|sopsubmissions|users|templates/i);
      expect(responseText).not.toMatch(/find|findOne|aggregate/);
    });
  });

  describe('📁 Internal File Path Disclosure Prevention', () => {
    test('Should not expose internal file paths in errors', async () => {
      // Force various types of errors
      const errorEndpoints = [
        '/api/nonexistent-endpoint',
        '/api/sop-submissions/invalid-id',
        '/api/admin/invalid-function'
      ];

      for (const endpoint of errorEndpoints) {
        const response = await request(app)
          .get(endpoint)
          .set('Authorization', `Bearer ${validToken}`);

        const responseText = JSON.stringify(response.body);
        
        // Should not expose internal file paths
        expect(responseText).not.toMatch(/\/home|\/var|\/usr|\/opt/);
        expect(responseText).not.toMatch(/C:\\|D:\\|E:\\/);
        expect(responseText).not.toMatch(/backend\/src|frontend\/src/);
        expect(responseText).not.toMatch(/node_modules/);
        expect(responseText).not.toMatch(/\.js:\d+|\\.ts:\d+/);
      }
    });

    test('Should not expose environment variables', async () => {
      await errorInjection.simulateDbFailure();

      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${validToken}`);

      const responseText = JSON.stringify(response.body);
      
      // Should not expose environment variables
      expect(responseText).not.toMatch(/NODE_ENV|PORT|JWT_SECRET/);
      expect(responseText).not.toMatch(/MONGODB_URI|DATABASE_URL/);
      expect(responseText).not.toMatch(/API_KEY|SECRET_KEY/);
      expect(responseText).not.toMatch(/process\.env/);

      await errorInjection.restoreDb();
    });
  });

  describe('🔐 Sensitive Data Exposure Prevention', () => {
    test('Should not expose passwords in user data', async () => {
      const response = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${adminToken}`);

      if (response.status === 200) {
        expect(response.body.data).toBeDefined();
        
        if (Array.isArray(response.body.data)) {
          response.body.data.forEach(user => {
            expect(user).not.toHaveProperty('password');
            expect(user).not.toHaveProperty('passwordHash');
            expect(user).not.toHaveProperty('hash');
            expect(user).not.toHaveProperty('salt');
          });
        }
      }
    });

    test('Should not expose JWT secrets or tokens', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'wrongpassword'
        });

      expect(response.status).toBe(401);
      
      const responseText = JSON.stringify(response.body);
      expect(responseText).not.toMatch(/jwt.*secret|secret.*jwt/i);
      expect(responseText).not.toMatch(/eyJ[A-Za-z0-9-_]+\./); // JWT pattern
      expect(responseText).not.toMatch(/bearer.*token/i);
    });

    test('Should not expose API keys or secrets', async () => {
      // Try to trigger errors that might expose configuration
      const response = await request(app)
        .get('/api/health')
        .set('X-API-Key', 'invalid-key');

      const responseText = JSON.stringify(response.body);
      expect(responseText).not.toMatch(/api.*key|key.*api/i);
      expect(responseText).not.toMatch(/secret|private.*key/i);
      expect(responseText).not.toMatch(/config|configuration/i);
    });

    test('Should not expose MFA secrets', async () => {
      const response = await request(app)
        .post('/api/mfa/initialize')
        .set('Authorization', `Bearer ${validToken}`);

      if (response.status === 200) {
        expect(response.body.data).toBeDefined();
        
        // Should provide QR code but not expose raw secret
        if (response.body.data.secret) {
          expect(response.body.data.secret).toMatch(/^[A-Z2-7]{32}$/); // Base32 format
        }
        
        // Should not expose internal MFA implementation details
        const responseText = JSON.stringify(response.body);
        expect(responseText).not.toMatch(/speakeasy|otpauth|totp.*secret/i);
      }
    });
  });

  describe('🌐 Network & Infrastructure Information', () => {
    test('Should not expose server information', async () => {
      const response = await request(app)
        .get('/api/health');

      // Should not expose server details in headers
      expect(response.headers).not.toHaveProperty('x-powered-by');
      expect(response.headers).not.toHaveProperty('server');
      
      // Should not expose internal server information
      if (response.status === 200) {
        const responseText = JSON.stringify(response.body);
        expect(responseText).not.toMatch(/express|node\.js|nginx|apache/i);
        expect(responseText).not.toMatch(/version.*\d+\.\d+\.\d+/);
      }
    });

    test('Should not expose internal network topology', async () => {
      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${validToken}`)
        .set('X-Forwarded-For', '192.168.1.100')
        .set('X-Real-IP', '10.0.0.1');

      const responseText = JSON.stringify(response.body);
      
      // Should not echo back internal IP addresses
      expect(responseText).not.toMatch(/192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\./);
      expect(responseText).not.toMatch(/localhost|127\.0\.0\.1/);
    });

    test('Should not expose load balancer or proxy information', async () => {
      const response = await request(app)
        .get('/api/health')
        .set('X-Forwarded-Proto', 'https')
        .set('X-Forwarded-Host', 'internal.example.com')
        .set('X-Load-Balancer', 'nginx-1.2.3');

      // Should not reflect proxy headers in response
      expect(response.headers).not.toHaveProperty('x-forwarded-proto');
      expect(response.headers).not.toHaveProperty('x-forwarded-host');
      expect(response.headers).not.toHaveProperty('x-load-balancer');
    });
  });

  describe('🕵️ User Enumeration Prevention', () => {
    test('Should not allow user enumeration via login timing', async () => {
      const startTime1 = Date.now();
      
      // Test with non-existent user
      const response1 = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'password123'
        });
      
      const time1 = Date.now() - startTime1;
      
      const startTime2 = Date.now();
      
      // Test with potentially existing user
      const response2 = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'admin@salix.com',
          password: 'wrongpassword'
        });
      
      const time2 = Date.now() - startTime2;
      
      // Both should return 401
      expect(response1.status).toBe(401);
      expect(response2.status).toBe(401);
      
      // Response times should be similar (within 200ms)
      const timeDiff = Math.abs(time1 - time2);
      expect(timeDiff).toBeLessThan(200);
      
      // Error messages should be generic
      expect(response1.body.message).toBe(response2.body.message);
    });

    test('Should not allow user enumeration via registration', async () => {
      // Try to register with potentially existing email
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: 'admin@salix.com', // Potentially existing
          password: 'ValidPass123!',
          legacyRole: 'qa'
        });

      // Should not reveal if email already exists
      if (response.status === 400) {
        expect(response.body.message).not.toMatch(/already exists|taken|registered/i);
        expect(response.body.message).toMatch(/invalid|error/i);
      }
    });

    test('Should not expose user existence via password reset', async () => {
      // Test password reset with non-existent email
      const response1 = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'nonexistent@example.com' });

      // Test password reset with potentially existing email
      const response2 = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'admin@salix.com' });

      // Both should return same response
      expect(response1.status).toBe(response2.status);
      
      if (response1.body.message && response2.body.message) {
        expect(response1.body.message).toBe(response2.body.message);
      }
    });
  });

  describe('📊 Debug Information Exposure', () => {
    test('Should not expose debug information in production', async () => {
      // Force an error and check for debug info
      await errorInjection.simulateDbFailure();

      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${validToken}`);

      const responseText = JSON.stringify(response.body);
      
      // Should not expose debug information
      expect(responseText).not.toMatch(/debug|trace|verbose/i);
      expect(responseText).not.toMatch(/console\.log|console\.error/);
      expect(responseText).not.toMatch(/development|dev.*mode/i);

      await errorInjection.restoreDb();
    });

    test('Should not expose request/response debugging', async () => {
      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${validToken}`)
        .set('X-Debug', 'true')
        .send({
          template: '507f1f77bcf86cd799439011',
          formData: { test: 'debug-test' }
        });

      const responseText = JSON.stringify(response.body);
      
      // Should not expose request debugging
      expect(responseText).not.toMatch(/req\.body|req\.headers|req\.params/);
      expect(responseText).not.toMatch(/request.*object|response.*object/);
    });
  });
});
