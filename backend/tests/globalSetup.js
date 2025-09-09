/**
 * GLOBAL TEST SETUP
 * Runs once before all test suites
 */

const { setupTestDB } = require('./helpers/db');

module.exports = async () => {
  console.log('🚀 Starting global test setup...');
  
  // Set test environment variables
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-secret-key-for-testing';
  process.env.JWT_COOKIE_EXPIRE = '7';
  process.env.DISABLE_SECURITY_MONITORING = 'true';
  process.env.DISABLE_RATE_LIMITING = 'true';
  
  // Setup test database
  await setupTestDB();
  
  console.log('✅ Global test setup completed');
};
