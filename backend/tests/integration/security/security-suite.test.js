/**
 * 🛡️ COMPREHENSIVE SECURITY TEST SUITE
 * 
 * Master security test suite that orchestrates all security tests
 * and provides comprehensive security validation for the Salix SOP System.
 */

const request = require('supertest');
const app = require('../../../src/app');
const errorInjection = require('../../utils/errorInjection');
const { setupTestDB, cleanupTestDB } = require('../../helpers/db');

describe('🛡️ COMPREHENSIVE SECURITY VALIDATION SUITE', () => {
  let securityReport = {
    timestamp: new Date().toISOString(),
    vulnerabilities: [],
    passed: 0,
    failed: 0,
    warnings: [],
    recommendations: []
  };

  beforeAll(async () => {
    await setupTestDB();
    console.log('🔒 Starting Comprehensive Security Validation...\n');
  });

  afterAll(async () => {
    await cleanupTestDB();
    console.log('\n📊 SECURITY AUDIT SUMMARY:');
    console.log(`✅ Passed: ${securityReport.passed}`);
    console.log(`❌ Failed: ${securityReport.failed}`);
    console.log(`⚠️  Warnings: ${securityReport.warnings.length}`);
    console.log(`🚨 Vulnerabilities: ${securityReport.vulnerabilities.length}`);
    
    if (securityReport.vulnerabilities.length > 0) {
      console.log('\n🚨 CRITICAL VULNERABILITIES FOUND:');
      securityReport.vulnerabilities.forEach((vuln, index) => {
        console.log(`${index + 1}. ${vuln.type}: ${vuln.description}`);
      });
    }
    
    if (securityReport.recommendations.length > 0) {
      console.log('\n💡 SECURITY RECOMMENDATIONS:');
      securityReport.recommendations.forEach((rec, index) => {
        console.log(`${index + 1}. ${rec}`);
      });
    }
  });

  describe('🔐 Authentication Security Validation', () => {
    test('Should validate JWT token security', async () => {
      const validToken = await errorInjection.getTestToken('qa');
      
      // Test 1: Valid token should work
      const validResponse = await request(app)
        .get('/api/mfa/status')
        .set('Authorization', `Bearer ${validToken}`);
      
      if (validResponse.status === 200) {
        securityReport.passed++;
      } else if (validResponse.status === 401) {
        securityReport.warnings.push('Valid token rejected - check JWT configuration');
      }
      
      // Test 2: Invalid token should be rejected
      const invalidResponse = await request(app)
        .get('/api/mfa/status')
        .set('Authorization', 'Bearer invalid-token');
      
      if (invalidResponse.status === 401) {
        securityReport.passed++;
      } else {
        securityReport.vulnerabilities.push({
          type: 'Authentication Bypass',
          description: 'Invalid tokens are being accepted',
          severity: 'Critical'
        });
        securityReport.failed++;
      }
      
      // Test 3: No token should be rejected
      const noTokenResponse = await request(app)
        .get('/api/mfa/status');
      
      if (noTokenResponse.status === 401) {
        securityReport.passed++;
      } else {
        securityReport.vulnerabilities.push({
          type: 'Authentication Bypass',
          description: 'Endpoints accessible without authentication',
          severity: 'Critical'
        });
        securityReport.failed++;
      }
    });

    test('Should validate password security requirements', async () => {
      const weakPasswords = [
        '123456',
        'password',
        'admin',
        'test',
        '12345678'
      ];
      
      let weakPasswordsAccepted = 0;
      
      for (const weakPassword of weakPasswords) {
        const response = await request(app)
          .post('/api/auth/register')
          .send({
            name: 'Test User',
            email: `test${Date.now()}@example.com`,
            password: weakPassword,
            legacyRole: 'qa'
          });
        
        if (response.status === 201) {
          weakPasswordsAccepted++;
        }
      }
      
      if (weakPasswordsAccepted === 0) {
        securityReport.passed++;
      } else {
        securityReport.vulnerabilities.push({
          type: 'Weak Password Policy',
          description: `${weakPasswordsAccepted} weak passwords were accepted`,
          severity: 'High'
        });
        securityReport.failed++;
      }
    });
  });

  describe('🔒 Authorization Security Validation', () => {
    test('Should validate role-based access control', async () => {
      const qaToken = await errorInjection.getTestToken('qa');
      const viewerToken = await errorInjection.getTestToken('viewer');
      
      // QA should NOT have admin access
      const qaAdminResponse = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${qaToken}`);
      
      if (qaAdminResponse.status === 403) {
        securityReport.passed++;
      } else {
        securityReport.vulnerabilities.push({
          type: 'Privilege Escalation',
          description: 'QA user can access admin functions',
          severity: 'Critical'
        });
        securityReport.failed++;
      }
      
      // Viewer should NOT be able to create submissions
      const viewerCreateResponse = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({
          template: '507f1f77bcf86cd799439011',
          formData: { test: 'unauthorized' }
        });
      
      if (viewerCreateResponse.status === 403) {
        securityReport.passed++;
      } else {
        securityReport.vulnerabilities.push({
          type: 'Authorization Bypass',
          description: 'Viewer can create submissions',
          severity: 'High'
        });
        securityReport.failed++;
      }
    });

    test('Should validate cross-tenant isolation', async () => {
      const tenant1Token = await errorInjection.getTestToken('admin', { tenant: 'tenant-1' });
      const tenant2Token = await errorInjection.getTestToken('admin', { tenant: 'tenant-2' });
      
      // Admin from tenant-2 should not access tenant-1 data
      const crossTenantResponse = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${tenant2Token}`);
      
      if (crossTenantResponse.status === 200) {
        // Check if response contains only tenant-2 data
        const hasOnlyTenant2Data = crossTenantResponse.body.data?.every(
          item => item.tenant !== 'tenant-1'
        );
        
        if (hasOnlyTenant2Data) {
          securityReport.passed++;
        } else {
          securityReport.vulnerabilities.push({
            type: 'Data Isolation Breach',
            description: 'Cross-tenant data access detected',
            severity: 'Critical'
          });
          securityReport.failed++;
        }
      } else {
        securityReport.passed++;
      }
    });
  });

  describe('🧪 Input Security Validation', () => {
    test('Should validate SQL injection protection', async () => {
      const validToken = await errorInjection.getTestToken('qa');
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
        
        // Should not return 200 (successful injection) or 500 (SQL error)
        if (response.status === 200 || response.status === 500) {
          sqlInjectionVulnerable = true;
          break;
        }
      }
      
      if (!sqlInjectionVulnerable) {
        securityReport.passed++;
      } else {
        securityReport.vulnerabilities.push({
          type: 'SQL Injection',
          description: 'Application vulnerable to SQL injection attacks',
          severity: 'Critical'
        });
        securityReport.failed++;
      }
    });

    test('Should validate XSS protection', async () => {
      const validToken = await errorInjection.getTestToken('qa');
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
          description: 'Application vulnerable to XSS attacks',
          severity: 'High'
        });
        securityReport.failed++;
      }
    });
  });

  describe('🔍 Information Disclosure Validation', () => {
    test('Should validate error message security', async () => {
      // Force a server error
      await errorInjection.simulateDbFailure();
      
      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${await errorInjection.getTestToken('qa')}`);
      
      const responseText = JSON.stringify(response.body);
      let informationLeakage = false;
      
      // Check for sensitive information in error messages
      const sensitivePatterns = [
        /at\s+\w+\s+\(/,  // Stack traces
        /mongodb|mongoose/i,  // Database info
        /\/home|\/var|\/usr/,  // File paths
        /password|secret|key/i  // Sensitive data
      ];
      
      for (const pattern of sensitivePatterns) {
        if (pattern.test(responseText)) {
          informationLeakage = true;
          break;
        }
      }
      
      await errorInjection.restoreDb();
      
      if (!informationLeakage) {
        securityReport.passed++;
      } else {
        securityReport.vulnerabilities.push({
          type: 'Information Disclosure',
          description: 'Sensitive information exposed in error messages',
          severity: 'Medium'
        });
        securityReport.failed++;
      }
    });

    test('Should validate password exposure prevention', async () => {
      const adminToken = await errorInjection.getTestToken('admin');
      
      const response = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${adminToken}`);
      
      if (response.status === 200 && response.body.data) {
        const hasPasswordExposure = response.body.data.some(user => 
          user.password || user.passwordHash || user.hash
        );
        
        if (!hasPasswordExposure) {
          securityReport.passed++;
        } else {
          securityReport.vulnerabilities.push({
            type: 'Password Exposure',
            description: 'User passwords exposed in API responses',
            severity: 'Critical'
          });
          securityReport.failed++;
        }
      } else {
        securityReport.passed++;
      }
    });
  });

  describe('⚡ Rate Limiting Validation', () => {
    test('Should validate authentication rate limiting', async () => {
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
      
      if (rateLimitedResponses.length > 0) {
        securityReport.passed++;
      } else {
        securityReport.warnings.push('No rate limiting detected on authentication endpoints');
        securityReport.recommendations.push('Implement rate limiting on authentication endpoints');
      }
    });

    test('Should validate API rate limiting', async () => {
      const validToken = await errorInjection.getTestToken('qa');
      const apiRequests = [];
      const maxRequests = 30;
      
      for (let i = 0; i < maxRequests; i++) {
        apiRequests.push(
          request(app)
            .get('/api/sop-submissions')
            .set('Authorization', `Bearer ${validToken}`)
        );
      }
      
      const responses = await Promise.all(apiRequests);
      const rateLimitedResponses = responses.filter(res => res.status === 429);
      const serverErrors = responses.filter(res => res.status >= 500);
      
      if (rateLimitedResponses.length > 0 || serverErrors.length < responses.length * 0.1) {
        securityReport.passed++;
      } else {
        securityReport.warnings.push('API endpoints may be vulnerable to DoS attacks');
        securityReport.recommendations.push('Implement comprehensive rate limiting');
      }
    });
  });

  describe('🌐 Network Security Validation', () => {
    test('Should validate CORS configuration', async () => {
      const response = await request(app)
        .options('/api/sop-submissions')
        .set('Origin', 'http://malicious-site.com');
      
      const corsHeader = response.headers['access-control-allow-origin'];
      
      if (!corsHeader || corsHeader !== '*') {
        securityReport.passed++;
      } else {
        securityReport.vulnerabilities.push({
          type: 'CORS Misconfiguration',
          description: 'Overly permissive CORS policy detected',
          severity: 'Medium'
        });
        securityReport.failed++;
      }
    });

    test('Should validate security headers', async () => {
      const response = await request(app)
        .get('/api/health');
      
      const securityHeaders = [
        'x-content-type-options',
        'x-frame-options',
        'x-xss-protection'
      ];
      
      let missingHeaders = 0;
      securityHeaders.forEach(header => {
        if (!response.headers[header]) {
          missingHeaders++;
        }
      });
      
      if (missingHeaders === 0) {
        securityReport.passed++;
      } else {
        securityReport.warnings.push(`${missingHeaders} security headers missing`);
        securityReport.recommendations.push('Implement comprehensive security headers');
      }
    });
  });

  describe('📊 Security Compliance Check', () => {
    test('Should generate security compliance report', () => {
      const totalTests = securityReport.passed + securityReport.failed;
      const successRate = totalTests > 0 ? (securityReport.passed / totalTests * 100).toFixed(1) : 0;
      
      console.log('\n🔒 SECURITY COMPLIANCE REPORT:');
      console.log(`Security Score: ${successRate}%`);
      console.log(`Tests Passed: ${securityReport.passed}/${totalTests}`);
      
      if (securityReport.vulnerabilities.length === 0) {
        console.log('✅ No critical vulnerabilities detected');
      } else {
        console.log(`🚨 ${securityReport.vulnerabilities.length} vulnerabilities require immediate attention`);
      }
      
      // Security compliance thresholds
      if (successRate >= 95) {
        console.log('🏆 EXCELLENT: Enterprise-grade security compliance');
      } else if (successRate >= 85) {
        console.log('✅ GOOD: Acceptable security posture with minor improvements needed');
      } else if (successRate >= 70) {
        console.log('⚠️  FAIR: Security improvements required');
      } else {
        console.log('🚨 POOR: Critical security issues must be addressed immediately');
      }
      
      expect(securityReport.vulnerabilities.filter(v => v.severity === 'Critical').length).toBe(0);
    });
  });
});
