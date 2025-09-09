/**
 * Test Setup Verification
 * Ensures our test infrastructure is working correctly
 */

const mongoose = require('mongoose');

describe('Test Setup Verification', () => {
  test('should have database connection', () => {
    expect(mongoose.connection.readyState).toBe(1); // Connected
  });

  test('should have test utilities available', () => {
    expect(global.testUtils).toBeDefined();
    expect(global.testUtils.createTestUser).toBeDefined();
    expect(global.testUtils.createTestSOPTemplate).toBeDefined();
    expect(global.testUtils.createTestTenant).toBeDefined();
  });

  test('should create test user', async () => {
    const user = await global.testUtils.createTestUser({
      email: 'setup-test@example.com'
    });

    expect(user).toBeDefined();
    expect(user.email).toBe('setup-test@example.com');
    expect(user._id).toBeDefined();
  });

  test('should create test tenant', async () => {
    const tenant = await global.testUtils.createTestTenant({
      companyName: 'Setup Test Company',
      subdomain: 'setup-test'
    });

    expect(tenant).toBeDefined();
    expect(tenant.companyName).toBe('Setup Test Company');
    expect(tenant.subdomain).toBe('setup-test');
  });

  test('should create test SOP template', async () => {
    const template = await global.testUtils.createTestSOPTemplate({
      title: 'Setup Test Template',
      formType: 'standard'
    });

    expect(template).toBeDefined();
    expect(template.title).toBe('Setup Test Template');
    expect(template.formType).toBe('standard');
  });

  test('should generate JWT token', () => {
    const userId = new mongoose.Types.ObjectId();
    const token = global.testUtils.generateJWT(userId, 'qa');

    expect(token).toBeDefined();
    expect(typeof token).toBe('string');
    expect(token.length).toBeGreaterThan(0);
  });
});
