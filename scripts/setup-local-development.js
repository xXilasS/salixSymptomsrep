#!/usr/bin/env node

/**
 * 🚀 Local Development Setup Script
 * Sets up both Salix SOP and Symptom Screening databases with sample data
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });

// Import database configurations
const { connectSymptomScreeningDB, initializeSymptomScreeningDB } = require('../backend/src/config/symptomScreeningDb');

// Import models
const getScreeningUserModel = require('../backend/src/models/screening/User');
const getScreeningTenantModel = require('../backend/src/models/screening/Tenant');

// Sample data
const { sampleGuides } = require('./create-sample-screening-guides');

console.log('🚀 Starting Local Development Setup...\n');

async function setupMainDatabase() {
  console.log('📊 Setting up main Salix SOP database...');
  
  try {
    // Connect to main database
    const mainDbUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/salix-sop';
    console.log('Connecting to main database:', mainDbUri);
    
    await mongoose.connect(mainDbUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('✅ Connected to main Salix SOP database');
    
    // Check if we have existing data
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log(`📋 Found ${collections.length} collections in main database`);
    
    if (collections.length > 0) {
      console.log('📊 Main database already has data - skipping initialization');
    } else {
      console.log('🔧 Main database is empty - you may want to run existing setup scripts');
    }
    
    return true;
  } catch (error) {
    console.error('❌ Error setting up main database:', error.message);
    return false;
  }
}

async function setupSymptomScreeningDatabase() {
  console.log('\n🩺 Setting up Symptom Screening database...');
  
  try {
    // Connect to symptom screening database
    const screeningDb = await connectSymptomScreeningDB();
    console.log('✅ Connected to Symptom Screening database');
    
    // Initialize database structure
    await initializeSymptomScreeningDB();
    console.log('✅ Initialized Symptom Screening database structure');
    
    // Get models
    const ScreeningUser = getScreeningUserModel();
    const ScreeningTenant = getScreeningTenantModel();
    
    // Create default tenant
    console.log('🏢 Creating default tenant...');
    
    let defaultTenant = await ScreeningTenant.findOne({ slug: 'salix-demo' });
    
    if (!defaultTenant) {
      defaultTenant = new ScreeningTenant({
        name: process.env.DEFAULT_TENANT_NAME || 'Salix Demo',
        slug: process.env.DEFAULT_TENANT_SLUG || 'salix-demo',
        description: 'Default tenant for Salix SOP and Symptom Screening demonstration',
        organization: {
          type: 'food-safety',
          industry: 'Meat Processing',
          size: 'medium',
          country: 'United States',
          timezone: 'America/New_York'
        },
        contact: {
          email: process.env.ADMIN_EMAIL || 'admin@salix.local',
          phone: '+1-555-0123',
          address: {
            street: '123 Processing Plant Rd',
            city: 'Meatville',
            state: 'TX',
            zipCode: '12345',
            country: 'United States'
          }
        },
        subscription: {
          plan: 'professional',
          status: 'active',
          maxUsers: 50,
          maxScreenings: 1000
        },
        features: {
          customGuides: true,
          analytics: true,
          apiAccess: true,
          whiteLabeling: false,
          ssoIntegration: false
        }
      });
      
      await defaultTenant.save();
      console.log('✅ Created default tenant:', defaultTenant.name);
    } else {
      console.log('✅ Default tenant already exists:', defaultTenant.name);
    }
    
    // Create admin user
    console.log('👤 Creating admin user...');
    
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@salix.local';
    let adminUser = await ScreeningUser.findOne({ email: adminEmail });
    
    if (!adminUser) {
      adminUser = new ScreeningUser({
        name: process.env.ADMIN_NAME || 'System Administrator',
        email: adminEmail,
        password: process.env.ADMIN_PASSWORD || 'Admin123!',
        role: 'admin',
        isActive: true,
        emailVerified: true,
        profile: {
          firstName: 'System',
          lastName: 'Administrator',
          title: 'System Administrator',
          department: 'IT',
          phone: '+1-555-0100'
        },
        tenant: defaultTenant._id,
        preferences: {
          language: 'en',
          timezone: 'America/New_York',
          notifications: {
            email: true,
            push: true
          }
        }
      });
      
      await adminUser.save();
      console.log('✅ Created admin user:', adminUser.email);
    } else {
      console.log('✅ Admin user already exists:', adminUser.email);
    }
    
    // Create sample users
    console.log('👥 Creating sample users...');
    
    const sampleUsers = [
      {
        name: 'Quality Assurance Manager',
        email: 'qa@salix.local',
        password: 'QA123!',
        role: 'qa',
        profile: {
          firstName: 'Quality',
          lastName: 'Manager',
          title: 'QA Manager',
          department: 'Quality Assurance'
        }
      },
      {
        name: 'Safety Manager',
        email: 'safety@salix.local',
        password: 'Safety123!',
        role: 'safety-manager',
        profile: {
          firstName: 'Safety',
          lastName: 'Manager',
          title: 'Safety Manager',
          department: 'Safety'
        }
      },
      {
        name: 'Plant Worker',
        email: 'worker@salix.local',
        password: 'Worker123!',
        role: 'user',
        profile: {
          firstName: 'Plant',
          lastName: 'Worker',
          title: 'Production Worker',
          department: 'Production'
        }
      }
    ];
    
    for (const userData of sampleUsers) {
      const existingUser = await ScreeningUser.findOne({ email: userData.email });
      if (!existingUser) {
        const user = new ScreeningUser({
          ...userData,
          isActive: true,
          emailVerified: true,
          tenant: defaultTenant._id,
          preferences: {
            language: 'en',
            timezone: 'America/New_York',
            notifications: {
              email: true,
              push: true
            }
          }
        });
        
        await user.save();
        console.log(`✅ Created user: ${user.email} (${user.role})`);
      } else {
        console.log(`✅ User already exists: ${userData.email}`);
      }
    }
    
    // Update tenant user count
    const userCount = await ScreeningUser.countDocuments({ tenant: defaultTenant._id, isActive: true });
    defaultTenant.usage.totalUsers = userCount;
    await defaultTenant.save();
    
    console.log(`✅ Updated tenant user count: ${userCount}`);
    
    return { tenant: defaultTenant, adminUser };
    
  } catch (error) {
    console.error('❌ Error setting up Symptom Screening database:', error.message);
    throw error;
  }
}

async function createSampleScreeningGuides(tenant, adminUser) {
  console.log('\n📋 Creating sample screening guides...');
  
  try {
    // Import the SymptomGuide model
    const { getSymptomScreeningDB } = require('../backend/src/config/symptomScreeningDb');
    const db = getSymptomScreeningDB();
    
    // Define the schema inline since we're in a setup script
    const mongoose = require('mongoose');
    const SymptomGuideSchema = new mongoose.Schema({
      id: { type: String, required: true, unique: true },
      title: { type: String, required: true },
      description: String,
      category: { type: String, required: true },
      synonyms: [String],
      keywords: [String],
      questions: [{
        id: String,
        prompt: String,
        type: String,
        answers: [{
          label: String,
          next: String,
          dispositionTag: String,
          priority: Number
        }],
        required: Boolean,
        helpText: String
      }],
      estimatedDuration: Number,
      priority: Number,
      isActive: { type: Boolean, default: true },
      isPublished: { type: Boolean, default: true },
      createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant' },
      regulatoryCompliance: {
        required: Boolean,
        standards: [String],
        notes: String
      }
    }, { timestamps: true });
    
    const SymptomGuide = db.model('SymptomGuide', SymptomGuideSchema);
    
    // Clear existing sample guides
    await SymptomGuide.deleteMany({ 
      id: { $in: sampleGuides.map(g => g.id) }
    });
    
    // Create new guides
    for (const guideData of sampleGuides) {
      const guide = new SymptomGuide({
        ...guideData,
        createdBy: adminUser._id,
        tenant: tenant._id,
        regulatoryCompliance: {
          required: guideData.category === 'food-safety' || guideData.category === 'compliance' || guideData.category === 'haccp-process',
          standards: guideData.category === 'food-safety' ? ['USDA', 'HACCP'] : 
                    guideData.category === 'compliance' ? ['USDA'] :
                    guideData.category === 'haccp-process' ? ['HACCP', 'FDA'] : [],
          notes: `Sample ${guideData.category} screening guide for demonstration purposes`
        }
      });
      
      await guide.save();
      console.log(`✅ Created guide: ${guide.title}`);
    }
    
    console.log(`✅ Created ${sampleGuides.length} sample screening guides`);
    
  } catch (error) {
    console.error('❌ Error creating sample guides:', error.message);
    throw error;
  }
}

async function main() {
  try {
    console.log('🔍 Checking MongoDB connection...');
    
    // Setup main database
    const mainDbSuccess = await setupMainDatabase();
    if (!mainDbSuccess) {
      console.error('❌ Failed to setup main database');
      process.exit(1);
    }
    
    // Setup symptom screening database
    const { tenant, adminUser } = await setupSymptomScreeningDatabase();
    
    // Create sample screening guides
    await createSampleScreeningGuides(tenant, adminUser);
    
    console.log('\n🎉 Local Development Setup Complete!');
    console.log('\n📊 Summary:');
    console.log('✅ Main Salix SOP Database: Connected');
    console.log('✅ Symptom Screening Database: Initialized');
    console.log('✅ Default Tenant: Created');
    console.log('✅ Admin User: Created');
    console.log('✅ Sample Users: Created');
    console.log('✅ Sample Screening Guides: Created');
    
    console.log('\n🔑 Login Credentials:');
    console.log('Admin: admin@salix.local / Admin123!');
    console.log('QA Manager: qa@salix.local / QA123!');
    console.log('Safety Manager: safety@salix.local / Safety123!');
    console.log('Worker: worker@salix.local / Worker123!');
    
    console.log('\n🚀 Next Steps:');
    console.log('1. Start the backend: cd backend && npm run dev');
    console.log('2. Start the frontend: cd frontend && npm run dev');
    console.log('3. Open http://localhost:3000 in your browser');
    console.log('4. Login and navigate to "Symptom Screening"');
    
  } catch (error) {
    console.error('\n❌ Setup failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  } finally {
    // Close database connections
    try {
      await mongoose.disconnect();
      const { closeSymptomScreeningDB } = require('../backend/src/config/symptomScreeningDb');
      await closeSymptomScreeningDB();
      console.log('\n🔌 Database connections closed');
    } catch (error) {
      console.error('Error closing connections:', error.message);
    }
  }
}

// Run the setup
if (require.main === module) {
  main();
}

module.exports = { main };
