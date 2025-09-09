const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

let mongod;

const setupDevDatabase = async () => {
  try {
    console.log('🚀 Setting up development database...');
    
    // Start MongoDB Memory Server
    mongod = await MongoMemoryServer.create({
      instance: {
        port: 27017, // Use standard MongoDB port
        dbName: 'salix-sop-dev'
      }
    });
    
    const uri = mongod.getUri();
    console.log('✅ MongoDB Memory Server started at:', uri);
    
    // Connect to the database
    await mongoose.connect(uri);
    console.log('✅ Connected to development database');
    
    // Create some sample data
    await createSampleData();
    
    console.log('🎉 Development database setup complete!');
    console.log('📝 You can now run: npm run dev');
    
  } catch (error) {
    console.error('❌ Error setting up development database:', error);
    process.exit(1);
  }
};

const createSampleData = async () => {
  try {
    // Import models
    const User = require('../src/models/User');
    const SOPTemplate = require('../src/models/SOPTemplate');

    // Create sample admin user
    let adminUser = await User.findOne({ email: 'admin@salix.com' });
    if (!adminUser) {
      adminUser = new User({
        name: 'Admin User',
        email: 'admin@salix.com',
        password: 'admin123456', // Will be hashed by the model
        role: 'admin'
      });
      await adminUser.save();
      console.log('✅ Created admin user: admin@salix.com / admin123456');
    }
    
    // Create sample QA user
    const qaExists = await User.findOne({ email: 'qa@salix.com' });
    if (!qaExists) {
      const qa = new User({
        name: 'QA User',
        email: 'qa@salix.com',
        password: 'qa123456',
        role: 'qa'
      });
      await qa.save();
      console.log('✅ Created QA user: qa@salix.com / qa123456');
    }
    
    // Create sample manager user (supervisor equivalent)
    const managerExists = await User.findOne({ email: 'manager@salix.com' });
    if (!managerExists) {
      const manager = new User({
        name: 'Manager User',
        email: 'manager@salix.com',
        password: 'manager123456',
        role: 'manager'
      });
      await manager.save();
      console.log('✅ Created manager user: manager@salix.com / manager123456');
    }

    // Create sample USDA inspector user
    const usdaExists = await User.findOne({ email: 'usda@salix.com' });
    if (!usdaExists) {
      const usda = new User({
        name: 'USDA Inspector',
        email: 'usda@salix.com',
        password: 'usda123456',
        role: 'usda'
      });
      await usda.save();
      console.log('✅ Created USDA user: usda@salix.com / usda123456');
    }
    
    // Create sample SOP template
    const templateExists = await SOPTemplate.findOne({ documentNumber: 'SOP-TEMP-001' });
    if (!templateExists) {
      const template = new SOPTemplate({
        title: 'Cooler Temperature Check',
        description: 'Daily temperature monitoring for cooler units to ensure food safety compliance',
        documentNumber: 'SOP-TEMP-001',
        category: 'sanitation', // Valid category from enum
        formType: 'standard',
        sections: [
          {
            title: 'Temperature Monitoring',
            description: 'Record temperature readings for all cooler units',
            layout: 'standard',
            fields: [
              {
                name: 'temperature',
                type: 'temperature',
                label: 'Temperature (°F)',
                required: true,
                validation: [
                  {
                    type: 'min',
                    value: 32,
                    message: 'Temperature must be at least 32°F'
                  },
                  {
                    type: 'max',
                    value: 40,
                    message: 'Temperature must not exceed 40°F'
                  }
                ]
              },
              {
                name: 'time',
                type: 'time',
                label: 'Check Time',
                required: true
              },
              {
                name: 'inspector',
                type: 'text',
                label: 'Inspector Name',
                required: true
              },
              {
                name: 'notes',
                type: 'textarea',
                label: 'Additional Notes',
                required: false
              }
            ]
          }
        ],
        isActive: true,
        createdBy: adminUser._id, // Use the admin user ID
        reviewFrequency: 'daily',
        usda: {
          required: true,
          regulationReference: '9 CFR 416.2',
          complianceNotes: 'Temperature monitoring for SSOP compliance'
        }
      });
      await template.save();
      console.log('✅ Created sample SOP template: Cooler Temperature Check (SOP-TEMP-001)');
    }
    
  } catch (error) {
    console.error('❌ Error creating sample data:', error);
  }
};

const stopDevDatabase = async () => {
  if (mongod) {
    await mongod.stop();
    console.log('🛑 Development database stopped');
  }
};

// Handle process termination
process.on('SIGINT', async () => {
  await stopDevDatabase();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await stopDevDatabase();
  process.exit(0);
});

// Run setup if this file is executed directly
if (require.main === module) {
  setupDevDatabase();
}

module.exports = {
  setupDevDatabase,
  stopDevDatabase
};
