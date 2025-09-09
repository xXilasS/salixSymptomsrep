const mongoose = require('mongoose');
const { logSecurityEvent, logDatabaseOperation } = require('../utils/logger');

const connectDB = async() => {
  try {
    // Enhanced security configuration for MongoDB
    const options = {
      maxPoolSize: 10, // Maintain up to 10 socket connections
      serverSelectionTimeoutMS: 5000, // Keep trying to send operations for 5 seconds
      socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
      family: 4, // Use IPv4, skip trying IPv6
      bufferCommands: false, // Disable mongoose buffering
      maxIdleTimeMS: 30000, // Close connections after 30 seconds of inactivity
      retryWrites: true, // Enable retryable writes
      w: 'majority', // Write concern - wait for majority of replica set members
      readPreference: 'primary', // Read from primary only for consistency
      readConcern: { level: 'majority' }, // Read concern for consistency
      compressors: ['zlib'], // Enable compression
      zlibCompressionLevel: 6 // Compression level
    };

    const startTime = Date.now();
    const conn = await mongoose.connect(process.env.MONGODB_URI, options);
    const duration = Date.now() - startTime;

    // Log successful connection
    logDatabaseOperation('connect', 'mongodb', duration);
    console.log(`MongoDB Connected: ${conn.connection.host}`);

    // Set up connection event handlers for security monitoring
    mongoose.connection.on('error', (error) => {
      logSecurityEvent('Database connection error', {
        error: error.message,
        host: conn.connection.host
      });
    });

    mongoose.connection.on('disconnected', () => {
      logSecurityEvent('Database disconnected', {
        host: conn.connection.host,
        timestamp: new Date().toISOString()
      });
    });

    mongoose.connection.on('reconnected', () => {
      logSecurityEvent('Database reconnected', {
        host: conn.connection.host,
        timestamp: new Date().toISOString()
      });
    });

    // Enable strict mode for additional security
    mongoose.set('strict', true);
    mongoose.set('strictQuery', true);

    // Disable automatic index creation in production
    if (process.env.NODE_ENV === 'production') {
      mongoose.set('autoIndex', false);
    }

    return conn;
  } catch (error) {
    logSecurityEvent('Database connection failed', {
      error: error.message,
      uri: process.env.MONGODB_URI ? 'URI provided' : 'No URI provided'
    });
    
    console.error(`Error: ${error.message}`);
    throw new Error(`MongoDB connection error: ${error.message}`);
  }
};

module.exports = connectDB;
