const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');

// Load environment variables
dotenv.config();

// Admin user details
const adminUser = {
  name: 'Admin User',
  email: 'admin@albionmeatlocker.com',
  password: 'admin123', // This will be hashed by the User model pre-save hook
  role: 'admin'
};

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(async() => {
    console.log('MongoDB connected for admin user creation');

    try {
      // Check if admin user already exists
      const existingAdmin = await User.findOne({ email: adminUser.email });

      if (existingAdmin) {
        console.log('Admin user already exists');
      } else {
        // Create admin user
        const user = await User.create(adminUser);
        console.log(`Admin user created with ID: ${user._id}`);
      }

      // Create a QA user for testing
      const qaUser = {
        name: 'QA User',
        email: 'qa@albionmeatlocker.com',
        password: 'qa123456',
        role: 'qa'
      };

      const existingQA = await User.findOne({ email: qaUser.email });

      if (existingQA) {
        console.log('QA user already exists');
      } else {
        const user = await User.create(qaUser);
        console.log(`QA user created with ID: ${user._id}`);
      }

      // Create a USDA Inspector user for testing
      const usdaUser = {
        name: 'USDA Inspector',
        email: 'usda@albionmeatlocker.com',
        password: 'usda123456',
        role: 'usda'
      };

      const existingUSDA = await User.findOne({ email: usdaUser.email });

      if (existingUSDA) {
        console.log('USDA user already exists');
      } else {
        const user = await User.create(usdaUser);
        console.log(`USDA user created with ID: ${user._id}`);
      }

      console.log('User initialization completed');
    } catch (error) {
      console.error('Error creating users:', error);
    }

    // Disconnect from MongoDB
    mongoose.disconnect();
  })
  .catch(err => {
    console.error('Error connecting to MongoDB:', err);
    throw new Error(`Error connecting to MongoDB: ${err}`);
  });
