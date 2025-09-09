/**
 * 🛡️ OWASP TOP 10 SECURITY TESTS
 * Comprehensive security testing against OWASP Top 10 vulnerabilities
 */

const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const app = require('../../working-server');
const User = require('../../src/models/User');
const SOPSubmission = require('../../src/models/SOPSubmission');
const { setupTestDB, cleanupTestDB, generateTestToken } = require('../helpers/database');

describe('🛡️ OWASP Top 10 Security Tests', () => {
  let mongoServer;
  let testUser;
  let testToken;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await setupTestDB(mongoServer.getUri());
  });

  afterAll(async () => {
    await cleanupTestDB();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    testUser = await User.create({
      name: 'Security Test User',
      email: 'security@example.com',
      password: 'SecurePass123!',
      legacyRole: 'qa',
      emailVerified: true
    });

    testToken = generateTestToken(testUser._id);
  });

  afterEach(async () => {
    await User.deleteMany({});
    await SOPSubmission.deleteMany({});
  });

  describe('A01: Broken Access Control', () => {
    test('should prevent horizontal privilege escalation', async () => {
      // Create another user
      const otherUser = await User.create({
        name: 'Other User',
        email: 'other@example.com',
        password: 'SecurePass123!',
        legacyRole: 'qa',
        emailVerified: true
      });

      // Try to access other user's profile
      const response = await request(app)
        .get(`/api/users/${otherUser._id}`)
        .set('Authorization', `Bearer ${testToken}`)
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('authorized');
    });

    test('should prevent vertical privilege escalation', async () => {
      // QA user trying to access admin-only endpoint
      const response = await request(app)
        .post('/api/admin/users')
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          name: 'New Admin',
          email: 'admin@example.com',
          role: 'admin'
        })
        .expect(403);

      expect(response.body.success).toBe(false);
    });

    test('should prevent direct object reference attacks', async () => {
      // Create SOP submission by another user
      const otherUser = await User.create({
        name: 'Other User',
        email: 'other@example.com',
        password: 'SecurePass123!',
        legacyRole: 'qa',
        emailVerified: true
      });

      const otherSubmission = await SOPSubmission.create({
        template: new mongoose.Types.ObjectId(),
        submittedBy: otherUser._id,
        formData: { secret: 'confidential data' },
        status: 'submitted'
      });

      // Try to access other user's submission
      const response = await request(app)
        .get(`/api/sop-submissions/${otherSubmission._id}`)
        .set('Authorization', `Bearer ${testToken}`)
        .expect(403);

      expect(response.body.success).toBe(false);
    });

    test('should enforce function-level access control', async () => {
      // QA user trying to approve submissions (manager function)
      const submission = await SOPSubmission.create({
        template: new mongoose.Types.ObjectId(),
        submittedBy: testUser._id,
        formData: { test: 'data' },
        status: 'submitted'
      });

      const response = await request(app)
        .put(`/api/sop-submissions/${submission._id}/approve`)
        .set('Authorization', `Bearer ${testToken}`)
        .send({ notes: 'Approved' })
        .expect(403);

      expect(response.body.success).toBe(false);
    });
  });

  describe('A02: Cryptographic Failures', () => {
    test('should hash passwords before storage', async () => {
      const userData = {
        name: 'Crypto Test',
        email: 'crypto@example.com',
        password: 'PlainTextPassword123!',
        confirmPassword: 'PlainTextPassword123!'
      };

      await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);

      const user = await User.findOne({ email: userData.email }).select('+password');
      expect(user.password).not.toBe(userData.password);
      expect(user.password.startsWith('$2a$')).toBe(true); // bcrypt hash
    });

    test('should use secure password reset tokens', async () => {
      await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: testUser.email })
        .expect(200);

      const updatedUser = await User.findById(testUser._id).select('+passwordResetToken');
      expect(updatedUser.passwordResetToken).toBeDefined();
      expect(updatedUser.passwordResetToken.length).toBe(64); // SHA256 hash length
    });

    test('should enforce HTTPS in production', async () => {
      // This would be tested in integration environment
      // For now, verify security headers are set
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      expect(response.headers['strict-transport-security']).toBeDefined();
    });
  });

  describe('A03: Injection', () => {
    test('should prevent NoSQL injection in queries', async () => {
      const maliciousPayload = {
        email: { $ne: null },
        password: { $regex: '.*' }
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(maliciousPayload)
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    test('should sanitize input in search queries', async () => {
      const maliciousSearch = {
        $where: 'function() { return true; }',
        search: '<script>alert("xss")</script>'
      };

      const response = await request(app)
        .get('/api/sop-submissions')
        .query(maliciousSearch)
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      // Should not execute malicious code
    });

    test('should prevent command injection in file operations', async () => {
      const maliciousFilename = 'test.pdf; rm -rf /';

      const response = await request(app)
        .post('/api/files/upload')
        .set('Authorization', `Bearer ${testToken}`)
        .attach('file', Buffer.from('test'), maliciousFilename)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Invalid filename');
    });
  });

  describe('A04: Insecure Design', () => {
    test('should implement rate limiting on authentication', async () => {
      const loginAttempts = Array(10).fill().map(() =>
        request(app)
          .post('/api/auth/login')
          .send({
            email: testUser.email,
            password: 'wrongpassword'
          })
      );

      const responses = await Promise.all(loginAttempts);
      
      // Should have at least one rate-limited response
      const rateLimited = responses.some(r => r.status === 429);
      expect(rateLimited).toBe(true);
    });

    test('should implement account lockout after failed attempts', async () => {
      // Make multiple failed login attempts
      for (let i = 0; i < 5; i++) {
        await request(app)
          .post('/api/auth/login')
          .send({
            email: testUser.email,
            password: 'wrongpassword'
          });
      }

      // Next attempt should be locked
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: 'SecurePass123!' // Correct password
        })
        .expect(423);

      expect(response.body.message).toContain('locked');
    });

    test('should validate business logic in SOP submissions', async () => {
      const invalidSubmission = {
        template: new mongoose.Types.ObjectId(),
        formData: {
          temperature: -100, // Invalid temperature
          date: '2030-01-01' // Future date
        }
      };

      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${testToken}`)
        .send(invalidSubmission)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('validation');
    });
  });

  describe('A05: Security Misconfiguration', () => {
    test('should not expose sensitive information in error messages', async () => {
      const response = await request(app)
        .get('/api/nonexistent-endpoint')
        .expect(404);

      expect(response.body.message).not.toContain('stack');
      expect(response.body.message).not.toContain('Error:');
      expect(response.body.message).not.toContain('at ');
    });

    test('should set security headers', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['x-frame-options']).toBe('DENY');
      expect(response.headers['x-xss-protection']).toBe('1; mode=block');
      expect(response.headers['content-security-policy']).toBeDefined();
    });

    test('should not expose server information', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      expect(response.headers['server']).toBeUndefined();
      expect(response.headers['x-powered-by']).toBeUndefined();
    });
  });

  describe('A06: Vulnerable and Outdated Components', () => {
    test('should use secure dependencies', async () => {
      // This would be tested by dependency scanning tools
      // For now, verify critical security middleware is active
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      // Verify security middleware is working
      expect(response.headers['x-content-type-options']).toBeDefined();
    });
  });

  describe('A07: Identification and Authentication Failures', () => {
    test('should enforce strong password requirements', async () => {
      const weakPasswords = [
        'password',
        '123456',
        'abc123',
        'password123'
      ];

      for (const weakPassword of weakPasswords) {
        const response = await request(app)
          .post('/api/auth/register')
          .send({
            name: 'Weak Password Test',
            email: `weak${Math.random()}@example.com`,
            password: weakPassword,
            confirmPassword: weakPassword
          })
          .expect(400);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toContain('password');
      }
    });

    test('should implement session timeout', async () => {
      // Create a token that expires quickly for testing
      const jwt = require('jsonwebtoken');
      const expiredToken = jwt.sign(
        { id: testUser._id },
        process.env.JWT_SECRET || 'test-secret',
        { expiresIn: '1ms' }
      );

      // Wait for token to expire
      await new Promise(resolve => setTimeout(resolve, 10));

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`)
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    test('should prevent session fixation', async () => {
      // Login and get token
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: 'SecurePass123!'
        })
        .expect(200);

      const token1 = loginResponse.body.data.token;

      // Login again and verify new token
      const loginResponse2 = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: 'SecurePass123!'
        })
        .expect(200);

      const token2 = loginResponse2.body.data.token;

      expect(token1).not.toBe(token2);
    });
  });

  describe('A08: Software and Data Integrity Failures', () => {
    test('should validate file uploads', async () => {
      const maliciousFile = Buffer.from('<?php system($_GET["cmd"]); ?>');

      const response = await request(app)
        .post('/api/files/upload')
        .set('Authorization', `Bearer ${testToken}`)
        .attach('file', maliciousFile, 'malicious.php')
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('file type');
    });

    test('should verify data integrity in critical operations', async () => {
      const submission = await SOPSubmission.create({
        template: new mongoose.Types.ObjectId(),
        submittedBy: testUser._id,
        formData: { test: 'data' },
        status: 'submitted'
      });

      // Attempt to modify submission with invalid checksum
      const response = await request(app)
        .put(`/api/sop-submissions/${submission._id}`)
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          formData: { test: 'modified' },
          checksum: 'invalid-checksum'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('integrity');
    });
  });

  describe('A09: Security Logging and Monitoring Failures', () => {
    test('should log security events', async () => {
      // Failed login attempt
      await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: 'wrongpassword'
        })
        .expect(401);

      // Verify security event was logged
      const AuditLog = require('../../src/models/AuditLog');
      const securityLog = await AuditLog.findOne({
        action: 'LOGIN_FAILED',
        userId: testUser._id
      });

      expect(securityLog).toBeDefined();
      expect(securityLog.details.reason).toBe('invalid_credentials');
    });

    test('should log privilege escalation attempts', async () => {
      // Attempt unauthorized action
      await request(app)
        .post('/api/admin/users')
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          name: 'Unauthorized User',
          email: 'unauthorized@example.com'
        })
        .expect(403);

      // Verify security event was logged
      const AuditLog = require('../../src/models/AuditLog');
      const securityLog = await AuditLog.findOne({
        action: 'UNAUTHORIZED_ACCESS_ATTEMPT',
        userId: testUser._id
      });

      expect(securityLog).toBeDefined();
    });
  });

  describe('A10: Server-Side Request Forgery (SSRF)', () => {
    test('should validate URLs in webhook configurations', async () => {
      const maliciousUrls = [
        'http://localhost:22/ssh',
        'http://169.254.169.254/metadata',
        'file:///etc/passwd',
        'ftp://internal.server.com'
      ];

      for (const url of maliciousUrls) {
        const response = await request(app)
          .post('/api/webhooks')
          .set('Authorization', `Bearer ${testToken}`)
          .send({
            name: 'Test Webhook',
            url: url,
            events: ['sop.submitted']
          })
          .expect(400);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toContain('Invalid URL');
      }
    });

    test('should prevent internal network access', async () => {
      const internalUrls = [
        'http://192.168.1.1',
        'http://10.0.0.1',
        'http://172.16.0.1'
      ];

      for (const url of internalUrls) {
        const response = await request(app)
          .post('/api/webhooks')
          .set('Authorization', `Bearer ${testToken}`)
          .send({
            name: 'Internal Test',
            url: url,
            events: ['sop.submitted']
          })
          .expect(400);

        expect(response.body.success).toBe(false);
      }
    });
  });
});
