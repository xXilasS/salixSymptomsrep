const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../src/models/User');
const SOPTemplate = require('../src/models/SOPTemplate');
const SOPSubmission = require('../src/models/SOPSubmission');
require('dotenv').config();

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/albion-sop-system');
    console.log('✅ MongoDB connected for seeding');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

const seedData = async () => {
  try {
    console.log('🌱 Starting data seeding...');

    // Clear existing data
    await User.deleteMany({});
    await SOPTemplate.deleteMany({});
    await SOPSubmission.deleteMany({});
    console.log('🗑️  Cleared existing data');

    // Create users
    const salt = await bcrypt.genSalt(10);

    const users = [
      {
        name: 'Admin User',
        email: 'admin@albionmeatlocker.com',
        password: await bcrypt.hash('admin123', salt),
        role: 'admin'
      },
      {
        name: 'John Doe',
        email: 'john@albionmeatlocker.com',
        password: await bcrypt.hash('qa123', salt),
        role: 'qa'
      },
      {
        name: 'Jane Smith',
        email: 'jane@albionmeatlocker.com',
        password: await bcrypt.hash('qa123', salt),
        role: 'qa'
      },
      {
        name: 'Mike Johnson',
        email: 'mike@albionmeatlocker.com',
        password: await bcrypt.hash('qa123', salt),
        role: 'qa'
      },
      {
        name: 'USDA Inspector',
        email: 'usda@albionmeatlocker.com',
        password: await bcrypt.hash('usda123', salt),
        role: 'usda'
      }
    ];

    const createdUsers = await User.insertMany(users);
    console.log('👥 Created users');

    // Create SOP templates
    const templates = [
      {
        title: 'Meat Processing',
        description: 'Standard operating procedure for meat processing',
        documentNumber: 'SOP-001',
        version: '1.0',
        category: 'processing',
        sections: [
          {
            id: 'purpose-1',
            title: 'Purpose',
            description: 'This SOP outlines the procedures for meat processing',
            order: 1,
            fields: []
          }
        ],
        createdBy: createdUsers[0]._id
      },
      {
        title: 'Packaging',
        description: 'Standard operating procedure for packaging',
        documentNumber: 'SOP-002',
        version: '1.0',
        category: 'packaging',
        sections: [
          {
            id: 'purpose-2',
            title: 'Purpose',
            description: 'This SOP outlines the procedures for packaging',
            order: 1,
            fields: []
          }
        ],
        createdBy: createdUsers[0]._id
      },
      {
        title: 'Storage',
        description: 'Standard operating procedure for storage',
        documentNumber: 'SOP-003',
        version: '1.0',
        category: 'other',
        sections: [
          {
            id: 'purpose-3',
            title: 'Purpose',
            description: 'This SOP outlines the procedures for storage',
            order: 1,
            fields: []
          }
        ],
        createdBy: createdUsers[0]._id
      },
      {
        title: 'Freezer Maintenance',
        description: 'Standard operating procedure for freezer maintenance',
        documentNumber: 'SOP-004',
        version: '1.0',
        category: 'other',
        sections: [
          {
            id: 'purpose-4',
            title: 'Purpose',
            description: 'This SOP outlines the procedures for freezer maintenance',
            order: 1,
            fields: []
          }
        ],
        createdBy: createdUsers[0]._id
      },
      {
        title: 'Meat Grinding',
        description: 'Standard operating procedure for meat grinding',
        documentNumber: 'SOP-005',
        version: '1.0',
        category: 'processing',
        sections: [
          {
            id: 'purpose-5',
            title: 'Purpose',
            description: 'This SOP outlines the procedures for meat grinding',
            order: 1,
            fields: []
          }
        ],
        createdBy: createdUsers[0]._id
      }
    ];

    const createdTemplates = await SOPTemplate.insertMany(templates);
    console.log('📋 Created SOP templates');

    // Create SOP submissions with various statuses
    const submissions = [
      {
        template: createdTemplates[0]._id,
        submittedBy: createdUsers[1]._id,
        status: 'approved',
        formData: { temperature: '35°F', time: '2 hours' },
        version: 1,
        documentNumber: 'SOP-001',
        submissionDate: new Date('2023-05-15'),
        reviewedBy: createdUsers[0]._id,
        reviewDate: new Date('2023-05-16'),
        reviewComments: 'Approved - meets all requirements'
      },
      {
        template: createdTemplates[1]._id,
        submittedBy: createdUsers[2]._id,
        status: 'submitted',
        formData: { packages: 100, weight: '50 lbs' },
        version: 1,
        documentNumber: 'SOP-002',
        submissionDate: new Date('2023-05-16')
      },
      {
        template: createdTemplates[2]._id,
        submittedBy: createdUsers[3]._id,
        status: 'in-review',
        formData: { temperature: '32°F', humidity: '85%' },
        version: 1,
        documentNumber: 'SOP-003',
        submissionDate: new Date('2023-05-20'),
        reviewedBy: createdUsers[0]._id,
        reviewDate: new Date('2023-05-21')
      },
      {
        template: createdTemplates[3]._id,
        submittedBy: createdUsers[1]._id,
        status: 'rejected',
        formData: { maintenance: 'weekly', checklist: 'incomplete' },
        version: 1,
        documentNumber: 'SOP-004',
        submissionDate: new Date('2023-05-22'),
        reviewedBy: createdUsers[0]._id,
        reviewDate: new Date('2023-05-23'),
        reviewComments: 'Incomplete checklist - please resubmit with all items completed'
      },
      {
        template: createdTemplates[4]._id,
        submittedBy: createdUsers[2]._id,
        status: 'submitted',
        formData: { grind_size: 'medium', batch_size: '25 lbs' },
        version: 1,
        documentNumber: 'SOP-005',
        submissionDate: new Date('2023-05-25')
      },
      // Additional submissions for better stats
      {
        template: createdTemplates[0]._id,
        submittedBy: createdUsers[3]._id,
        status: 'approved',
        formData: { temperature: '36°F', time: '1.5 hours' },
        version: 1,
        documentNumber: 'SOP-001',
        submissionDate: new Date('2023-05-10'),
        reviewedBy: createdUsers[0]._id,
        reviewDate: new Date('2023-05-11'),
        reviewComments: 'Approved'
      },
      {
        template: createdTemplates[1]._id,
        submittedBy: createdUsers[1]._id,
        status: 'approved',
        formData: { packages: 75, weight: '40 lbs' },
        version: 1,
        documentNumber: 'SOP-002',
        submissionDate: new Date('2023-05-12'),
        reviewedBy: createdUsers[0]._id,
        reviewDate: new Date('2023-05-13'),
        reviewComments: 'Approved'
      },
      {
        template: createdTemplates[2]._id,
        submittedBy: createdUsers[2]._id,
        status: 'requires-correction',
        formData: { temperature: '30°F', humidity: '90%' },
        version: 1,
        documentNumber: 'SOP-003',
        submissionDate: new Date('2023-05-14'),
        reviewedBy: createdUsers[0]._id,
        reviewDate: new Date('2023-05-15'),
        reviewComments: 'Temperature too low - please adjust and resubmit'
      },
      // More submissions to get good stats
      {
        template: createdTemplates[0]._id,
        submittedBy: createdUsers[1]._id,
        status: 'approved',
        formData: { temperature: '34°F', time: '2.5 hours' },
        version: 1,
        documentNumber: 'SOP-001'
      },
      {
        template: createdTemplates[1]._id,
        submittedBy: createdUsers[2]._id,
        status: 'approved',
        formData: { packages: 120, weight: '60 lbs' },
        version: 1,
        documentNumber: 'SOP-002'
      },
      {
        template: createdTemplates[2]._id,
        submittedBy: createdUsers[3]._id,
        status: 'approved',
        formData: { temperature: '33°F', humidity: '80%' },
        version: 1,
        documentNumber: 'SOP-003'
      },
      {
        template: createdTemplates[3]._id,
        submittedBy: createdUsers[1]._id,
        status: 'approved',
        formData: { maintenance: 'weekly', checklist: 'complete' },
        version: 1,
        documentNumber: 'SOP-004'
      },
      {
        template: createdTemplates[4]._id,
        submittedBy: createdUsers[2]._id,
        status: 'approved',
        formData: { grind_size: 'fine', batch_size: '30 lbs' },
        version: 1,
        documentNumber: 'SOP-005'
      },
      // Some pending submissions
      {
        template: createdTemplates[0]._id,
        submittedBy: createdUsers[3]._id,
        status: 'submitted',
        formData: { temperature: '35°F', time: '2 hours' },
        version: 1,
        documentNumber: 'SOP-001'
      },
      {
        template: createdTemplates[1]._id,
        submittedBy: createdUsers[1]._id,
        status: 'in-review',
        formData: { packages: 90, weight: '45 lbs' },
        version: 1,
        documentNumber: 'SOP-002'
      }
    ];

    await SOPSubmission.insertMany(submissions);
    console.log('📝 Created SOP submissions');

    console.log('✅ Data seeding completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`👥 Users: ${users.length}`);
    console.log(`📋 Templates: ${templates.length}`);
    console.log(`📝 Submissions: ${submissions.length}`);
    console.log('\n🔑 Login credentials:');
    console.log('Admin: admin@albionmeatlocker.com / admin123');
    console.log('QA: john@albionmeatlocker.com / qa123');
    console.log('USDA: usda@albionmeatlocker.com / usda123');

  } catch (error) {
    console.error('❌ Error seeding data:', error);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
};

// Run seeding
connectDB().then(() => {
  seedData();
});
