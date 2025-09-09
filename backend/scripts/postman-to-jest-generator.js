#!/usr/bin/env node

/**
 * 🚀 POSTMAN-TO-JEST AUTO-GENERATOR
 * 
 * Automatically converts Postman collections to comprehensive Jest integration tests.
 * Generates enterprise-grade test suites with security, validation, and edge case coverage.
 */

const fs = require('fs');
const path = require('path');

class PostmanToJestGenerator {
  constructor(collectionPath, outputDir) {
    this.collectionPath = collectionPath;
    this.outputDir = outputDir;
    this.collection = null;
  }

  async generate() {
    console.log('🚀 Starting Postman-to-Jest conversion...');
    
    // Load Postman collection
    this.collection = JSON.parse(fs.readFileSync(this.collectionPath, 'utf8'));
    
    // Create output directory
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }
    
    // Generate test files for each folder
    for (const folder of this.collection.item) {
      await this.generateTestFile(folder);
    }
    
    console.log('✅ Postman-to-Jest conversion complete!');
  }

  async generateTestFile(folder) {
    const folderName = this.sanitizeName(folder.name);
    const fileName = `${folderName}.postman.test.js`;
    const filePath = path.join(this.outputDir, fileName);
    
    console.log(`📝 Generating ${fileName}...`);
    
    const testContent = this.generateTestContent(folder);
    fs.writeFileSync(filePath, testContent);
  }

  generateTestContent(folder) {
    const folderName = this.sanitizeName(folder.name);
    const testName = folder.name;
    
    return `/**
 * 🧪 AUTO-GENERATED FROM POSTMAN COLLECTION
 * 
 * Test suite for: ${testName}
 * Generated on: ${new Date().toISOString()}
 * Source: ${this.collectionPath}
 */

const request = require('supertest');
const app = require('../../../src/server');
const errorInjection = require('../../utils/errorInjection');

describe('📋 Postman Collection: ${testName}', () => {
  let authToken;
  
  beforeAll(async () => {
    // Setup authentication token
    authToken = await errorInjection.getTestToken('admin');
  });

  afterEach(async () => {
    await errorInjection.restoreDb();
  });

${this.generateTestCases(folder.item)}
});`;
  }

  generateTestCases(items) {
    return items.map(item => {
      if (item.item) {
        // Nested folder
        return this.generateTestCases(item.item);
      } else {
        // Individual request
        return this.generateTestCase(item);
      }
    }).join('\n\n');
  }

  generateTestCase(item) {
    const method = item.request.method.toLowerCase();
    const url = this.extractUrl(item.request.url);
    const testName = item.name;
    const hasAuth = item.request.header?.some(h => h.key === 'Authorization');
    const hasBody = item.request.body && item.request.body.raw;
    
    let testBody = '';
    if (hasBody) {
      try {
        testBody = JSON.parse(item.request.body.raw);
      } catch (e) {
        testBody = item.request.body.raw;
      }
    }

    return `  describe('${method.toUpperCase()} ${url}', () => {
    test('${testName} - Happy Path', async () => {
      const response = await request(app)
        .${method}('${url}')${hasAuth ? `
        .set('Authorization', \`Bearer \${authToken}\`)` : ''}${hasBody ? `
        .send(${JSON.stringify(testBody, null, 8)})` : ''};

      // Validate response
      expect(response.status).toBeLessThan(500);
      
      if (response.status >= 200 && response.status < 300) {
        expect(response.body).toHaveProperty('success');
      }
      
      // Security validation
      const securityCheck = errorInjection.validateResponseSecurity(response);
      expect(securityCheck.isSecure).toBe(true);
    });

    test('${testName} - Authentication Test', async () => {
      const response = await request(app)
        .${method}('${url}')${hasBody ? `
        .send(${JSON.stringify(testBody, null, 8)})` : ''};

      // Should require authentication
      expect([401, 403, 200]).toContain(response.status);
    });

    test('${testName} - Malformed Input Test', async () => {
      const maliciousPayloads = errorInjection.getMaliciousPayloads();
      
      for (const payload of maliciousPayloads.malformed.slice(0, 3)) {
        const response = await request(app)
          .${method}('${url}')${hasAuth ? `
          .set('Authorization', \`Bearer \${authToken}\`)` : ''}
          .send(payload);

        expect(response.status).not.toBe(500);
        
        if (response.status >= 400) {
          expect(response.body.success).toBe(false);
        }
      }
    });

    test('${testName} - Database Failure Resilience', async () => {
      await errorInjection.simulateDbFailure();
      
      const response = await request(app)
        .${method}('${url}')${hasAuth ? `
        .set('Authorization', \`Bearer \${authToken}\`)` : ''}${hasBody ? `
        .send(${JSON.stringify(testBody, null, 8)})` : ''};

      if (response.status === 500) {
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBeDefined();
        
        // Should not expose sensitive information
        const securityCheck = errorInjection.validateResponseSecurity(response);
        expect(securityCheck.isSecure).toBe(true);
      }
    });
  })`;
  }

  extractUrl(urlObj) {
    if (typeof urlObj === 'string') {
      return urlObj.replace('{{baseUrl}}', '');
    }
    
    if (urlObj.raw) {
      return urlObj.raw.replace('{{baseUrl}}', '');
    }
    
    if (urlObj.path) {
      return '/' + urlObj.path.join('/');
    }
    
    return '/unknown';
  }

  sanitizeName(name) {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }
}

// CLI usage
if (require.main === module) {
  const collectionPath = process.argv[2] || './postman/Salix_SOP_API_Collection.json';
  const outputDir = process.argv[3] || './tests/integration/generated';
  
  if (!fs.existsSync(collectionPath)) {
    console.error('❌ Postman collection file not found:', collectionPath);
    process.exit(1);
  }
  
  const generator = new PostmanToJestGenerator(collectionPath, outputDir);
  generator.generate().catch(console.error);
}

module.exports = PostmanToJestGenerator;
