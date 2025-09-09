/**
 * CENTRALIZED DATABASE TEST HELPERS
 * Singleton pattern for MongoDB connections in tests
 */

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;
let isConnected = false;

/**
 * Setup test database - singleton pattern with fallback
 */
async function setupTestDB() {
  try {
    // If already connected, don't reconnect
    if (isConnected && mongoose.connection.readyState === 1) {
      return;
    }

    // Close any existing connections
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }

    let uri;

    try {
      // Try to create in-memory MongoDB instance
      if (!mongoServer) {
        mongoServer = await MongoMemoryServer.create({
          binary: {
            version: '4.4.0' // Use even older version for better compatibility
          },
          instance: {
            dbName: 'salix-sop-test'
          }
        });
      }
      uri = mongoServer.getUri();
      console.log('✅ Using in-memory MongoDB for tests');
    } catch (memoryServerError) {
      console.warn('⚠️ In-memory MongoDB failed, using fallback database');
      // Fallback to a test database URI
      uri = process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/salix-sop-test';
    }

    // Connect to the database
    await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });

    isConnected = true;
    console.log('✅ Test database connected');
  } catch (error) {
    console.error('❌ Test database setup failed:', error);
    throw error;
  }
}

/**
 * Cleanup test database
 */
async function cleanupTestDB() {
  try {
    if (mongoose.connection.readyState !== 0 && mongoose.connection.db) {
      // Clear all collections
      const collections = await mongoose.connection.db.collections();
      for (let collection of collections) {
        await collection.deleteMany({});
      }
    }
  } catch (error) {
    // Silently fail cleanup in tests to avoid noise
    if (process.env.NODE_ENV !== 'test') {
      console.error('❌ Test database cleanup failed:', error);
    }
  }
}

/**
 * Disconnect and stop test database
 */
async function disconnectTestDB() {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    
    if (mongoServer) {
      await mongoServer.stop();
      mongoServer = null;
    }
    
    isConnected = false;
    console.log('✅ Test database disconnected');
  } catch (error) {
    console.error('❌ Test database disconnect failed:', error);
  }
}

/**
 * Get test database connection status
 */
function getConnectionStatus() {
  return {
    isConnected,
    mongooseState: mongoose.connection.readyState,
    hasMongoServer: !!mongoServer
  };
}

/**
 * Force reset connection (for problematic tests)
 */
async function forceResetConnection() {
  try {
    await disconnectTestDB();
    await setupTestDB();
  } catch (error) {
    console.error('❌ Force reset failed:', error);
    throw error;
  }
}

module.exports = {
  setupTestDB,
  cleanupTestDB,
  disconnectTestDB,
  getConnectionStatus,
  forceResetConnection
};
