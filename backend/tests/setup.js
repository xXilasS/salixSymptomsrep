// Set test environment variables to disable security features
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-testing';
process.env.DISABLE_SECURITY_MONITORING = 'true';
process.env.DISABLE_RATE_LIMITING = 'true';

const mongoose = require('mongoose');
const { setupTestDB, cleanupTestDB } = require('./helpers/db');

// Import enterprise testing utilities
const enterpriseMatchers = require('./utils/enterpriseMatchers');
const {
  EnterpriseSOPSubmissionMock,
  EnterpriseSOPTemplateMock,
  EnterpriseMockFactory
} = require('./utils/mockDataGenerator');

// Extend Jest with enterprise matchers
expect.extend(enterpriseMatchers);

// Setup before all tests - use centralized DB helper
beforeAll(async () => {
  // Database is already set up in globalSetup.js
  // Just ensure we're connected
  if (mongoose.connection.readyState === 0) {
    await setupTestDB();
  }
});

// Cleanup after each test
afterEach(async () => {
  await cleanupTestDB();
});

// Global teardown is handled in globalTeardown.js
afterAll(async () => {
  // Just cleanup collections, don't disconnect
  await cleanupTestDB();
});

// Export helper functions for tests that need them
global.setupTestDB = setupTestDB;
global.cleanupTestDB = cleanupTestDB;

// Global test utilities
global.testUtils = {
  createTestUser: async (userData = {}) => {
    const User = require('../src/models/User');
    const Role = require('../src/models/Role');
    const mongoose = require('mongoose');

    // Create a test tenant if not provided
    let tenantId = userData.tenant;
    if (!tenantId) {
      const tenant = await global.testUtils.createTestTenant();
      tenantId = tenant._id;
    }

    // Create a test role if not provided or if it's a string
    let roleId = userData.role;
    if (!roleId || typeof roleId === 'string') {
      const roleName = typeof roleId === 'string' ? roleId : (userData.legacyRole || 'qa');
      const testRole = await Role.create({
        name: roleName,
        displayName: roleName === 'admin' ? 'Administrator' : 'QA User',
        description: roleName === 'admin' ? 'System Administrator' : 'Quality Assurance User',
        tenant: tenantId,
        level: roleName === 'admin' ? 1 : 3,
        type: 'tenant',
        permissions: [
          {
            resource: 'sop-submissions',
            actions: roleName === 'admin' ? ['create', 'read', 'update', 'delete'] : ['create', 'read', 'update']
          },
          {
            resource: 'sop-templates',
            actions: roleName === 'admin' ? ['create', 'read', 'update', 'delete'] : ['read']
          }
        ]
      });
      roleId = testRole._id;
    }

    const defaultUser = {
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
      legacyRole: userData.legacyRole || 'qa',
      tenant: tenantId,
      isActive: true,
      ...userData,
      role: roleId // Override any role from userData with our ObjectId
    };

    return await User.create(defaultUser);
  },

  createTestSOPSubmission: async (submissionData = {}) => {
    const SOPSubmission = require('../src/models/SOPSubmission');
    const Location = require('../src/models/Location');
    const mongoose = require('mongoose');

    // Create a test location if not provided
    let locationId = submissionData.location;
    if (!locationId) {
      const testLocation = await Location.create({
        name: 'Test Location',
        code: `LOC${Math.floor(Math.random() * 1000)}`,
        type: 'meat_processing',
        address: {
          street: '123 Test St',
          city: 'Test City',
          state: 'TS',
          zipCode: '12345',
          country: 'USA'
        },
        tenant: submissionData.tenant || new mongoose.Types.ObjectId()
      });
      locationId = testLocation._id;
    }

    const defaultSubmission = {
      template: new mongoose.Types.ObjectId(),
      submittedBy: new mongoose.Types.ObjectId(),
      tenant: new mongoose.Types.ObjectId(),
      location: locationId,
      documentNumber: `SOP-SUB-${Date.now()}`,
      version: 1,
      formData: { test: 'data' },
      status: 'submitted',
      ...submissionData
    };
    return await SOPSubmission.create(defaultSubmission);
  },

  generateJWT: (userId, role = 'qa') => {
    const jwt = require('jsonwebtoken');
    return jwt.sign(
      { id: userId, role }, // Fixed: use 'id' instead of 'userId' to match auth middleware
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );
  },

  // Create test audit log
  createTestAuditLog: async (overrides = {}) => {
    const AuditLog = require('../src/models/AuditLog');
    const mongoose = require('mongoose');
    const defaultData = {
      eventType: 'user_login',
      userId: new mongoose.Types.ObjectId(),
      userEmail: 'test@example.com',
      userRole: 'qa',
      ipAddress: '127.0.0.1',
      userAgent: 'test-agent',
      description: 'Test audit log entry',
      ...overrides
    };

    return await AuditLog.createLog(defaultData);
  },

  // Create test SOP template
  createTestSOPTemplate: async (overrides = {}) => {
    const SOPTemplate = require('../src/models/SOPTemplate');
    const mongoose = require('mongoose');
    const defaultData = {
      title: 'Test SOP Template',
      description: 'Test template description',
      category: 'haccp', // Valid enum value
      formType: 'standard', // Valid enum value
      documentNumber: `SOP-TEST-${Date.now()}`,
      version: 1, // Number, not string
      sections: [
        {
          title: 'Test Section',
          fields: [
            {
              name: 'temperature',
              type: 'number',
              label: 'Temperature (°F)',
              required: true
            }
          ]
        }
      ],
      isActive: true,
      createdBy: new mongoose.Types.ObjectId(),
      ...overrides
    };

    const template = new SOPTemplate(defaultData);
    await template.save();
    return template;
  },

  // Create test tenant
  createTestTenant: async (overrides = {}) => {
    const Tenant = require('../src/models/Tenant');
    const defaultData = {
      companyName: 'Test Company',
      subdomain: `test-${Date.now()}`,
      contact: {
        primaryEmail: 'test@company.com'
      },
      details: {
        industry: 'meat_processing',
        size: 'small'
      },
      subscription: {
        plan: 'basic',
        status: 'active'
      },
      status: {
        isActive: true,
        isSetupComplete: true
      },
      ...overrides
    };

    const tenant = new Tenant(defaultData);
    await tenant.save();
    return tenant;
  },

  // Enterprise mock generators
  createEnterpriseSOPSubmission: (overrides = {}) => {
    return EnterpriseSOPSubmissionMock.generate(overrides);
  },

  createEnterpriseSOPTemplate: (overrides = {}) => {
    return EnterpriseSOPTemplateMock.generate(overrides);
  },

  createTestScenario: (options = {}) => {
    return EnterpriseMockFactory.createTestScenario(options);
  },

  createAPIResponse: (data, success = true, message = 'Success') => {
    return EnterpriseMockFactory.createAPIResponse(data, success, message);
  }
};

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-testing-purposes-only';
process.env.JWT_EXPIRES_IN = '1h';
