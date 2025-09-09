const mongoose = require('mongoose');
const SOPTemplate = require('../src/models/SOPTemplate');
const SOPSubmission = require('../src/models/SOPSubmission');
const User = require('../src/models/User');
const Role = require('../src/models/Role');
const Tenant = require('../src/models/Tenant');
const bcrypt = require('bcryptjs');

// MongoDB connection string
const MONGODB_URI = 'mongodb+srv://willowstechs:yEK4XnFYXam48OAV@salix-production.zo75fbg.mongodb.net/?retryWrites=true&w=majority&appName=salix-production';

const seedRealData = async () => {
  try {
    console.log('🔗 Connecting to MongoDB Atlas...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB Atlas');

    // Clear existing data (optional - comment out if you want to keep existing data)
    console.log('🧹 Clearing existing data...');
    await SOPSubmission.deleteMany({});
    await SOPTemplate.deleteMany({});
    await User.deleteMany({});
    await Role.deleteMany({});
    // Create a default tenant and location for the seeding
    const Location = require('../src/models/Location');

    await Location.deleteMany({});

    // Get existing tenant or create default tenant
    console.log('🏢 Getting existing tenant...');
    let defaultTenant = await Tenant.findOne({ subdomain: 'salix' });

    if (!defaultTenant) {
      console.log('🏢 Creating default tenant...');
      defaultTenant = await Tenant.create({
        name: 'Salix SOP System',
        companyName: 'Salix Technologies',
        subdomain: 'salix',
        domain: 'salix.com',
        contact: {
          primaryEmail: 'admin@salix.com',
          phone: '555-123-4567'
        },
        isActive: true
      });
    } else {
      console.log('✅ Using existing tenant:', defaultTenant.companyName);
    }

    const defaultLocation = await Location.create({
      name: 'Main Facility',
      code: 'MAIN001',
      type: 'meat_processing',
      address: {
        street: '123 Main St',
        city: 'Anytown',
        state: 'ST',
        zipCode: '12345'
      },
      tenant: defaultTenant._id,
      operations: {
        isActive: true
      }
    });

    // Create roles first
    console.log('🔑 Creating roles...');
    const adminRole = await Role.create({
      name: 'admin',
      displayName: 'Administrator',
      description: 'Full system access',
      tenant: defaultTenant._id,
      level: 1,
      type: 'system'
    });

    const qaRole = await Role.create({
      name: 'qa',
      displayName: 'Quality Assurance',
      description: 'Quality control and assurance',
      tenant: defaultTenant._id,
      level: 3,
      type: 'system'
    });

    const managerRole = await Role.create({
      name: 'manager',
      displayName: 'Manager',
      description: 'Management level access',
      tenant: defaultTenant._id,
      level: 2,
      type: 'system'
    });

    const operatorRole = await Role.create({
      name: 'operator',
      displayName: 'Operator',
      description: 'Basic operational access',
      tenant: defaultTenant._id,
      level: 5,
      type: 'system'
    });

    const inspectorRole = await Role.create({
      name: 'inspector',
      displayName: 'Inspector',
      description: 'Quality inspection access',
      tenant: defaultTenant._id,
      level: 4,
      type: 'system'
    });

    // Create admin user
    console.log('👤 Creating admin user...');
    const adminUser = await User.create({
      name: 'Admin User',
      email: 'admin@salix.com',
      password: 'admin123', // Let the User model handle hashing
      role: adminRole._id,
      isActive: true
    });

    // Create additional users
    const users = await User.create([
      {
        name: 'John Doe',
        email: 'john@salix.com',
        password: 'password123', // Let the User model handle hashing
        role: qaRole._id,
        isActive: true
      },
      {
        name: 'Jane Smith',
        email: 'jane@salix.com',
        password: 'password123', // Let the User model handle hashing
        role: managerRole._id,
        isActive: true
      },
      {
        name: 'Mike Johnson',
        email: 'mike@salix.com',
        password: 'password123', // Let the User model handle hashing
        role: inspectorRole._id,
        isActive: true
      }
    ]);

    console.log('📋 Creating SOP Templates...');
    const templates = await SOPTemplate.create([
      {
        title: 'Meat Processing',
        documentNumber: 'SOP-001',
        category: 'processing',
        description: 'Standard operating procedure for meat processing',
        version: 1,
        isActive: true,
        createdBy: adminUser._id,
        sections: [{
          title: 'Processing Details',
          fields: [
            {
              name: 'temperature',
              label: 'Processing Temperature (°F)',
              type: 'number',
              required: true,
              validation: [{ type: 'min', value: 32 }, { type: 'max', value: 40 }]
            },
            {
              name: 'weight',
              label: 'Product Weight (lbs)',
              type: 'number',
              required: true
            },
            {
              name: 'quality_check',
              label: 'Quality Check Passed',
              type: 'yesno',
              required: true
            }
          ]
        }]
      },
      {
        title: 'Temperature Monitoring',
        documentNumber: 'SOP-002',
        category: 'haccp',
        description: 'Daily temperature monitoring procedures',
        version: 1,
        isActive: true,
        createdBy: adminUser._id,
        sections: [{
          title: 'Temperature Monitoring',
          fields: [
            {
              name: 'freezer_temp',
              label: 'Freezer Temperature (°F)',
              type: 'number',
              required: true,
              validation: [{ type: 'min', value: -10 }, { type: 'max', value: 10 }]
            },
            {
              name: 'cooler_temp',
              label: 'Cooler Temperature (°F)',
              type: 'number',
              required: true,
              validation: [{ type: 'min', value: 32 }, { type: 'max', value: 40 }]
            },
            {
              name: 'time_recorded',
              label: 'Time Recorded',
              type: 'time',
              required: true
            }
          ]
        }]
      },
      {
        title: 'Packaging Standards',
        documentNumber: 'SOP-003',
        category: 'packaging',
        description: 'Product packaging and labeling standards',
        version: 1,
        isActive: true,
        createdBy: adminUser._id,
        sections: [{
          title: 'Packaging Details',
          fields: [
            {
              name: 'package_weight',
              label: 'Package Weight (lbs)',
              type: 'number',
              required: true
            },
            {
              name: 'label_applied',
              label: 'Label Applied Correctly',
              type: 'yesno',
              required: true
            },
            {
              name: 'expiration_date',
              label: 'Expiration Date',
              type: 'date',
              required: true
            }
          ]
        }]
      },
      {
        title: 'Storage Procedures',
        documentNumber: 'SOP-004',
        category: 'shipping',
        description: 'Proper storage and inventory procedures',
        version: 1,
        isActive: true,
        createdBy: adminUser._id,
        sections: [{
          title: 'Storage Details',
          fields: [
            {
              name: 'storage_location',
              label: 'Storage Location',
              type: 'text',
              required: true
            },
            {
              name: 'inventory_count',
              label: 'Inventory Count',
              type: 'number',
              required: true
            }
          ]
        }]
      },
      {
        title: 'Equipment Maintenance',
        documentNumber: 'SOP-005',
        category: 'sanitation',
        description: 'Regular equipment maintenance procedures',
        version: 1,
        isActive: true,
        createdBy: adminUser._id,
        sections: [{
          title: 'Maintenance Details',
          fields: [
            {
              name: 'equipment_id',
              label: 'Equipment ID',
              type: 'text',
              required: true
            },
            {
              name: 'maintenance_type',
              label: 'Maintenance Type',
              type: 'select',
              required: true,
              options: [
                { label: 'Cleaning', value: 'cleaning' },
                { label: 'Inspection', value: 'inspection' },
                { label: 'Repair', value: 'repair' },
                { label: 'Calibration', value: 'calibration' }
              ]
            },
            {
              name: 'completed',
              label: 'Maintenance Completed',
              type: 'yesno',
              required: true
            }
          ]
        }]
      },
      {
        title: 'Heat Pack Temperature Log',
        documentNumber: 'SOP-006',
        category: 'haccp',
        description: 'Heat pack temperature monitoring and logging procedures',
        version: 1,
        isActive: true,
        createdBy: adminUser._id,
        formType: 'standard',
        sections: [{
          title: 'Heat Pack Temperature Monitoring',
          fields: [
            {
              name: 'heat_pack_id',
              label: 'Heat Pack ID',
              type: 'text',
              required: true
            },
            {
              name: 'initial_temperature',
              label: 'Initial Temperature (°F)',
              type: 'number',
              required: true,
              validation: [{ type: 'min', value: 32 }, { type: 'max', value: 212 }]
            },
            {
              name: 'target_temperature',
              label: 'Target Temperature (°F)',
              type: 'number',
              required: true,
              validation: [{ type: 'min', value: 32 }, { type: 'max', value: 212 }]
            },
            {
              name: 'final_temperature',
              label: 'Final Temperature (°F)',
              type: 'number',
              required: true,
              validation: [{ type: 'min', value: 32 }, { type: 'max', value: 212 }]
            },
            {
              name: 'heating_duration',
              label: 'Heating Duration (minutes)',
              type: 'number',
              required: true,
              validation: [{ type: 'min', value: 1 }, { type: 'max', value: 480 }]
            },
            {
              name: 'temperature_stable',
              label: 'Temperature Stable',
              type: 'yesno',
              required: true
            },
            {
              name: 'time_recorded',
              label: 'Time Recorded',
              type: 'time',
              required: true
            },
            {
              name: 'operator_initials',
              label: 'Operator Initials',
              type: 'text',
              required: true
            },
            {
              name: 'notes',
              label: 'Additional Notes',
              type: 'textarea',
              required: false
            }
          ]
        }]
      },
      {
        title: 'Cooler Temperature Monitoring',
        documentNumber: 'SOP-007',
        category: 'haccp',
        description: 'Daily temperature monitoring for storage coolers',
        version: 1,
        isActive: true,
        createdBy: adminUser._id,
        formType: 'grid',
        sections: [{
          title: 'Cooler Temperature Monitoring',
          fields: [
            {
              name: 'cooler_id',
              label: 'Cooler ID',
              type: 'text',
              required: true
            },
            {
              name: 'temperature',
              label: 'Temperature (°F)',
              type: 'number',
              required: true,
              validation: [{ type: 'min', value: 32 }, { type: 'max', value: 40 }]
            },
            {
              name: 'time_recorded',
              label: 'Time Recorded',
              type: 'time',
              required: true
            },
            {
              name: 'inspector_name',
              label: 'Inspector Name',
              type: 'text',
              required: true
            },
            {
              name: 'notes',
              label: 'Additional Notes',
              type: 'textarea',
              required: false
            }
          ]
        }]
      },
      {
        title: 'Product Receiving Temperature Log',
        documentNumber: 'SOP-008',
        category: 'receiving',
        description: 'Temperature verification for incoming products',
        version: 1,
        isActive: true,
        createdBy: adminUser._id,
        formType: 'table',
        sections: [{
          title: 'Product Receiving Temperature Log',
          fields: [
            {
              name: 'product_id',
              label: 'Product ID',
              type: 'text',
              required: true
            },
            {
              name: 'supplier',
              label: 'Supplier',
              type: 'text',
              required: true
            },
            {
              name: 'receiving_temperature',
              label: 'Receiving Temperature (°F)',
              type: 'number',
              required: true,
              validation: [{ type: 'min', value: 32 }, { type: 'max', value: 40 }]
            },
            {
              name: 'target_temperature',
              label: 'Target Temperature (°F)',
              type: 'number',
              required: true,
              validation: [{ type: 'min', value: 32 }, { type: 'max', value: 40 }]
            },
            {
              name: 'time_received',
              label: 'Time Received',
              type: 'time',
              required: true
            },
            {
              name: 'inspector_name',
              label: 'Inspector Name',
              type: 'text',
              required: true
            },
            {
              name: 'acceptance_status',
              label: 'Acceptance Status',
              type: 'select',
              required: true,
              options: ['Accept', 'Reject', 'Conditional Accept']
            },
            {
              name: 'notes',
              label: 'Additional Notes',
              type: 'textarea',
              required: false
            }
          ]
        }]
      },
      {
        title: 'Weight Formulation Record',
        documentNumber: 'SOP-009',
        category: 'processing',
        description: 'Weight and formulation tracking for processed products',
        version: 1,
        isActive: true,
        createdBy: adminUser._id,
        formType: 'standard',
        sections: [{
          title: 'Weight Formulation Record',
          fields: [
            {
              name: 'batch_number',
              label: 'Batch Number',
              type: 'text',
              required: true
            },
            {
              name: 'product_type',
              label: 'Product Type',
              type: 'text',
              required: true
            },
            {
              name: 'target_weight',
              label: 'Target Weight (lbs)',
              type: 'number',
              required: true,
              validation: [{ type: 'min', value: 0 }]
            },
            {
              name: 'actual_weight',
              label: 'Actual Weight (lbs)',
              type: 'number',
              required: true,
              validation: [{ type: 'min', value: 0 }]
            },
            {
              name: 'formulation_date',
              label: 'Formulation Date',
              type: 'date',
              required: true
            },
            {
              name: 'operator_name',
              label: 'Operator Name',
              type: 'text',
              required: true
            },
            {
              name: 'quality_check',
              label: 'Quality Check Passed',
              type: 'yesno',
              required: true
            },
            {
              name: 'notes',
              label: 'Additional Notes',
              type: 'textarea',
              required: false
            }
          ]
        }]
      }
    ]);

    console.log('📝 Creating SOP Submissions...');
    const statuses = ['submitted', 'in-review', 'approved', 'rejected', 'requires-correction'];
    const submissions = [];

    // Create submissions for the last 30 days
    for (let i = 0; i < 50; i++) {
      const randomTemplate = templates[Math.floor(Math.random() * templates.length)];
      const randomUser = users[Math.floor(Math.random() * users.length)];
      const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
      
      // Create date within last 30 days
      const submissionDate = new Date();
      submissionDate.setDate(submissionDate.getDate() - Math.floor(Math.random() * 30));

      // Generate realistic form data based on template sections
      const formData = {};
      randomTemplate.sections.forEach(section => {
        section.fields.forEach(field => {
          switch (field.type) {
            case 'number':
              const minVal = field.validation?.find(v => v.type === 'min')?.value || 1;
              const maxVal = field.validation?.find(v => v.type === 'max')?.value || 100;
              formData[field.name] = Math.floor(Math.random() * (maxVal - minVal + 1)) + minVal;
              break;
            case 'yesno':
              formData[field.name] = Math.random() > 0.2 ? 'yes' : 'no'; // 80% yes rate
              break;
            case 'text':
              formData[field.name] = `Sample ${field.label} Data`;
              break;
            case 'date':
              formData[field.name] = new Date().toISOString().split('T')[0];
              break;
            case 'time':
              formData[field.name] = `${Math.floor(Math.random() * 12) + 1}:${Math.floor(Math.random() * 60).toString().padStart(2, '0')} ${Math.random() > 0.5 ? 'AM' : 'PM'}`;
              break;
            case 'select':
              if (field.options && field.options.length > 0) {
                const option = field.options[Math.floor(Math.random() * field.options.length)];
                formData[field.name] = option.value || option;
              }
              break;
          }
        });
      });

      submissions.push({
        template: randomTemplate._id,
        submittedBy: randomUser._id,
        tenant: defaultTenant._id,
        location: defaultLocation._id,
        version: 1,
        formData,
        status: randomStatus,
        submissionDate: submissionDate,
        createdAt: submissionDate,
        updatedAt: submissionDate,
        documentNumber: `${randomTemplate.documentNumber}-${Date.now()}-${i}`
      });
    }

    await SOPSubmission.create(submissions);

    console.log('✅ Real data seeding completed!');
    console.log(`📊 Created:`);
    console.log(`   - ${users.length + 1} users (including admin)`);
    console.log(`   - ${templates.length} SOP templates`);
    console.log(`   - ${submissions.length} SOP submissions`);
    console.log('');
    console.log('🔑 Admin Login:');
    console.log('   Email: admin@salix.com');
    console.log('   Password: admin123');
    console.log('');
    console.log('🎯 Your dashboard will now show real data from MongoDB Atlas!');

  } catch (error) {
    console.error('❌ Error seeding data:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
    process.exit(0);
  }
};

// Run the seeding script
seedRealData();
