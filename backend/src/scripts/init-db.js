const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');
const SOPTemplate = require('../models/SOPTemplate');
const SOPSubmission = require('../models/SOPSubmission');

// Load environment variables
dotenv.config();

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('MongoDB connected for initialization');

    // Create indexes
    console.log('Creating indexes...');

    // User indexes
    User.collection.createIndex({ email: 1 }, { unique: true });
    User.collection.createIndex({ role: 1 });

    // SOP Template indexes
    SOPTemplate.collection.createIndex({ documentNumber: 1 });
    SOPTemplate.collection.createIndex({ createdBy: 1 });
    SOPTemplate.collection.createIndex({ isActive: 1 });

    // SOP Submission indexes
    SOPSubmission.collection.createIndex({ submittedBy: 1, status: 1 });
    SOPSubmission.collection.createIndex({ template: 1 });
    SOPSubmission.collection.createIndex({ status: 1 });

    console.log('Indexes created successfully');
    mongoose.disconnect();
  })
  .catch(err => {
    console.error('Error connecting to MongoDB:', err);
    throw new Error(`Error connecting to MongoDB: ${err}`);
  });
