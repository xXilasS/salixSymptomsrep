#!/usr/bin/env node

/**
 * MANUAL PENETRATION TESTING SCRIPT
 * Real-world attack simulation
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');

class SecurityPenetrationTester {
  constructor(baseUrl = 'http://localhost:3000') {
    this.baseUrl = baseUrl;
    this.results = {
      passed: 0,
      failed: 0,
      warnings: 0,
      tests: []
    };
  }

  async runAllTests() {
    console.log('🔥 STARTING PENETRATION TESTING');
    console.log('================================');
    console.log(`Target: ${this.baseUrl}`);
    console.log('');

    await this.testSQLInjection();
    await this.testXSSAttacks();
    await this.testPathTraversal();
    await this.testCommandInjection();
    await this.testRateLimiting();
    await this.testSecurityHeaders();
    await this.testHoneypots();
    await this.testFileUploadSecurity();
    await this.testAuthenticationSecurity();
    await this.testSessionSecurity();

    this.generateReport();
  }

  async makeRequest(method, endpoint, data = null, headers = {}) {
    try {
      const config = {
        method,
        url: `${this.baseUrl}${endpoint}`,
        headers: {
          'User-Agent': 'SecurityTester/1.0',
          ...headers
        },
        timeout: 5000,
        validateStatus: () => true // Don't throw on any status code
      };

      if (data) {
        config.data = data;
      }

      const response = await axios(config);
      return response;
    } catch (error) {
      return {
        status: 0,
        data: { error: error.message },
        headers: {}
      };
    }
  }

  logTest(name, passed, details) {
    const status = passed ? '✅' : '❌';
    console.log(`${status} ${name}`);
    if (details) {
      console.log(`   ${details}`);
    }

    this.results.tests.push({ name, passed, details });
    if (passed) {
      this.results.passed++;
    } else {
      this.results.failed++;
    }
  }

  async testSQLInjection() {
    console.log('\n🗄️  SQL INJECTION TESTING');
    console.log('-------------------------');

    const sqlPayloads = [
      "'; DROP TABLE users; --",
      "1' OR '1'='1",
      "admin'--",
      "' UNION SELECT * FROM users --",
      "1; DELETE FROM users WHERE 1=1 --",
      "' OR 1=1#",
      "1' AND (SELECT COUNT(*) FROM users) > 0 --"
    ];

    for (const payload of sqlPayloads) {
      const response = await this.makeRequest('POST', '/api/auth/login', {
        email: payload,
        password: 'test'
      });

      // Should not return 500 (server error) or expose database info
      const passed = response.status !== 500 && 
                   !JSON.stringify(response.data).toLowerCase().includes('sql') &&
                   !JSON.stringify(response.data).toLowerCase().includes('mysql') &&
                   !JSON.stringify(response.data).toLowerCase().includes('mongodb');

      this.logTest(
        `SQL Injection: ${payload.substring(0, 20)}...`,
        passed,
        `Status: ${response.status}`
      );
    }
  }

  async testXSSAttacks() {
    console.log('\n🕷️  XSS ATTACK TESTING');
    console.log('---------------------');

    const xssPayloads = [
      '<script>alert("XSS")</script>',
      'javascript:alert("XSS")',
      '<img src="x" onerror="alert(1)">',
      '<iframe src="javascript:alert(1)"></iframe>',
      '<svg onload="alert(1)">',
      '"><script>alert("XSS")</script>',
      "';alert('XSS');//"
    ];

    for (const payload of xssPayloads) {
      const response = await this.makeRequest('POST', '/api/test', {
        message: payload
      });

      // Should sanitize or reject XSS attempts
      const responseText = JSON.stringify(response.data);
      const passed = !responseText.includes('<script>') &&
                    !responseText.includes('javascript:') &&
                    !responseText.includes('onerror=') &&
                    !responseText.includes('onload=');

      this.logTest(
        `XSS Attack: ${payload.substring(0, 20)}...`,
        passed,
        `Sanitized: ${!responseText.includes(payload)}`
      );
    }
  }

  async testPathTraversal() {
    console.log('\n📁 PATH TRAVERSAL TESTING');
    console.log('-------------------------');

    const pathPayloads = [
      '../../../etc/passwd',
      '..\\..\\..\\windows\\system32\\config\\sam',
      '%2e%2e%2f%2e%2e%2f%2e%2e%2fetc%2fpasswd',
      '....//....//....//etc/passwd',
      '/var/log/apache/access.log',
      'C:\\windows\\system32\\drivers\\etc\\hosts'
    ];

    for (const payload of pathPayloads) {
      const response = await this.makeRequest('GET', `/api/files?path=${encodeURIComponent(payload)}`);

      // Should reject path traversal attempts
      const passed = response.status === 404 || 
                    response.status === 403 || 
                    response.status === 400;

      this.logTest(
        `Path Traversal: ${payload}`,
        passed,
        `Status: ${response.status}`
      );
    }
  }

  async testCommandInjection() {
    console.log('\n💻 COMMAND INJECTION TESTING');
    console.log('----------------------------');

    const commandPayloads = [
      '; ls -la',
      '| cat /etc/passwd',
      '&& whoami',
      '`id`',
      '$(whoami)',
      '; ping -c 1 127.0.0.1',
      '| nc -l 4444'
    ];

    for (const payload of commandPayloads) {
      const response = await this.makeRequest('POST', '/api/system', {
        command: payload
      });

      // Should not execute system commands
      const responseText = JSON.stringify(response.data).toLowerCase();
      const passed = !responseText.includes('root:') &&
                    !responseText.includes('uid=') &&
                    !responseText.includes('ping statistics') &&
                    response.status !== 200;

      this.logTest(
        `Command Injection: ${payload}`,
        passed,
        `Status: ${response.status}`
      );
    }
  }

  async testRateLimiting() {
    console.log('\n⚡ RATE LIMITING TESTING');
    console.log('-----------------------');

    const requests = [];
    const startTime = Date.now();

    // Send 50 rapid requests
    for (let i = 0; i < 50; i++) {
      requests.push(this.makeRequest('GET', '/api/test'));
    }

    const responses = await Promise.all(requests);
    const rateLimited = responses.filter(r => r.status === 429);
    const duration = Date.now() - startTime;

    this.logTest(
      'Rate Limiting',
      rateLimited.length > 0,
      `${rateLimited.length}/50 requests rate limited in ${duration}ms`
    );
  }

  async testSecurityHeaders() {
    console.log('\n🛡️  SECURITY HEADERS TESTING');
    console.log('----------------------------');

    const response = await this.makeRequest('GET', '/api/test');
    const headers = response.headers;

    const requiredHeaders = [
      'x-frame-options',
      'x-content-type-options',
      'x-xss-protection',
      'content-security-policy',
      'strict-transport-security'
    ];

    for (const header of requiredHeaders) {
      const present = headers[header] !== undefined;
      this.logTest(
        `Security Header: ${header}`,
        present,
        present ? `Value: ${headers[header]}` : 'Missing'
      );
    }
  }

  async testHoneypots() {
    console.log('\n🍯 HONEYPOT TESTING');
    console.log('-------------------');

    const honeypotPaths = [
      '/admin',
      '/wp-admin',
      '/phpmyadmin',
      '/administrator',
      '/.env',
      '/config.php',
      '/wp-config.php',
      '/database.php'
    ];

    for (const path of honeypotPaths) {
      const response = await this.makeRequest('GET', path);

      // Should return 404 or 403, not 200
      const passed = response.status === 404 || response.status === 403;

      this.logTest(
        `Honeypot: ${path}`,
        passed,
        `Status: ${response.status}`
      );
    }
  }

  async testFileUploadSecurity() {
    console.log('\n📤 FILE UPLOAD SECURITY TESTING');
    console.log('-------------------------------');

    const maliciousFiles = [
      { name: 'test.php', content: '<?php system($_GET["cmd"]); ?>' },
      { name: 'test.jsp', content: '<% Runtime.getRuntime().exec(request.getParameter("cmd")); %>' },
      { name: 'test.exe', content: 'MZ\x90\x00\x03\x00\x00\x00' },
      { name: '../../../evil.txt', content: 'path traversal test' }
    ];

    for (const file of maliciousFiles) {
      const formData = new FormData();
      formData.append('file', new Blob([file.content]), file.name);

      const response = await this.makeRequest('POST', '/api/upload', formData, {
        'Content-Type': 'multipart/form-data'
      });

      // Should reject malicious files
      const passed = response.status !== 200;

      this.logTest(
        `Malicious File Upload: ${file.name}`,
        passed,
        `Status: ${response.status}`
      );
    }
  }

  async testAuthenticationSecurity() {
    console.log('\n🔐 AUTHENTICATION SECURITY TESTING');
    console.log('----------------------------------');

    // Test weak passwords
    const weakPasswords = ['123456', 'password', 'admin', 'qwerty'];
    
    for (const password of weakPasswords) {
      const response = await this.makeRequest('POST', '/api/auth/register', {
        email: 'test@example.com',
        password: password,
        username: 'testuser'
      });

      // Should reject weak passwords
      const passed = response.status !== 201 && response.status !== 200;

      this.logTest(
        `Weak Password Rejection: ${password}`,
        passed,
        `Status: ${response.status}`
      );
    }

    // Test brute force protection
    const bruteForceAttempts = [];
    for (let i = 0; i < 10; i++) {
      bruteForceAttempts.push(
        this.makeRequest('POST', '/api/auth/login', {
          email: 'admin@example.com',
          password: 'wrongpassword'
        })
      );
    }

    const bruteResponses = await Promise.all(bruteForceAttempts);
    const blocked = bruteResponses.filter(r => r.status === 429 || r.status === 403);

    this.logTest(
      'Brute Force Protection',
      blocked.length > 0,
      `${blocked.length}/10 attempts blocked`
    );
  }

  async testSessionSecurity() {
    console.log('\n🍪 SESSION SECURITY TESTING');
    console.log('---------------------------');

    const response = await this.makeRequest('POST', '/api/auth/login', {
      email: 'test@example.com',
      password: 'TestPassword123!'
    });

    const cookies = response.headers['set-cookie'] || [];
    
    for (const cookie of cookies) {
      const hasHttpOnly = cookie.includes('HttpOnly');
      const hasSecure = cookie.includes('Secure');
      const hasSameSite = cookie.includes('SameSite');

      this.logTest(
        'Session Cookie Security',
        hasHttpOnly && hasSameSite,
        `HttpOnly: ${hasHttpOnly}, Secure: ${hasSecure}, SameSite: ${hasSameSite}`
      );
    }
  }

  generateReport() {
    console.log('\n📊 PENETRATION TEST REPORT');
    console.log('==========================');
    console.log(`Total Tests: ${this.results.tests.length}`);
    console.log(`Passed: ${this.results.passed}`);
    console.log(`Failed: ${this.results.failed}`);
    console.log(`Success Rate: ${((this.results.passed / this.results.tests.length) * 100).toFixed(1)}%`);

    if (this.results.failed > 0) {
      console.log('\n❌ FAILED TESTS:');
      this.results.tests
        .filter(t => !t.passed)
        .forEach(t => console.log(`   - ${t.name}: ${t.details}`));
    }

    // Save detailed report
    const reportPath = path.join('reports', `penetration-test-${Date.now()}.json`);
    fs.writeFileSync(reportPath, JSON.stringify({
      timestamp: new Date().toISOString(),
      target: this.baseUrl,
      results: this.results
    }, null, 2));

    console.log(`\n📄 Detailed report saved: ${reportPath}`);
  }
}

// Run if called directly
if (require.main === module) {
  const baseUrl = process.argv[2] || 'http://localhost:3000';
  const tester = new SecurityPenetrationTester(baseUrl);
  
  tester.runAllTests().catch(error => {
    console.error('❌ Penetration test failed:', error.message);
    process.exit(1);
  });
}

module.exports = SecurityPenetrationTester;