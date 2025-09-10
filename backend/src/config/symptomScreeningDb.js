/**
 * 🩺 Symptom Screening Database Configuration
 * Separate MongoDB connection for the symptom screening system
 */

const mongoose = require('mongoose');

// Create a separate connection for symptom screening
let symptomScreeningConnection = null;

/**
 * Initialize the symptom screening database connection
 */
const connectSymptomScreeningDB = async () => {
  try {
    if (symptomScreeningConnection) {
      console.log('🩺 Symptom Screening DB: Using existing connection');
      return symptomScreeningConnection;
    }

    // Use environment variable or default to separate database
    const dbUri = process.env.SYMPTOM_SCREENING_DB_URI || 
                  process.env.MONGODB_URI?.replace('/salix-sop', '/symptom-screening') ||
                  'mongodb://localhost:27017/symptom-screening';

    console.log('🩺 Symptom Screening DB: Connecting to:', dbUri.replace(/\/\/.*@/, '//***:***@'));

    // Create separate connection
    symptomScreeningConnection = mongoose.createConnection(dbUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      bufferMaxEntries: 0,
      bufferCommands: false,
    });

    // Connection event handlers
    symptomScreeningConnection.on('connected', () => {
      console.log('🩺 Symptom Screening DB: Connected successfully');
    });

    symptomScreeningConnection.on('error', (err) => {
      console.error('🩺 Symptom Screening DB: Connection error:', err);
    });

    symptomScreeningConnection.on('disconnected', () => {
      console.log('🩺 Symptom Screening DB: Disconnected');
    });

    // Wait for connection to be established
    await new Promise((resolve, reject) => {
      symptomScreeningConnection.once('open', resolve);
      symptomScreeningConnection.once('error', reject);
    });

    console.log('🩺 Symptom Screening DB: Connection established');
    return symptomScreeningConnection;

  } catch (error) {
    console.error('🩺 Symptom Screening DB: Failed to connect:', error);
    throw error;
  }
};

/**
 * Get the symptom screening database connection
 */
const getSymptomScreeningDB = () => {
  if (!symptomScreeningConnection) {
    throw new Error('Symptom screening database not connected. Call connectSymptomScreeningDB() first.');
  }
  return symptomScreeningConnection;
};

/**
 * Close the symptom screening database connection
 */
const closeSymptomScreeningDB = async () => {
  if (symptomScreeningConnection) {
    await symptomScreeningConnection.close();
    symptomScreeningConnection = null;
    console.log('🩺 Symptom Screening DB: Connection closed');
  }
};

/**
 * Health check for symptom screening database
 */
const checkSymptomScreeningDBHealth = async () => {
  try {
    if (!symptomScreeningConnection) {
      return { status: 'disconnected', message: 'No connection established' };
    }

    if (symptomScreeningConnection.readyState === 1) {
      // Test the connection with a simple operation
      await symptomScreeningConnection.db.admin().ping();
      return { 
        status: 'healthy', 
        message: 'Connection active and responsive',
        database: symptomScreeningConnection.name,
        readyState: symptomScreeningConnection.readyState
      };
    } else {
      return { 
        status: 'unhealthy', 
        message: 'Connection not ready',
        readyState: symptomScreeningConnection.readyState
      };
    }
  } catch (error) {
    return { 
      status: 'error', 
      message: error.message,
      error: error.name
    };
  }
};

/**
 * Get database statistics
 */
const getSymptomScreeningDBStats = async () => {
  try {
    const db = getSymptomScreeningDB();
    const stats = await db.db.stats();
    
    return {
      database: db.name,
      collections: stats.collections,
      dataSize: stats.dataSize,
      storageSize: stats.storageSize,
      indexes: stats.indexes,
      indexSize: stats.indexSize,
      objects: stats.objects
    };
  } catch (error) {
    console.error('Error getting symptom screening DB stats:', error);
    return null;
  }
};

/**
 * Initialize database with default collections and indexes
 */
const initializeSymptomScreeningDB = async () => {
  try {
    const db = getSymptomScreeningDB();
    
    // Create collections if they don't exist
    const collections = ['users', 'tenants', 'symptomguides', 'screeningsessions', 'screeningresults'];
    
    for (const collectionName of collections) {
      try {
        await db.createCollection(collectionName);
        console.log(`🩺 Created collection: ${collectionName}`);
      } catch (error) {
        if (error.code === 48) {
          // Collection already exists
          console.log(`🩺 Collection already exists: ${collectionName}`);
        } else {
          throw error;
        }
      }
    }

    console.log('🩺 Symptom Screening DB: Initialization complete');
    return true;
  } catch (error) {
    console.error('🩺 Symptom Screening DB: Initialization failed:', error);
    throw error;
  }
};

/**
 * Middleware to ensure symptom screening DB connection
 */
const ensureSymptomScreeningDBConnection = async (req, res, next) => {
  try {
    if (!symptomScreeningConnection || symptomScreeningConnection.readyState !== 1) {
      await connectSymptomScreeningDB();
    }
    
    // Add the connection to the request object for use in controllers
    req.symptomScreeningDB = symptomScreeningConnection;
    next();
  } catch (error) {
    console.error('🩺 Symptom Screening DB: Middleware connection error:', error);
    res.status(500).json({
      success: false,
      message: 'Symptom screening database connection failed',
      error: error.message
    });
  }
};

module.exports = {
  connectSymptomScreeningDB,
  getSymptomScreeningDB,
  closeSymptomScreeningDB,
  checkSymptomScreeningDBHealth,
  getSymptomScreeningDBStats,
  initializeSymptomScreeningDB,
  ensureSymptomScreeningDBConnection
};
