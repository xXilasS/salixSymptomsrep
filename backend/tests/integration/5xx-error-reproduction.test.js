/**
 * 🚨 5XX ERROR REPRODUCTION & DEBUGGING SUITE
 * 
 * This test suite specifically targets the 500 Internal Server Errors
 * mentioned in the browser console to reproduce, debug, and fix them.
 * 
 * Target Endpoints with 500 Errors:
 * - /api/mfa/status
 * - /api/sop-submissions  
 * - /api/admin/stats
 * - /api/admin/users
 */

const request = require('supertest');
const app = require('../../src/server');
const { setupTestDB, cleanupTestDB } = require('../setup');
const { EnterpriseMockFactory } = require('../utils/mockDataGenerator');

describe('🚨 5XX Error Reproduction & Root Cause Analysis', () => {
  let adminToken, qaToken, testUser, testAdmin;
  let originalConsoleError;
  let capturedErrors = [];

  beforeAll(async () => {
    await setupTestDB();
    
    // Create test users
    testAdmin = await EnterpriseMockFactory.createUser({ legacyRole: 'admin' });
    testUser = await EnterpriseMockFactory.createUser({ legacyRole: 'qa' });
    
    // Generate tokens
    adminToken = testAdmin.getSignedJwtToken();
    qaToken = testUser.getSignedJwtToken();

    // Capture console errors for debugging
    originalConsoleError = console.error;
    console.error = (...args) => {
      capturedErrors.push(args);
      originalConsoleError(...args);
    };
  });

  afterAll(async () => {
    // Restore console.error
    console.error = originalConsoleError;
    
    // Log captured errors for analysis
    if (capturedErrors.length > 0) {
      console.log('\n🔍 CAPTURED ERRORS DURING TESTING:');
      capturedErrors.forEach((error, index) => {
        console.log(`\n--- Error ${index + 1} ---`);
        console.log(error);
      });
    }
    
    await cleanupTestDB();
  });

  beforeEach(() => {
    // Clear captured errors before each test
    capturedErrors = [];
  });

  describe('🔒 MFA Status Endpoint - /api/mfa/status', () => {
    test('Should reproduce 500 error and capture details', async () => {
      console.log('\n🧪 Testing MFA Status endpoint...');
      
      const response = await request(app)
        .get('/api/mfa/status')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect((res) => {
          console.log(`📊 Response Status: ${res.status}`);
          console.log(`📋 Response Body:`, JSON.stringify(res.body, null, 2));
          
          if (res.status === 500) {
            console.log('🚨 500 ERROR REPRODUCED!');
            console.log('📝 Error Details:', res.body);
            
            // Analyze error response structure
            expect(res.body).toHaveProperty('success', false);
            expect(res.body).toHaveProperty('message');
            
            // Check for information leakage
            expect(res.body).not.toHaveProperty('stack');
            expect(res.body).not.toHaveProperty('error.stack');
            
            // Log potential root causes
            if (res.body.message) {
              console.log('💡 Potential Root Cause Analysis:');
              if (res.body.message.includes('database') || res.body.message.includes('connection')) {
                console.log('   - Database connection issue');
              }
              if (res.body.message.includes('MFA') || res.body.message.includes('not found')) {
                console.log('   - Missing MFA record for user');
              }
              if (res.body.message.includes('tenant')) {
                console.log('   - Tenant-related issue');
              }
            }
          }
        });
    });

    test('Should test MFA status with different user scenarios', async () => {
      const testScenarios = [
        { name: 'Admin User', token: adminToken },
        { name: 'QA User', token: qaToken },
        { name: 'Invalid Token', token: 'invalid-token' },
        { name: 'Expired Token', token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjYwZjE0ZTQ2ZjI5YjI4MDAyNGY5YzQyYSIsImlhdCI6MTYyNjQ2NzM5MCwiZXhwIjoxNjI2NDY3MzkwfQ.invalid' }
      ];

      for (const scenario of testScenarios) {
        console.log(`\n🧪 Testing scenario: ${scenario.name}`);
        
        const response = await request(app)
          .get('/api/mfa/status')
          .set('Authorization', `Bearer ${scenario.token}`)
          .expect((res) => {
            console.log(`   Status: ${res.status}`);
            if (res.status === 500) {
              console.log(`   🚨 500 Error in scenario: ${scenario.name}`);
              console.log(`   Error: ${JSON.stringify(res.body)}`);
            }
          });
      }
    });
  });

  describe('📋 SOP Submissions Endpoint - /api/sop-submissions', () => {
    test('Should reproduce 500 error and analyze root cause', async () => {
      console.log('\n🧪 Testing SOP Submissions endpoint...');
      
      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${qaToken}`)
        .expect((res) => {
          console.log(`📊 Response Status: ${res.status}`);
          console.log(`📋 Response Body:`, JSON.stringify(res.body, null, 2));
          
          if (res.status === 500) {
            console.log('🚨 500 ERROR REPRODUCED!');
            
            // Analyze potential causes
            console.log('💡 Potential Root Cause Analysis:');
            if (res.body.message && res.body.message.includes('populate')) {
              console.log('   - Population error (missing references)');
            }
            if (res.body.message && res.body.message.includes('Cast')) {
              console.log('   - ObjectId casting error');
            }
            if (res.body.message && res.body.message.includes('aggregate')) {
              console.log('   - Aggregation pipeline error');
            }
            
            // Check for security issues
            expect(res.body).not.toHaveProperty('stack');
            expect(JSON.stringify(res.body)).not.toMatch(/mongodb|mongoose|localhost/i);
          }
        });
    });

    test('Should test with different query parameters', async () => {
      const queryParams = [
        {},
        { page: 1, limit: 10 },
        { status: 'draft' },
        { status: 'submitted' },
        { template: 'invalid-id' },
        { page: 'invalid', limit: 'invalid' }
      ];

      for (const params of queryParams) {
        console.log(`\n🧪 Testing with params:`, params);
        
        const response = await request(app)
          .get('/api/sop-submissions')
          .query(params)
          .set('Authorization', `Bearer ${qaToken}`)
          .expect((res) => {
            if (res.status === 500) {
              console.log(`   🚨 500 Error with params: ${JSON.stringify(params)}`);
              console.log(`   Error: ${JSON.stringify(res.body)}`);
            }
          });
      }
    });
  });

  describe('👥 Admin Stats Endpoint - /api/admin/stats', () => {
    test('Should reproduce 500 error and identify aggregation issues', async () => {
      console.log('\n🧪 Testing Admin Stats endpoint...');
      
      const response = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect((res) => {
          console.log(`📊 Response Status: ${res.status}`);
          console.log(`📋 Response Body:`, JSON.stringify(res.body, null, 2));
          
          if (res.status === 500) {
            console.log('🚨 500 ERROR REPRODUCED!');
            
            // Analyze aggregation-specific issues
            console.log('💡 Potential Root Cause Analysis:');
            if (res.body.message && res.body.message.includes('$lookup')) {
              console.log('   - $lookup aggregation stage error');
            }
            if (res.body.message && res.body.message.includes('$group')) {
              console.log('   - $group aggregation stage error');
            }
            if (res.body.message && res.body.message.includes('$match')) {
              console.log('   - $match aggregation stage error');
            }
            if (res.body.message && res.body.message.includes('pipeline')) {
              console.log('   - Aggregation pipeline configuration error');
            }
          }
        });
    });

    test('Should verify admin authorization is working', async () => {
      // Test with non-admin user
      const response = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${qaToken}`)
        .expect((res) => {
          // Should return 403, not 500
          if (res.status === 500) {
            console.log('🚨 Authorization bypass - returning 500 instead of 403');
          }
          expect([403, 401]).toContain(res.status);
        });
    });
  });

  describe('👤 Admin Users Endpoint - /api/admin/users', () => {
    test('Should reproduce 500 error and analyze user query issues', async () => {
      console.log('\n🧪 Testing Admin Users endpoint...');
      
      const response = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect((res) => {
          console.log(`📊 Response Status: ${res.status}`);
          console.log(`📋 Response Body:`, JSON.stringify(res.body, null, 2));
          
          if (res.status === 500) {
            console.log('🚨 500 ERROR REPRODUCED!');
            
            // Analyze user query issues
            console.log('💡 Potential Root Cause Analysis:');
            if (res.body.message && res.body.message.includes('populate')) {
              console.log('   - User population error (role/tenant references)');
            }
            if (res.body.message && res.body.message.includes('select')) {
              console.log('   - Field selection error');
            }
            if (res.body.message && res.body.message.includes('sort')) {
              console.log('   - Sorting configuration error');
            }
            
            // Verify no password exposure
            if (res.body.data && Array.isArray(res.body.data)) {
              res.body.data.forEach(user => {
                expect(user).not.toHaveProperty('password');
              });
            }
          }
        });
    });

    test('Should test pagination and filtering', async () => {
      const testParams = [
        { page: 1, limit: 10 },
        { page: 1, limit: 100 },
        { search: 'test' },
        { role: 'admin' },
        { isActive: true }
      ];

      for (const params of testParams) {
        console.log(`\n🧪 Testing users endpoint with params:`, params);
        
        const response = await request(app)
          .get('/api/admin/users')
          .query(params)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect((res) => {
            if (res.status === 500) {
              console.log(`   🚨 500 Error with params: ${JSON.stringify(params)}`);
              console.log(`   Error: ${JSON.stringify(res.body)}`);
            }
          });
      }
    });
  });

  describe('🔧 Error Pattern Analysis', () => {
    test('Should analyze common error patterns across endpoints', async () => {
      const endpoints = [
        { method: 'GET', path: '/api/mfa/status', token: adminToken },
        { method: 'GET', path: '/api/sop-submissions', token: qaToken },
        { method: 'GET', path: '/api/admin/stats', token: adminToken },
        { method: 'GET', path: '/api/admin/users', token: adminToken }
      ];

      const errorPatterns = {
        databaseConnection: 0,
        populationErrors: 0,
        aggregationErrors: 0,
        authorizationErrors: 0,
        validationErrors: 0,
        unknownErrors: 0
      };

      for (const endpoint of endpoints) {
        const response = await request(app)
          [endpoint.method.toLowerCase()](endpoint.path)
          .set('Authorization', `Bearer ${endpoint.token}`)
          .expect((res) => {
            if (res.status === 500 && res.body.message) {
              const message = res.body.message.toLowerCase();
              
              if (message.includes('database') || message.includes('connection')) {
                errorPatterns.databaseConnection++;
              } else if (message.includes('populate') || message.includes('reference')) {
                errorPatterns.populationErrors++;
              } else if (message.includes('aggregate') || message.includes('pipeline')) {
                errorPatterns.aggregationErrors++;
              } else if (message.includes('authorization') || message.includes('permission')) {
                errorPatterns.authorizationErrors++;
              } else if (message.includes('validation') || message.includes('required')) {
                errorPatterns.validationErrors++;
              } else {
                errorPatterns.unknownErrors++;
              }
            }
          });
      }

      console.log('\n📊 ERROR PATTERN ANALYSIS:');
      console.log('Database Connection Errors:', errorPatterns.databaseConnection);
      console.log('Population Errors:', errorPatterns.populationErrors);
      console.log('Aggregation Errors:', errorPatterns.aggregationErrors);
      console.log('Authorization Errors:', errorPatterns.authorizationErrors);
      console.log('Validation Errors:', errorPatterns.validationErrors);
      console.log('Unknown Errors:', errorPatterns.unknownErrors);

      // Generate recommendations based on patterns
      console.log('\n💡 RECOMMENDED FIXES:');
      if (errorPatterns.databaseConnection > 0) {
        console.log('- Check database connection and connection pooling');
      }
      if (errorPatterns.populationErrors > 0) {
        console.log('- Review populate() calls and ensure referenced collections exist');
      }
      if (errorPatterns.aggregationErrors > 0) {
        console.log('- Debug aggregation pipelines and ensure proper stage ordering');
      }
      if (errorPatterns.authorizationErrors > 0) {
        console.log('- Review middleware order and authorization logic');
      }
    });
  });
});
