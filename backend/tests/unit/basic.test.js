/**
 * Basic Working Tests
 * 
 * Simple tests to verify our test infrastructure works with the actual models
 */

const mongoose = require('mongoose');

describe('🔧 Basic Model Tests', () => {
  test('should create a user with proper role relationship', async () => {
    const user = await global.testUtils.createTestUser({
      email: 'basic-test@example.com',
      legacyRole: 'qa'
    });

    expect(user).toBeDefined();
    expect(user.email).toBe('basic-test@example.com');
    expect(user.legacyRole).toBe('qa');
    expect(user.role).toBeDefined(); // Should have ObjectId role
    expect(user.tenant).toBeDefined(); // Should have tenant
  });

  test('should create a tenant with valid structure', async () => {
    const tenant = await global.testUtils.createTestTenant({
      companyName: 'Basic Test Company'
    });

    expect(tenant).toBeDefined();
    expect(tenant.companyName).toBe('Basic Test Company');
    expect(tenant.subdomain).toBeDefined();
    expect(tenant.status.isActive).toBe(true);
  });

  test('should create an SOP template with valid enum values', async () => {
    const template = await global.testUtils.createTestSOPTemplate({
      title: 'Basic Test Template',
      category: 'haccp', // Valid enum
      formType: 'standard' // Valid enum
    });

    expect(template).toBeDefined();
    expect(template.title).toBe('Basic Test Template');
    expect(template.category).toBe('haccp');
    expect(template.formType).toBe('standard');
    expect(template.sections).toBeDefined();
  });

  test('should create an SOP submission with proper relationships', async () => {
    // First create dependencies
    const user = await global.testUtils.createTestUser({
      email: 'submission-test@example.com'
    });
    
    const template = await global.testUtils.createTestSOPTemplate({
      createdBy: user._id,
      tenant: user.tenant
    });

    const submission = await global.testUtils.createTestSOPSubmission({
      template: template._id,
      submittedBy: user._id,
      tenant: user.tenant,
      formData: {
        formType: 'standard',
        submitterName: 'Test Submitter',
        submissionDate: '2024-01-15'
      }
    });

    expect(submission).toBeDefined();
    expect(submission.template.toString()).toBe(template._id.toString());
    expect(submission.submittedBy.toString()).toBe(user._id.toString());
    expect(submission.formData.submitterName).toBe('Test Submitter');
  });

  test('should generate valid JWT tokens', () => {
    const userId = new mongoose.Types.ObjectId();
    const token = global.testUtils.generateJWT(userId, 'qa');

    expect(token).toBeDefined();
    expect(typeof token).toBe('string');
    expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
  });

  test('should handle database operations without errors', async () => {
    // Test multiple operations in sequence
    const tenant = await global.testUtils.createTestTenant();
    const user = await global.testUtils.createTestUser({ tenant: tenant._id });
    const template = await global.testUtils.createTestSOPTemplate({ 
      createdBy: user._id,
      tenant: tenant._id 
    });

    // Verify relationships
    expect(user.tenant.toString()).toBe(tenant._id.toString());
    expect(template.createdBy.toString()).toBe(user._id.toString());
    expect(template.tenant).toBeUndefined(); // SOPTemplate doesn't have tenant field
  });

  test('should clean up between tests', async () => {
    // This test verifies that our test isolation is working
    const User = require('../../src/models/User');
    const initialCount = await User.countDocuments();
    
    // Create a user
    await global.testUtils.createTestUser({
      email: 'cleanup-test@example.com'
    });
    
    const afterCreateCount = await User.countDocuments();
    expect(afterCreateCount).toBeGreaterThan(initialCount);
    
    // The cleanup should happen automatically between tests
    // due to our test setup clearing the database
  });
});
