#!/usr/bin/env node

/**
 * Create Admin User for Template Creation
 */

const mongoose = require('mongoose');
const User = require('../src/models/User');

// MongoDB connection
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/salix-sop-system');
    console.log('✅ MongoDB Connected');
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error);
    process.exit(1);
  }
};

const createAdminUser = async () => {
  try {
    await connectDB();
    
    console.log('🚀 Creating admin user...');
    
    // Check if admin user already exists
    const existingAdmin = await User.findOne({ legacyRole: 'admin' });
    
    if (existingAdmin) {
      console.log('✅ Admin user already exists:', existingAdmin.email);
      return existingAdmin;
    }
    
    // Create admin user
    const adminUser = new User({
      name: 'System Administrator',
      email: 'admin@salix-sop.com',
      password: 'admin123', // Will be hashed by pre-save middleware
      legacyRole: 'admin',
      isActive: true
    });
    
    await adminUser.save();
    console.log('✅ Admin user created:', adminUser.email);
    
    return adminUser;
    
  } catch (error) {
    console.error('❌ Error creating admin user:', error);
  } finally {
    await mongoose.disconnect();
    console.log('📡 Disconnected from MongoDB');
  }
};

// Run the script
if (require.main === module) {
  createAdminUser();
}

module.exports = { createAdminUser };
