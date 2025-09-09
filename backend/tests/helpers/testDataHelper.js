/**
 * BULLETPROOF TEST DATA HELPER
 * Handles all schema requirements and creates valid test data
 */

const mongoose = require('mongoose');
const User = require('../../src/models/User');
const Role = require('../../src/models/Role');
const Tenant = require('../../src/models/Tenant');
const SOPTemplate = require('../../src/models/SOPTemplate');
const Notification = require('../../src/models/Notification');

class TestDataHelper {
  constructor() {
    this.createdData = {
      tenants: [],
      roles: [],
      users: [],
      templates: [],
      notifications: []
    };
  }

  /**
   * Create a test tenant with all required fields
   */
  async createTestTenant(overrides = {}) {
    const timestamp = Date.now();
    const tenantData = {
      companyName: 'Test Company Inc.',
      subdomain: `test-${timestamp}`,
      contact: {
        primaryEmail: `admin@test-${timestamp}.com`,
        phone: '+1-555-0123',
        website: `https://test-${timestamp}.com`
      },
      address: {
        street: '123 Test Street',
        city: 'Test City',
        state: 'TS',
        zipCode: '12345',
        country: 'US'
      },
      settings: {
        timezone: 'UTC',
        dateFormat: 'MM/DD/YYYY',
        currency: 'USD',
        language: 'en'
      },
      isActive: true,
      ...overrides
    };

    const tenant = await Tenant.create(tenantData);
    this.createdData.tenants.push(tenant._id);
    return tenant;
  }

  /**
   * Create test roles for a tenant
   */
  async createTestRoles(tenantId) {
    const roles = {};
    const timestamp = Date.now();

    // Admin role
    const adminRole = await Role.create({
      name: `admin-${timestamp}`,
      displayName: 'Administrator',
      description: 'Test admin role',
      tenant: tenantId,
      level: 1,
      type: 'tenant',
      isActive: true,
      permissions: [
        { resource: 'users', actions: ['create', 'read', 'update', 'delete'] },
        { resource: 'sop-submissions', actions: ['create', 'read', 'update', 'approve'] },
        { resource: 'notifications', actions: ['create', 'read', 'update', 'delete'] }
      ]
    });
    roles.admin = adminRole;
    this.createdData.roles.push(adminRole._id);

    // QA role
    const qaRole = await Role.create({
      name: `qa-${timestamp}`,
      displayName: 'Quality Assurance',
      description: 'Test QA role',
      tenant: tenantId,
      level: 2,
      type: 'tenant',
      isActive: true,
      permissions: [
        { resource: 'sop-submissions', actions: ['read', 'update', 'approve'] },
        { resource: 'notifications', actions: ['read'] }
      ]
    });
    roles.qa = qaRole;
    this.createdData.roles.push(qaRole._id);

    // User role
    const userRole = await Role.create({
      name: `user-${timestamp}`,
      displayName: 'Standard User',
      description: 'Test user role',
      tenant: tenantId,
      level: 3,
      type: 'tenant',
      isActive: true,
      permissions: [
        { resource: 'sop-submissions', actions: ['create', 'read'] },
        { resource: 'notifications', actions: ['read'] }
      ]
    });
    roles.user = userRole;
    this.createdData.roles.push(userRole._id);

    return roles;
  }

  /**
   * Create a test user with proper role reference
   */
  async createTestUser(roleId, tenantId, overrides = {}) {
    const userData = {
      name: 'Test User',
      email: `test-${Date.now()}@example.com`,
      password: 'password123',
      role: roleId,
      tenant: tenantId,
      isActive: true,
      emailVerified: true,
      ...overrides
    };

    const user = await User.create(userData);
    this.createdData.users.push(user._id);
    return user;
  }

  /**
   * Create a complete test environment
   */
  async createTestEnvironment() {
    // Create tenant
    const tenant = await this.createTestTenant();
    
    // Create roles
    const roles = await this.createTestRoles(tenant._id);
    
    // Create users
    const adminUser = await this.createTestUser(roles.admin._id, tenant._id, {
      name: 'Admin User',
      email: 'admin@test.com'
    });

    const qaUser = await this.createTestUser(roles.qa._id, tenant._id, {
      name: 'QA User',
      email: 'qa@test.com'
    });

    const regularUser = await this.createTestUser(roles.user._id, tenant._id, {
      name: 'Regular User',
      email: 'user@test.com'
    });

    return {
      tenant,
      roles,
      users: {
        admin: adminUser,
        qa: qaUser,
        user: regularUser
      }
    };
  }

  /**
   * Create a test SOP template with valid enum values
   */
  async createTestSOPTemplate(tenantId, createdBy, overrides = {}) {
    const templateData = {
      sopId: `TEST-SOP-${Date.now()}`,
      title: 'Test SOP Template',
      description: 'Test template for testing',
      category: 'sanitation', // Valid enum value from schema
      formType: 'standard', // Valid enum value from schema
      version: 1,
      isActive: true,
      tenant: tenantId,
      createdBy: createdBy,
      sections: [
        {
          title: 'Temperature Monitoring',
          description: 'Record temperature readings',
          layout: 'standard',
          fields: [
            {
              id: 'temperature',
              type: 'temperature',
              label: 'Temperature (°F)',
              required: true,
              validation: [
                { type: 'min', value: 32, message: 'Temperature too low' },
                { type: 'max', value: 212, message: 'Temperature too high' }
              ]
            }
          ]
        }
      ],
      ...overrides
    };

    const template = await SOPTemplate.create(templateData);
    this.createdData.templates.push(template._id);
    return template;
  }

  /**
   * Create a test notification
   */
  async createTestNotification(userId, tenantId, overrides = {}) {
    const notificationData = {
      type: 'sop_submitted',
      title: 'Test Notification',
      message: 'This is a test notification',
      recipients: [{ 
        user: userId, 
        email: 'test@example.com',
        deliveryStatus: 'pending'
      }],
      tenant: tenantId,
      createdBy: userId,
      channels: {
        email: { enabled: true },
        inApp: { enabled: true }
      },
      ...overrides
    };

    const notification = await Notification.create(notificationData);
    this.createdData.notifications.push(notification._id);
    return notification;
  }

  /**
   * Get valid enum values for SOPTemplate
   */
  getValidSOPEnums() {
    return {
      categories: ['sanitation', 'haccp', 'receiving', 'processing', 'packaging', 'shipping', 'other'],
      formTypes: ['standard', 'table', 'grid', 'dynamic', 'complex'],
      reviewFrequencies: ['daily', 'weekly', 'monthly', 'quarterly', 'annually', 'as-needed'],
      fieldTypes: [
        'text', 'textarea', 'number', 'date', 'time', 'datetime',
        'checkbox', 'select', 'radio', 'temperature', 'initials',
        'signature', 'yesno', 'passfail', 'weight', 'lotNumber',
        'table', 'heading', 'divider', 'species', 'fileUpload'
      ],
      layouts: ['standard', 'grid', 'table', 'columns', 'tabs']
    };
  }

  /**
   * Clean up all created test data
   */
  async cleanup() {
    try {
      // Delete ALL test data to prevent conflicts
      await Notification.deleteMany({});
      await SOPTemplate.deleteMany({});
      await User.deleteMany({});
      await Role.deleteMany({});
      await Tenant.deleteMany({});

      // Reset tracking arrays
      this.createdData = {
        tenants: [],
        roles: [],
        users: [],
        templates: [],
        notifications: []
      };
    } catch (error) {
      console.error('Cleanup error:', error);
      // Force cleanup even if some operations fail
      try {
        const collections = await mongoose.connection.db.collections();
        for (let collection of collections) {
          await collection.deleteMany({});
        }
      } catch (cleanupError) {
        console.error('Force cleanup error:', cleanupError);
      }
    }
  }

  /**
   * Create JWT token for testing
   */
  createTestToken(userId) {
    const jwt = require('jsonwebtoken');
    return jwt.sign(
      { id: userId },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );
  }

  /**
   * Mock database connection for tests
   */
  async connectTestDB() {
    const mongoUri = process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/salix-sop-test';
    
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(mongoUri, {
        useNewUrlParser: true,
        useUnifiedTopology: true
      });
    }
  }

  /**
   * Disconnect test database
   */
  async disconnectTestDB() {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  }

  /**
   * Create mock request object for middleware testing
   */
  createMockRequest(user = null, headers = {}) {
    return {
      user,
      headers: {
        'content-type': 'application/json',
        ...headers
      },
      body: {},
      params: {},
      query: {},
      method: 'GET',
      url: '/test'
    };
  }

  /**
   * Create mock response object for middleware testing
   */
  createMockResponse() {
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      send: jest.fn().mockReturnThis(),
      cookie: jest.fn().mockReturnThis(),
      clearCookie: jest.fn().mockReturnThis()
    };
    return res;
  }
}

module.exports = TestDataHelper;
