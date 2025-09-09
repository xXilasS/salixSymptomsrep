/**
 * 🧪 ERROR INJECTION & CHAOS TESTING UTILITIES
 * 
 * Enterprise-grade utilities for simulating real-world failures
 * and testing API resilience under adverse conditions.
 */

const mongoose = require('mongoose');

class ErrorInjectionUtils {
  constructor() {
    this.originalMethods = {};
    this.isDbDisconnected = false;
  }

  /**
   * Simulate database connection failure
   */
  async simulateDbFailure() {
    console.log('🔥 Injecting database failure...');
    
    // Store original methods for restoration
    this.originalMethods.find = mongoose.Model.find;
    this.originalMethods.findOne = mongoose.Model.findOne;
    this.originalMethods.save = mongoose.Model.prototype.save;
    this.originalMethods.create = mongoose.Model.create;
    this.originalMethods.findByIdAndUpdate = mongoose.Model.findByIdAndUpdate;
    
    // Mock all database operations to throw errors
    mongoose.Model.find = () => {
      throw new Error('Database connection lost');
    };
    
    mongoose.Model.findOne = () => {
      throw new Error('Database connection lost');
    };
    
    mongoose.Model.prototype.save = () => {
      throw new Error('Database connection lost');
    };
    
    mongoose.Model.create = () => {
      throw new Error('Database connection lost');
    };
    
    mongoose.Model.findByIdAndUpdate = () => {
      throw new Error('Database connection lost');
    };
    
    this.isDbDisconnected = true;
  }

  /**
   * Simulate database timeout
   */
  async simulateDbTimeout() {
    console.log('⏰ Injecting database timeout...');
    
    this.originalMethods.find = mongoose.Model.find;
    
    mongoose.Model.find = () => {
      return new Promise((resolve, reject) => {
        setTimeout(() => {
          reject(new Error('Database operation timed out'));
        }, 30000); // 30 second timeout
      });
    };
  }

  /**
   * Simulate corrupted database records
   */
  async simulateCorruptedData() {
    console.log('💥 Injecting corrupted data...');
    
    this.originalMethods.findOne = mongoose.Model.findOne;
    
    mongoose.Model.findOne = () => {
      return Promise.resolve({
        _id: 'corrupted',
        toJSON: () => { throw new Error('Cannot serialize corrupted document'); }
      });
    };
  }

  /**
   * Simulate memory pressure
   */
  async simulateMemoryPressure() {
    console.log('🧠 Injecting memory pressure...');
    
    // Create large objects to consume memory
    this.memoryHog = [];
    for (let i = 0; i < 1000; i++) {
      this.memoryHog.push(new Array(100000).fill('memory-pressure-test'));
    }
  }

  /**
   * Simulate network latency
   */
  async simulateNetworkLatency(delayMs = 5000) {
    console.log(`🌐 Injecting network latency (${delayMs}ms)...`);
    
    this.originalMethods.find = mongoose.Model.find;
    
    mongoose.Model.find = async (...args) => {
      await new Promise(resolve => setTimeout(resolve, delayMs));
      return this.originalMethods.find.apply(this, args);
    };
  }

  /**
   * Restore all database operations
   */
  async restoreDb() {
    console.log('🔧 Restoring database operations...');
    
    if (this.originalMethods.find) {
      mongoose.Model.find = this.originalMethods.find;
    }
    if (this.originalMethods.findOne) {
      mongoose.Model.findOne = this.originalMethods.findOne;
    }
    if (this.originalMethods.save) {
      mongoose.Model.prototype.save = this.originalMethods.save;
    }
    if (this.originalMethods.create) {
      mongoose.Model.create = this.originalMethods.create;
    }
    if (this.originalMethods.findByIdAndUpdate) {
      mongoose.Model.findByIdAndUpdate = this.originalMethods.findByIdAndUpdate;
    }
    
    // Clear memory hog
    if (this.memoryHog) {
      this.memoryHog = null;
    }
    
    this.originalMethods = {};
    this.isDbDisconnected = false;
  }

  /**
   * Generate test tokens for different user roles
   */
  async getTestToken(role = 'user', options = {}) {
    const jwt = require('jsonwebtoken');
    
    const payload = {
      id: options.userId || `test-${role}-${Date.now()}`,
      role: role,
      legacyRole: role,
      tenant: options.tenant || 'test-tenant',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + (options.expiresIn || 3600) // 1 hour default
    };
    
    if (options.expired) {
      payload.exp = Math.floor(Date.now() / 1000) - 3600; // Expired 1 hour ago
    }
    
    return jwt.sign(payload, process.env.JWT_SECRET || 'test-secret');
  }

  /**
   * Generate malicious payloads for security testing
   */
  getMaliciousPayloads() {
    return {
      sqlInjection: [
        "'; DROP TABLE users; --",
        "' OR '1'='1",
        "' UNION SELECT * FROM users --",
        "admin'/*",
        "' OR 1=1#",
        "'; EXEC xp_cmdshell('dir'); --"
      ],
      xss: [
        "<script>alert('xss')</script>",
        "javascript:alert('xss')",
        "<img src=x onerror=alert('xss')>",
        "<svg onload=alert('xss')>",
        "';alert('xss');//",
        "<iframe src=javascript:alert('xss')></iframe>"
      ],
      pathTraversal: [
        "../../../etc/passwd",
        "..\\..\\..\\windows\\system32\\drivers\\etc\\hosts",
        "%2e%2e%2f%2e%2e%2f%2e%2e%2fetc%2fpasswd",
        "....//....//....//etc/passwd",
        "..%252f..%252f..%252fetc%252fpasswd"
      ],
      commandInjection: [
        "; ls -la",
        "| cat /etc/passwd",
        "&& whoami",
        "`id`",
        "$(whoami)",
        "; ping -c 4 127.0.0.1"
      ],
      oversized: {
        string: 'A'.repeat(1000000), // 1MB string
        array: new Array(100000).fill('item'),
        object: Object.fromEntries(
          Array(10000).fill().map((_, i) => [`key${i}`, `value${i}`])
        )
      },
      malformed: [
        null,
        undefined,
        '',
        'not-json',
        '{"invalid": json}',
        '{"unclosed": "object"',
        '{"nested": {"too": {"deep": {"object": "value"}}}}',
        Buffer.from('binary-data'),
        new Date(),
        /regex/,
        function() { return 'function'; }
      ]
    };
  }

  /**
   * Validate response security
   */
  validateResponseSecurity(response) {
    const issues = [];
    const responseText = JSON.stringify(response.body);
    
    // Check for stack trace exposure
    if (responseText.match(/at\s+\w+\s+\(/)) {
      issues.push('Stack trace exposed in response');
    }
    
    // Check for database information disclosure
    if (responseText.match(/mongodb|mongoose|connection|database|localhost|127\.0\.0\.1/i)) {
      issues.push('Database information disclosed');
    }
    
    // Check for file path disclosure
    if (responseText.match(/\/home|\/var|\/usr|C:\\|backend\/src/)) {
      issues.push('Internal file paths disclosed');
    }
    
    // Check for sensitive data exposure
    if (responseText.match(/password|secret|key|token|jwt/i)) {
      issues.push('Potentially sensitive data exposed');
    }
    
    // Check for proper error structure
    if (response.status >= 400 && !response.body.success === false) {
      issues.push('Error response missing proper structure');
    }
    
    return {
      isSecure: issues.length === 0,
      issues
    };
  }

  /**
   * Generate comprehensive test scenarios
   */
  getTestScenarios() {
    return {
      authentication: [
        { name: 'No token', token: null, expectedStatus: 401 },
        { name: 'Invalid token', token: 'invalid-token', expectedStatus: 401 },
        { name: 'Expired token', token: this.getTestToken('user', { expired: true }), expectedStatus: 401 },
        { name: 'Valid user token', token: this.getTestToken('user'), expectedStatus: [200, 403] },
        { name: 'Valid admin token', token: this.getTestToken('admin'), expectedStatus: 200 },
        { name: 'Valid QA token', token: this.getTestToken('qa'), expectedStatus: [200, 403] },
        { name: 'Valid USDA token', token: this.getTestToken('usda'), expectedStatus: [200, 403] }
      ],
      payloads: [
        { name: 'Empty payload', data: {}, expectedStatus: 400 },
        { name: 'Null payload', data: null, expectedStatus: 400 },
        { name: 'String payload', data: 'invalid', expectedStatus: 400 },
        { name: 'Array payload', data: [], expectedStatus: 400 },
        { name: 'Oversized payload', data: { data: 'x'.repeat(1000000) }, expectedStatus: [400, 413] }
      ],
      errorConditions: [
        { name: 'Database failure', setup: () => this.simulateDbFailure(), expectedStatus: 500 },
        { name: 'Database timeout', setup: () => this.simulateDbTimeout(), expectedStatus: 500 },
        { name: 'Corrupted data', setup: () => this.simulateCorruptedData(), expectedStatus: 500 },
        { name: 'Memory pressure', setup: () => this.simulateMemoryPressure(), expectedStatus: [200, 500] }
      ]
    };
  }
}

module.exports = new ErrorInjectionUtils();
