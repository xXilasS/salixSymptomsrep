#!/usr/bin/env node

/**
 * 🔍 DATABASE CHECKER
 * 
 * Checks what's currently in the MongoDB Atlas database
 */

const mongoose = require('mongoose');
require('dotenv').config();

async function checkDatabase() {
  try {
    console.log('🔗 Connecting to MongoDB Atlas...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB Atlas');

    // Get all collections
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log('\n📊 Collections in database:');
    
    for (const collection of collections) {
      const collectionName = collection.name;
      const count = await mongoose.connection.db.collection(collectionName).countDocuments();
      console.log(`  📁 ${collectionName}: ${count} documents`);
      
      // Show sample documents for key collections
      if (['tenants', 'users', 'soptemplates', 'sopsubmissions'].includes(collectionName) && count > 0) {
        const sample = await mongoose.connection.db.collection(collectionName).findOne();
        console.log(`    Sample: ${JSON.stringify(sample, null, 2).substring(0, 200)}...`);
      }
    }

    // Check specific data
    console.log('\n🔍 Checking specific data...');
    
    // Check tenants
    const Tenant = require('../src/models/Tenant');
    const tenants = await Tenant.find().limit(5);
    console.log(`\n🏢 Tenants (${tenants.length}):`);
    tenants.forEach(tenant => {
      console.log(`  - ${tenant.companyName} (${tenant.subdomain})`);
    });

    // Check users
    const User = require('../src/models/User');
    const users = await User.find().limit(5);
    console.log(`\n👤 Users (${users.length}):`);
    users.forEach(user => {
      console.log(`  - ${user.name} (${user.email}) - Role: ${user.role}`);
    });

    // Check templates
    const SOPTemplate = require('../src/models/SOPTemplate');
    const templates = await SOPTemplate.find().limit(5);
    console.log(`\n📋 SOP Templates (${templates.length}):`);
    templates.forEach(template => {
      console.log(`  - ${template.title} (${template.formType})`);
    });

    // Check submissions
    const SOPSubmission = require('../src/models/SOPSubmission');
    const submissions = await SOPSubmission.find().limit(5);
    console.log(`\n📝 SOP Submissions (${submissions.length}):`);
    submissions.forEach(submission => {
      console.log(`  - ${submission.formData?.submitterName || 'Unknown'} - Status: ${submission.status}`);
    });

  } catch (error) {
    console.error('❌ Error checking database:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

checkDatabase();
