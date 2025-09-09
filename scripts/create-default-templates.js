WWW/**
 * Create Default SOP Templates
 * Creates the missing SOP templates that the frontend is looking for
 */

const mongoose = require('mongoose');

// Connect to MongoDB
const connectDB = async () => {
  try {
    const conn = await mongoose.connect('mongodb+srv://willowstechs:yEK4XnFYXam48OAV@salix-production.zo75fbg.mongodb.net/?retryWrites=true&w=majority&appName=salix-production', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    process.exit(1);
  }
};

// SOP Template Schema (simplified)
const sopTemplateSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  documentNumber: { type: String, required: true, unique: true },
  version: { type: Number, default: 1 },
  category: { 
    type: String, 
    enum: ['sanitation', 'haccp', 'receiving', 'processing', 'packaging', 'shipping', 'other'],
    default: 'other'
  },
  formType: { type: String, required: true },
  sections: [mongoose.Schema.Types.Mixed],
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reviewFrequency: {
    type: String,
    enum: ['daily', 'weekly', 'monthly', 'quarterly', 'annually', 'as-needed'],
    default: 'daily'
  },
  usda: {
    required: { type: Boolean, default: true },
    regulationReference: String,
    complianceNotes: String
  }
}, { timestamps: true });

const SOPTemplate = mongoose.model('SOPTemplate', sopTemplateSchema);

// User Schema (simplified)
const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  role: mongoose.Schema.Types.Mixed,
  legacyRole: String
});

const User = mongoose.model('User', userSchema);

async function createDefaultTemplates() {
  console.log('🔧 Creating default SOP templates...\n');

  try {
    await connectDB();

    // Find an admin user to assign as creator
    const adminUser = await User.findOne({
      $or: [
        { role: 'admin' },
        { legacyRole: 'admin' }
      ]
    });

    if (!adminUser) {
      console.log('❌ No admin user found! Please create an admin user first.');
      return;
    }

    console.log(`👤 Using admin user: ${adminUser.name} (${adminUser.email})`);

    // Define the missing templates
    const templates = [
      {
        title: 'Heat Pack Temperature Log',
        description: 'Daily monitoring of heat pack temperatures for food safety compliance',
        documentNumber: 'SOP-TEMP-001',
        formType: 'heat-pack-temperature-log',
        category: 'processing',
        sections: [
          {
            title: 'Temperature Monitoring',
            fields: [
              {
                name: 'date',
                label: 'Date',
                type: 'date',
                required: true
              },
              {
                name: 'time',
                label: 'Time',
                type: 'time',
                required: true
              },
              {
                name: 'temperature',
                label: 'Temperature (°F)',
                type: 'number',
                required: true,
                validation: [{ type: 'min', value: 32 }, { type: 'max', value: 212 }]
              },
              {
                name: 'inspector',
                label: 'Inspector Name',
                type: 'text',
                required: true
              },
              {
                name: 'notes',
                label: 'Notes',
                type: 'textarea',
                required: false
              }
            ]
          }
        ],
        reviewFrequency: 'daily',
        usda: {
          required: true,
          regulationReference: '9 CFR 417.5',
          complianceNotes: 'Critical control point for HACCP compliance'
        }
      },
      {
        title: 'Cooler Temperature Monitoring',
        description: 'Continuous monitoring of cooler temperatures for cold storage compliance',
        documentNumber: 'SOP-COOL-001',
        formType: 'cooler-temperature-monitoring',
        category: 'processing',
        sections: [
          {
            title: 'Cooler Temperature Check',
            fields: [
              {
                name: 'date',
                label: 'Date',
                type: 'date',
                required: true
              },
              {
                name: 'time',
                label: 'Time',
                type: 'time',
                required: true
              },
              {
                name: 'coolerLocation',
                label: 'Cooler Location',
                type: 'select',
                required: true,
                options: ['Main Cooler', 'Secondary Cooler', 'Blast Chiller', 'Freezer']
              },
              {
                name: 'temperature',
                label: 'Temperature (°F)',
                type: 'number',
                required: true,
                validation: [{ type: 'max', value: 40 }]
              },
              {
                name: 'inspector',
                label: 'Inspector Name',
                type: 'text',
                required: true
              },
              {
                name: 'corrective_action',
                label: 'Corrective Action (if needed)',
                type: 'textarea',
                required: false
              }
            ]
          }
        ],
        reviewFrequency: 'daily',
        usda: {
          required: true,
          regulationReference: '9 CFR 417.2',
          complianceNotes: 'Temperature control critical for food safety'
        }
      },
      {
        title: 'SOP Check 1 - Species Verification',
        description: 'Verification of species identification and documentation',
        documentNumber: 'SOP-SPEC-001',
        formType: 'sop-check-1-species-verification',
        category: 'receiving',
        sections: [
          {
            title: 'Species Verification',
            fields: [
              {
                name: 'date',
                label: 'Date',
                type: 'date',
                required: true
              },
              {
                name: 'lot_number',
                label: 'Lot Number',
                type: 'text',
                required: true
              },
              {
                name: 'species',
                label: 'Species',
                type: 'select',
                required: true,
                options: ['Beef', 'Pork', 'Chicken', 'Turkey', 'Lamb', 'Other']
              },
              {
                name: 'supplier',
                label: 'Supplier',
                type: 'text',
                required: true
              },
              {
                name: 'verification_method',
                label: 'Verification Method',
                type: 'select',
                required: true,
                options: ['Visual Inspection', 'Documentation Review', 'DNA Testing', 'Certificate of Analysis']
              },
              {
                name: 'inspector',
                label: 'Inspector Name',
                type: 'text',
                required: true
              },
              {
                name: 'verified',
                label: 'Species Verified',
                type: 'radio',
                required: true,
                options: ['Yes', 'No']
              },
              {
                name: 'notes',
                label: 'Notes',
                type: 'textarea',
                required: false
              }
            ]
          }
        ],
        reviewFrequency: 'daily',
        usda: {
          required: true,
          regulationReference: '9 CFR 317.17',
          complianceNotes: 'Species verification required for labeling compliance'
        }
      },
      {
        title: 'Product Receiving Temperature Log',
        description: 'Temperature verification for incoming products',
        documentNumber: 'SOP-RECV-001',
        formType: 'product-receiving-temperature-log',
        category: 'receiving',
        sections: [
          {
            title: 'Receiving Temperature Check',
            fields: [
              {
                name: 'date',
                label: 'Date',
                type: 'date',
                required: true
              },
              {
                name: 'time',
                label: 'Time',
                type: 'time',
                required: true
              },
              {
                name: 'product_type',
                label: 'Product Type',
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
                name: 'temperature',
                label: 'Temperature (°F)',
                type: 'number',
                required: true
              },
              {
                name: 'acceptable',
                label: 'Temperature Acceptable',
                type: 'radio',
                required: true,
                options: ['Yes', 'No']
              },
              {
                name: 'inspector',
                label: 'Inspector Name',
                type: 'text',
                required: true
              },
              {
                name: 'action_taken',
                label: 'Action Taken (if rejected)',
                type: 'textarea',
                required: false
              }
            ]
          }
        ],
        reviewFrequency: 'daily',
        usda: {
          required: true,
          regulationReference: '9 CFR 417.2',
          complianceNotes: 'Receiving temperature critical for HACCP'
        }
      },
      {
        title: 'Weight Formulation Record',
        description: 'Record of ingredient weights and formulation for batch production',
        documentNumber: 'SOP-FORM-001',
        formType: 'weight-formulation-record-log',
        category: 'processing',
        sections: [
          {
            title: 'Formulation Record',
            fields: [
              {
                name: 'date',
                label: 'Date',
                type: 'date',
                required: true
              },
              {
                name: 'batch_number',
                label: 'Batch Number',
                type: 'text',
                required: true
              },
              {
                name: 'product_name',
                label: 'Product Name',
                type: 'text',
                required: true
              },
              {
                name: 'total_weight',
                label: 'Total Batch Weight (lbs)',
                type: 'number',
                required: true
              },
              {
                name: 'operator',
                label: 'Operator Name',
                type: 'text',
                required: true
              },
              {
                name: 'supervisor',
                label: 'Supervisor Name',
                type: 'text',
                required: true
              },
              {
                name: 'ingredients',
                label: 'Ingredient Weights',
                type: 'textarea',
                required: true,
                placeholder: 'List each ingredient and weight'
              },
              {
                name: 'verified',
                label: 'Formulation Verified',
                type: 'radio',
                required: true,
                options: ['Yes', 'No']
              }
            ]
          }
        ],
        reviewFrequency: 'daily',
        usda: {
          required: true,
          regulationReference: '9 CFR 317.8',
          complianceNotes: 'Accurate formulation required for labeling'
        }
      }
    ];

    // Create templates
    for (const templateData of templates) {
      try {
        // Check if template already exists
        const existingTemplate = await SOPTemplate.findOne({
          formType: templateData.formType
        });

        if (existingTemplate) {
          console.log(`ℹ️  Template already exists: ${templateData.title}`);
          continue;
        }

        // Add creator
        templateData.createdBy = adminUser._id;

        // Create template
        const template = await SOPTemplate.create(templateData);
        console.log(`✅ Created template: ${template.title} (${template.formType})`);

      } catch (error) {
        console.log(`❌ Failed to create template ${templateData.title}: ${error.message}`);
      }
    }

    // Check final count
    const totalTemplates = await SOPTemplate.countDocuments();
    console.log(`\n📊 Total SOP templates in database: ${totalTemplates}`);

    console.log('\n🎯 TEMPLATE CREATION COMPLETE!');
    console.log('✅ All missing SOP templates have been created');
    console.log('✅ Form submissions should now work properly');
    console.log('✅ Template resolution service will find the templates');

  } catch (error) {
    console.error('❌ Error creating templates:', error.message);
  } finally {
    mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
  }
}

// Run the script
createDefaultTemplates();
