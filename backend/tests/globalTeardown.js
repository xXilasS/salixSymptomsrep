/**
 * GLOBAL TEST TEARDOWN
 * Runs once after all test suites
 */

const { disconnectTestDB } = require('./helpers/db');

module.exports = async () => {
  console.log('🧹 Starting global test teardown...');
  
  // Disconnect test database
  await disconnectTestDB();
  
  console.log('✅ Global test teardown completed');
};
