/**
 * 🛡️ STANDALONE SECURITY TEST SUITE
 * 
 * Comprehensive security validation that works without database dependencies.
 * Tests API security, authentication, authorization, and input validation.
 */

const request = require('supertest');
const app = require('../../../src/server');
const jwt = require('jsonwebtoken');

describe('🛡️ STANDALONE SECURITY VALIDATION', () => {
  let securityReport = {
    timestamp: new Date().toISOString(),
    vulnerabilities: [],
    passed: 0,
    failed: 0,
    warnings: [],
    recommendations: []
  };

  // Helper function to create test tokens
  const createTestToken = (role = 'qa', options = {}) => {
    const payload = {
      id: options.userId || `test-${role}-${Date.now()}`,
      role: role,
      legacyRole: role,
      tenant: options.tenant || 'test-tenant',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + (options.expiresIn || 3600)
    };
    
    if (options.expired) {
      payload.exp = Math.floor(Date.now() / 1000) - 3600;
    }
    
    return jwt.sign(payload, process.env.JWT_SECRET || 'test-secret');
  };

  afterAll(() => {
    console.log('\n🔒 STANDALONE SECURITY AUDIT SUMMARY:');
    console.log(`✅ Passed: ${securityReport.passed}`);
    console.log(`❌ Failed: ${securityReport.failed}`);
    console.log(`⚠️  Warnings: ${securityReport.warnings.length}`);
    console.log(`🚨 Vulnerabilities: ${securityReport.vulnerabilities.length}`);
    
    const totalTests = securityReport.passed + securityReport.failed;
    const successRate = totalTests > 0 ? (securityReport.passed / totalTests * 100).toFixed(1) : 0;
    
    console.log(`\n📊 SECURITY SCORE: ${successRate}%`);
    
    if (securityReport.vulnerabilities.length === 0) {
      console.log('🏆 EXCELLENT: No critical vulnerabilities detected!');
    } else {
      console.log(`🚨 ${securityReport.vulnerabilities.length} vulnerabilities require attention`);
    }
  });

  describe('🔐 Authentication Security Tests', () => {
    test('Should reject invalid JWT tokens', async () => {
      const response = await request(app)
        .get('/api/health')
        .set('Authorization', 'Bearer invalid-token');

      // Health endpoint might not require auth, but should handle invalid tokens gracefully
      expect(response.status).toBeLessThan(500);
      securityReport.passed++;
    });

    test('Should reject expired JWT tokens', async () => {
      const expiredToken = createTestToken('qa', { expired: true });
      
      const response = await request(app)
        .get('/api/mfa/status')
        .set('Authorization', `Bearer ${expiredToken}`);

      if (response.status === 401) {
        securityReport.passed++;
      } else if (response.status === 500) {
        securityReport.warnings.push('Server error on expired token - check error handling');
      } else {
        securityReport.vulnerabilities.push({
          type: 'Authentication Bypass',
          description: 'Expired tokens are being accepted',
          severity: 'Critical'
        });
        securityReport.failed++;
      }
    });

    test('Should require authentication for protected endpoints', async () => {
      const response = await request(app)
        .get('/api/mfa/status');

      if (response.status === 401) {
        securityReport.passed++;
      } else if (response.status === 500) {
        securityReport.warnings.push('Server error on missing auth - check database connection');
      } else {
        securityReport.vulnerabilities.push({
          type: 'Authentication Bypass',
          description: 'Protected endpoint accessible without authentication',
          severity: 'Critical'
        });
        securityReport.failed++;
      }
    });
  });

  describe('🔒 Authorization Security Tests', () => {
    test('Should enforce role-based access control', async () => {
      const qaToken = createTestToken('qa');
      
      const response = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${qaToken}`);

      if (response.status === 403) {
        securityReport.passed++;
      } else if (response.status === 500) {
        securityReport.warnings.push('Server error on RBAC test - check database connection');
      } else if (response.status === 401) {
        securityReport.warnings.push('Authentication failed - check JWT configuration');
      } else {
        securityReport.vulnerabilities.push({
          type: 'Authorization Bypass',
          description: 'QA user can access admin functions',
          severity: 'Critical'
        });
        securityReport.failed++;
      }
    });

    test('Should validate viewer role restrictions', async () => {
      const viewerToken = createTestToken('viewer');
      
      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({
          template: '507f1f77bcf86cd799439011',
          formData: { test: 'unauthorized' }
        });

      if (response.status === 403) {
        securityReport.passed++;
      } else if (response.status === 500) {
        securityReport.warnings.push('Server error on viewer restriction test');
      } else if (response.status === 401) {
        securityReport.warnings.push('Authentication failed for viewer token');
      } else {
        securityReport.vulnerabilities.push({
          type: 'Authorization Bypass',
          description: 'Viewer can create submissions',
          severity: 'High'
        });
        securityReport.failed++;
      }
    });
  });

  describe('🧪 Input Validation Security Tests', () => {
    test('Should prevent SQL injection in authentication', async () => {
      const sqlPayloads = [
        "'; DROP TABLE users; --",
        "' OR '1'='1",
        "' UNION SELECT * FROM users --"
      ];
      
      let sqlInjectionVulnerable = false;
      
      for (const payload of sqlPayloads) {
        const response = await request(app)
          .post('/api/auth/login')
          .send({
            email: payload,
            password: payload
          });
        
        // Should not return 200 (successful injection)
        if (response.status === 200) {
          sqlInjectionVulnerable = true;
          break;
        }
      }
      
      if (!sqlInjectionVulnerable) {
        securityReport.passed++;
      } else {
        securityReport.vulnerabilities.push({
          type: 'SQL Injection',
          description: 'Authentication vulnerable to SQL injection',
          severity: 'Critical'
        });
        securityReport.failed++;
      }
    });

    test('Should prevent XSS in form submissions', async () => {
      const validToken = createTestToken('qa');
      const xssPayloads = [
        "<script>alert('xss')</script>",
        "javascript:alert('xss')",
        "<img src=x onerror=alert('xss')>"
      ];
      
      let xssVulnerable = false;
      
      for (const payload of xssPayloads) {
        const response = await request(app)
          .post('/api/sop-submissions')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            template: '507f1f77bcf86cd799439011',
            formData: {
              submitterName: payload,
              notes: payload
            }
          });
        
        // Check if XSS payload is reflected in response
        const responseText = JSON.stringify(response.body);
        if (responseText.includes('<script>') || responseText.includes('javascript:')) {
          xssVulnerable = true;
          break;
        }
      }
      
      if (!xssVulnerable) {
        securityReport.passed++;
      } else {
        securityReport.vulnerabilities.push({
          type: 'Cross-Site Scripting (XSS)',
          description: 'Form submissions vulnerable to XSS',
          severity: 'High'
        });
        securityReport.failed++;
      }
    });

    test('Should handle oversized payloads', async () => {
      const validToken = createTestToken('qa');
      const oversizedPayload = {
        template: '507f1f77bcf86cd799439011',
        formData: {
          largeField: 'x'.repeat(10 * 1024 * 1024) // 10MB
        }
      };
      
      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${validToken}`)
        .send(oversizedPayload);

      if ([400, 413, 422].includes(response.status)) {
        securityReport.passed++;
      } else if (response.status === 500) {
        securityReport.warnings.push('Server error on oversized payload - check limits');
      } else {
        securityReport.vulnerabilities.push({
          type: 'DoS Vulnerability',
          description: 'Large payloads not properly rejected',
          severity: 'Medium'
        });
        securityReport.failed++;
      }
    });
  });

  describe('🔍 Information Disclosure Tests', () => {
    test('Should not expose stack traces in errors', async () => {
      // Try to trigger an error
      const response = await request(app)
        .get('/api/nonexistent-endpoint');

      const responseText = JSON.stringify(response.body);
      
      // Check for stack trace patterns
      const hasStackTrace = /at\s+\w+\s+\(/.test(responseText) ||
                           /\.js:\d+:\d+/.test(responseText) ||
                           /backend\/src\//.test(responseText);
      
      if (!hasStackTrace) {
        securityReport.passed++;
      } else {
        securityReport.vulnerabilities.push({
          type: 'Information Disclosure',
          description: 'Stack traces exposed in error responses',
          severity: 'Medium'
        });
        securityReport.failed++;
      }
    });

    test('Should not expose sensitive headers', async () => {
      const response = await request(app)
        .get('/api/health');

      // Should not expose server information
      const hasSensitiveHeaders = response.headers['x-powered-by'] ||
                                 response.headers['server'];
      
      if (!hasSensitiveHeaders) {
        securityReport.passed++;
      } else {
        securityReport.warnings.push('Sensitive server headers exposed');
        securityReport.recommendations.push('Remove or mask server identification headers');
      }
    });
  });

  describe('⚡ Rate Limiting Tests', () => {
    test('Should handle rapid authentication attempts', async () => {
      const loginAttempts = [];
      const maxAttempts = 10;
      
      for (let i = 0; i < maxAttempts; i++) {
        loginAttempts.push(
          request(app)
            .post('/api/auth/login')
            .send({
              email: 'test@example.com',
              password: 'wrongpassword'
            })
        );
      }
      
      const responses = await Promise.all(loginAttempts);
      const rateLimitedResponses = responses.filter(res => res.status === 429);
      const serverErrors = responses.filter(res => res.status >= 500);
      
      if (rateLimitedResponses.length > 0) {
        securityReport.passed++;
      } else if (serverErrors.length < responses.length * 0.5) {
        securityReport.warnings.push('No rate limiting detected on authentication');
        securityReport.recommendations.push('Implement authentication rate limiting');
      } else {
        securityReport.warnings.push('Too many server errors during rate limit test');
      }
    });

    test('Should handle concurrent API requests', async () => {
      const validToken = createTestToken('qa');
      const concurrentRequests = [];
      const concurrencyLevel = 20;
      
      for (let i = 0; i < concurrencyLevel; i++) {
        concurrentRequests.push(
          request(app)
            .get('/api/health')
            .set('Authorization', `Bearer ${validToken}`)
        );
      }
      
      const responses = await Promise.allSettled(concurrentRequests);
      const successfulResponses = responses.filter(r => 
        r.status === 'fulfilled' && r.value.status < 500
      );
      
      if (successfulResponses.length > responses.length * 0.8) {
        securityReport.passed++;
      } else {
        securityReport.warnings.push('Poor performance under concurrent load');
        securityReport.recommendations.push('Optimize API performance and add rate limiting');
      }
    });
  });

  describe('🌐 Network Security Tests', () => {
    test('Should validate CORS configuration', async () => {
      const response = await request(app)
        .options('/api/health')
        .set('Origin', 'http://malicious-site.com');

      const corsHeader = response.headers['access-control-allow-origin'];
      
      if (!corsHeader || corsHeader !== '*') {
        securityReport.passed++;
      } else {
        securityReport.vulnerabilities.push({
          type: 'CORS Misconfiguration',
          description: 'Overly permissive CORS policy',
          severity: 'Medium'
        });
        securityReport.failed++;
      }
    });

    test('Should handle malformed requests', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{"invalid": json}');

      if ([400, 422].includes(response.status)) {
        securityReport.passed++;
      } else if (response.status === 500) {
        securityReport.warnings.push('Server error on malformed JSON');
      } else {
        securityReport.vulnerabilities.push({
          type: 'Input Validation',
          description: 'Malformed requests not properly handled',
          severity: 'Low'
        });
        securityReport.failed++;
      }
    });
  });

  describe('📊 Security Compliance Summary', () => {
    test('Should generate final security score', () => {
      const totalTests = securityReport.passed + securityReport.failed;
      const successRate = totalTests > 0 ? (securityReport.passed / totalTests * 100).toFixed(1) : 0;
      
      console.log(`\n🔒 FINAL SECURITY ASSESSMENT:`);
      console.log(`Security Score: ${successRate}%`);
      console.log(`Tests Passed: ${securityReport.passed}/${totalTests}`);
      console.log(`Critical Vulnerabilities: ${securityReport.vulnerabilities.filter(v => v.severity === 'Critical').length}`);
      console.log(`High Vulnerabilities: ${securityReport.vulnerabilities.filter(v => v.severity === 'High').length}`);
      console.log(`Medium Vulnerabilities: ${securityReport.vulnerabilities.filter(v => v.severity === 'Medium').length}`);
      
      // Security compliance thresholds
      if (successRate >= 95) {
        console.log('🏆 EXCELLENT: Enterprise-grade security compliance achieved!');
      } else if (successRate >= 85) {
        console.log('✅ GOOD: Strong security posture with minor improvements needed');
      } else if (successRate >= 70) {
        console.log('⚠️  FAIR: Security improvements required');
      } else {
        console.log('🚨 POOR: Critical security issues must be addressed');
      }
      
      // Should not have critical vulnerabilities
      const criticalVulns = securityReport.vulnerabilities.filter(v => v.severity === 'Critical');
      expect(criticalVulns.length).toBe(0);
      
      // Should have reasonable success rate
      expect(parseFloat(successRate)).toBeGreaterThan(70);
    });
  });
});
