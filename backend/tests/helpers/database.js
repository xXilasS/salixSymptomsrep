/**
 * 🗄️ DATABASE TEST HELPERS
 * Utilities for setting up and managing test databases
 */

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;
let connection;

/**
 * Setup test database connection
 */
async function setupTestDB(uri = null) {
  try {
    // Use provided URI or create in-memory database
    const mongoUri = uri || await createInMemoryDB();
    
    // Connect to MongoDB
    connection = await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('✅ Test database connected');
    return connection;
  } catch (error) {
    console.error('❌ Test database connection failed:', error);
    throw error;
  }
}

/**
 * Create in-memory MongoDB instance
 */
async function createInMemoryDB() {
  mongoServer = await MongoMemoryServer.create({
    instance: {
      dbName: 'salix-sop-test',
    },
  });
  
  return mongoServer.getUri();
}

/**
 * Cleanup test database
 */
async function cleanupTestDB() {
  try {
    if (connection) {
      await mongoose.connection.dropDatabase();
      await mongoose.connection.close();
    }
    
    if (mongoServer) {
      await mongoServer.stop();
    }
    
    console.log('✅ Test database cleaned up');
  } catch (error) {
    console.error('❌ Test database cleanup failed:', error);
    throw error;
  }
}

/**
 * Clear all collections
 */
async function clearCollections() {
  const collections = mongoose.connection.collections;
  
  for (const key in collections) {
    const collection = collections[key];
    await collection.deleteMany({});
  }
}

/**
 * Seed test data
 */
async function seedTestData() {
  const User = require('../../src/models/User');
  const SOPTemplate = require('../../src/models/SOPTemplate');
  const Location = require('../../src/models/Location');
  const bcrypt = require('bcryptjs');

  // Create test users
  const hashedPassword = await bcrypt.hash('TestPass123!', 12);
  
  const testUsers = await User.create([
    {
      name: 'Admin User',
      email: 'admin@test.com',
      password: hashedPassword,
      legacyRole: 'admin',
      emailVerified: true
    },
    {
      name: 'QA User',
      email: 'qa@test.com',
      password: hashedPassword,
      legacyRole: 'qa',
      emailVerified: true
    },
    {
      name: 'Manager User',
      email: 'manager@test.com',
      password: hashedPassword,
      legacyRole: 'manager',
      emailVerified: true
    }
  ]);

  // Create test location
  const testLocation = await Location.create({
    name: 'Test Facility',
    code: 'TEST001',
    type: 'processing',
    address: {
      street: '123 Test St',
      city: 'Test City',
      state: 'TS',
      zipCode: '12345',
      country: 'USA'
    },
    contact: {
      manager: testUsers[2]._id,
      phone: '555-0123',
      email: 'facility@test.com'
    },
    operations: {
      isActive: true,
      operatingHours: {
        monday: { open: '08:00', close: '17:00' },
        tuesday: { open: '08:00', close: '17:00' },
        wednesday: { open: '08:00', close: '17:00' },
        thursday: { open: '08:00', close: '17:00' },
        friday: { open: '08:00', close: '17:00' }
      }
    }
  });

  // Create test SOP templates
  const testTemplates = await SOPTemplate.create([
    {
      title: 'Daily Sanitation Checklist',
      documentNumber: 'SOP-001',
      category: 'sanitation',
      description: 'Daily cleaning and sanitation procedures',
      version: '1.0',
      isActive: true,
      createdBy: testUsers[0]._id,
      fields: [
        {
          name: 'cleaning_start_time',
          label: 'Cleaning Start Time',
          type: 'time',
          required: true,
          validation: {
            required: true
          }
        },
        {
          name: 'sanitizer_concentration',
          label: 'Sanitizer Concentration (ppm)',
          type: 'number',
          required: true,
          validation: {
            required: true,
            min: 50,
            max: 200
          }
        }
      ]
    },
    {
      title: 'Temperature Monitoring',
      documentNumber: 'SOP-002',
      category: 'monitoring',
      description: 'Equipment temperature monitoring procedures',
      version: '1.0',
      isActive: true,
      createdBy: testUsers[0]._id,
      fields: [
        {
          name: 'equipment_id',
          label: 'Equipment ID',
          type: 'text',
          required: true,
          validation: {
            required: true,
            pattern: '^EQ-[0-9]{3}$'
          }
        },
        {
          name: 'temperature',
          label: 'Temperature (°F)',
          type: 'number',
          required: true,
          validation: {
            required: true,
            min: 32,
            max: 40
          }
        }
      ]
    }
  ]);

  return {
    users: testUsers,
    location: testLocation,
    templates: testTemplates
  };
}

/**
 * Create test user with specific role
 */
async function createTestUser(role = 'qa', overrides = {}) {
  const User = require('../../src/models/User');
  const bcrypt = require('bcryptjs');
  
  const hashedPassword = await bcrypt.hash('TestPass123!', 12);
  
  const userData = {
    name: `Test ${role.charAt(0).toUpperCase() + role.slice(1)}`,
    email: `${role}@test.com`,
    password: hashedPassword,
    legacyRole: role,
    emailVerified: true,
    ...overrides
  };

  return await User.create(userData);
}

/**
 * Generate JWT token for test user
 */
function generateTestToken(userId) {
  const jwt = require('jsonwebtoken');
  
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET || 'test-secret',
    { expiresIn: '24h' }
  );
}

/**
 * Create authenticated request helper
 */
function createAuthenticatedRequest(request, token) {
  return request.set('Authorization', `Bearer ${token}`);
}

/**
 * Wait for database operations to complete
 */
async function waitForDB(ms = 100) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Validate database state
 */
async function validateDBState() {
  const state = {
    connected: mongoose.connection.readyState === 1,
    collections: Object.keys(mongoose.connection.collections),
    documents: {}
  };

  // Count documents in each collection
  for (const collectionName of state.collections) {
    const collection = mongoose.connection.collections[collectionName];
    state.documents[collectionName] = await collection.countDocuments();
  }

  return state;
}

module.exports = {
  setupTestDB,
  createInMemoryDB,
  cleanupTestDB,
  clearCollections,
  seedTestData,
  createTestUser,
  generateTestToken,
  createAuthenticatedRequest,
  waitForDB,
  validateDBState
};
