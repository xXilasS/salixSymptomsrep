#!/usr/bin/env node

/**
 * Create Jerky and Additional SOP Templates
 * This script creates templates for:
 * 1. Jerky (Heat Treated Shelf Stable) Products
 * 2. Additional Supporting SOPs (Temperature Monitoring, Pathogen Control, etc.)
 */

const mongoose = require('mongoose');
const SOPTemplate = require('../src/models/SOPTemplate');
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

// Get admin user
const getAdminUser = async () => {
  // Try different ways to find admin user
  let admin = await User.findOne({ legacyRole: 'admin' });

  if (!admin) {
    // Find any user and use them
    admin = await User.findOne({});
    console.log('⚠️  No admin user found, using first available user:', admin?.email);
  }

  if (!admin) {
    throw new Error('No users found in database. Please create a user first.');
  }

  return admin;
};

// Jerky Templates (Heat Treated Shelf Stable)
const createJerkyTemplates = (adminId) => [
  {
    title: 'RTE Heat Treated SS - Jerky Process Type',
    description: 'HACCP process classification for shelf-stable jerky products',
    documentNumber: 'HACCP-JERKY-001',
    version: 1,
    category: 'haccp',
    formType: 'standard',
    reviewFrequency: 'annually',
    createdBy: adminId,
    usda: {
      required: true,
      regulationReference: 'CFR Title 9, Part 417 - HACCP Systems',
      complianceNotes: 'Required for all shelf-stable meat products'
    },
    sections: [
      {
        title: 'Process Classification',
        description: 'Define jerky process parameters',
        layout: 'standard',
        fields: [
          {
            name: 'processType',
            label: 'Process Type',
            type: 'select',
            required: true,
            options: [
              { label: 'RTE - Heat Treated, Shelf Stable', value: 'rte_heat_treated_ss' }
            ]
          },
          {
            name: 'productType',
            label: 'Jerky Product Type',
            type: 'select',
            required: true,
            options: [
              { label: 'Beef Jerky', value: 'beef_jerky' },
              { label: 'Turkey Jerky', value: 'turkey_jerky' },
              { label: 'Pork Jerky', value: 'pork_jerky' },
              { label: 'Mixed Species Jerky', value: 'mixed_jerky' }
            ]
          },
          {
            name: 'moistureProteinRatio',
            label: 'Moisture Protein Ratio (MPR)',
            type: 'number',
            required: true,
            validation: [
              { type: 'max', value: 0.75, message: 'MPR must be 0.75 or less for shelf stability' }
            ],
            helpText: 'Critical for shelf stability - must be ≤ 0.75'
          },
          {
            name: 'waterActivity',
            label: 'Water Activity (aw)',
            type: 'number',
            required: true,
            validation: [
              { type: 'max', value: 0.95, message: 'Water activity must be 0.95 or less' }
            ],
            helpText: 'Critical measurement for pathogen control'
          }
        ]
      }
    ]
  },
  {
    title: 'Jerky Cook and Cool Worksheet',
    description: 'Production worksheet for jerky cooking and cooling process',
    documentNumber: 'HACCP-JERKY-002',
    version: 1,
    category: 'processing',
    formType: 'table',
    reviewFrequency: 'daily',
    createdBy: adminId,
    sections: [
      {
        title: 'Cooking Process Log',
        description: 'Record cooking parameters for each batch',
        layout: 'table',
        table: {
          columns: [
            {
              header: 'Batch Number',
              field: 'batchNumber',
              type: 'text',
              width: '15%',
              validation: [{ type: 'required', message: 'Batch number required for traceability' }]
            },
            {
              header: 'Start Time',
              field: 'startTime',
              type: 'time',
              width: '12%'
            },
            {
              header: 'End Time',
              field: 'endTime',
              type: 'time',
              width: '12%'
            },
            {
              header: 'Smokehouse Temp (°F)',
              field: 'smokehouseTemp',
              type: 'temperature',
              width: '15%',
              validation: [
                { type: 'min', value: 130, message: 'Minimum temperature for pathogen reduction' },
                { type: 'max', value: 200, message: 'Maximum safe temperature' }
              ]
            },
            {
              header: 'Internal Temp (°F)',
              field: 'internalTemp',
              type: 'temperature',
              width: '15%',
              validation: [
                { type: 'min', value: 160, message: 'Must reach 160°F for safety' }
              ]
            },
            {
              header: 'Humidity (%)',
              field: 'humidity',
              type: 'number',
              width: '12%'
            },
            {
              header: 'Operator',
              field: 'operator',
              type: 'text',
              width: '19%'
            }
          ],
          minRows: 3,
          defaultRows: 8,
          allowAddRows: true
        }
      }
    ]
  },
  {
    title: 'Smokehouse Cooking Process Guidelines',
    description: 'Standard operating procedures for smokehouse operations',
    documentNumber: 'SOP-SMOKE-001',
    version: 1,
    category: 'processing',
    formType: 'standard',
    reviewFrequency: 'monthly',
    createdBy: adminId,
    sections: [
      {
        title: 'Pre-Operation Checklist',
        description: 'Equipment verification before starting production',
        layout: 'standard',
        fields: [
          {
            name: 'equipmentClean',
            label: 'Smokehouse Clean and Sanitized',
            type: 'checkbox',
            required: true
          },
          {
            name: 'temperatureCalibrated',
            label: 'Temperature Probes Calibrated',
            type: 'checkbox',
            required: true
          },
          {
            name: 'humiditySystemCheck',
            label: 'Humidity System Operational',
            type: 'checkbox',
            required: true
          },
          {
            name: 'smokeGeneratorCheck',
            label: 'Smoke Generator Functional',
            type: 'checkbox',
            required: true
          }
        ]
      },
      {
        title: 'Process Parameters',
        description: 'Critical process control parameters',
        layout: 'standard',
        fields: [
          {
            name: 'initialTemp',
            label: 'Initial Smokehouse Temperature (°F)',
            type: 'temperature',
            required: true,
            isCriticalControlPoint: true
          },
          {
            name: 'finalTemp',
            label: 'Final Product Temperature (°F)',
            type: 'temperature',
            required: true,
            isCriticalControlPoint: true,
            validation: [
              { type: 'min', value: 160, message: 'Must reach 160°F for pathogen elimination' }
            ]
          },
          {
            name: 'processTime',
            label: 'Total Process Time (hours)',
            type: 'number',
            required: true
          },
          {
            name: 'operatorName',
            label: 'Operator Name',
            type: 'text',
            required: true
          }
        ]
      }
    ]
  }
];

// Additional Supporting Templates
const createAdditionalTemplates = (adminId) => [
  {
    title: 'Cooler/Freezer Temperature SOP & Log',
    description: 'Temperature monitoring for refrigeration units',
    documentNumber: 'SOP-TEMP-001',
    version: 1,
    category: 'sanitation',
    formType: 'table',
    reviewFrequency: 'daily',
    createdBy: adminId,
    usda: {
      required: true,
      regulationReference: 'CFR Title 9, Part 416.2(g)',
      complianceNotes: 'Required temperature monitoring for food safety'
    },
    sections: [
      {
        title: 'Temperature Monitoring Log',
        description: 'Daily temperature readings for all refrigeration units',
        layout: 'table',
        table: {
          columns: [
            {
              header: 'Date',
              field: 'date',
              type: 'date',
              width: '15%',
              validation: [{ type: 'required', message: 'Date is required' }]
            },
            {
              header: 'Time',
              field: 'time',
              type: 'time',
              width: '12%'
            },
            {
              header: 'Unit ID',
              field: 'unitId',
              type: 'select',
              width: '15%',
              options: [
                { label: 'Cooler #1', value: 'cooler_1' },
                { label: 'Cooler #2', value: 'cooler_2' },
                { label: 'Freezer #1', value: 'freezer_1' },
                { label: 'Freezer #2', value: 'freezer_2' }
              ]
            },
            {
              header: 'Temperature (°F)',
              field: 'temperature',
              type: 'temperature',
              width: '18%',
              validation: [
                { type: 'min', value: -20, message: 'Temperature reading too low' },
                { type: 'max', value: 45, message: 'Temperature too high for refrigeration' }
              ]
            },
            {
              header: 'Within Limits',
              field: 'withinLimits',
              type: 'yesno',
              width: '15%'
            },
            {
              header: 'Corrective Action',
              field: 'correctiveAction',
              type: 'text',
              width: '25%'
            }
          ],
          minRows: 4,
          defaultRows: 12,
          allowAddRows: true
        }
      }
    ]
  },
  {
    title: 'E. coli Sampling Program SOP',
    description: 'Standard operating procedure for E. coli testing and sampling',
    documentNumber: 'SOP-ECOLI-001',
    version: 1,
    category: 'haccp',
    formType: 'standard',
    reviewFrequency: 'monthly',
    createdBy: adminId,
    usda: {
      required: true,
      regulationReference: 'CFR Title 9, Part 310.25',
      complianceNotes: 'Required for beef processing establishments'
    },
    sections: [
      {
        title: 'Sampling Information',
        description: 'E. coli sampling details and results',
        layout: 'standard',
        fields: [
          {
            name: 'sampleDate',
            label: 'Sample Collection Date',
            type: 'date',
            required: true
          },
          {
            name: 'sampleId',
            label: 'Sample ID Number',
            type: 'text',
            required: true,
            placeholder: 'e.g., EC-2024-001'
          },
          {
            name: 'productType',
            label: 'Product Type',
            type: 'select',
            required: true,
            options: [
              { label: 'Beef Trim', value: 'beef_trim' },
              { label: 'Ground Beef', value: 'ground_beef' },
              { label: 'Beef Primals', value: 'beef_primals' }
            ]
          },
          {
            name: 'lotNumber',
            label: 'Lot/Batch Number',
            type: 'text',
            required: true
          },
          {
            name: 'testResult',
            label: 'E. coli Test Result',
            type: 'select',
            required: true,
            options: [
              { label: 'Negative', value: 'negative' },
              { label: 'Positive', value: 'positive' },
              { label: 'Pending', value: 'pending' }
            ]
          },
          {
            name: 'correctiveAction',
            label: 'Corrective Action (if positive)',
            type: 'textarea',
            placeholder: 'Describe actions taken if test is positive'
          }
        ]
      }
    ]
  }
];

// Main execution function
const createJerkyAdditionalTemplates = async () => {
  try {
    await connectDB();
    
    console.log('🚀 Starting Jerky & Additional Template Creation...');
    
    const admin = await getAdminUser();
    console.log(`👤 Using admin user: ${admin.email}`);
    
    // Create Jerky templates
    console.log('\n🥩 Creating Jerky Templates...');
    const jerkyTemplates = createJerkyTemplates(admin._id);
    
    for (const template of jerkyTemplates) {
      try {
        const existing = await SOPTemplate.findOne({ documentNumber: template.documentNumber });
        
        if (existing) {
          console.log(`⚠️  Template ${template.documentNumber} already exists - skipping`);
          continue;
        }
        
        const newTemplate = await SOPTemplate.create(template);
        console.log(`✅ Created: ${newTemplate.title} (${newTemplate.documentNumber})`);
        
      } catch (error) {
        console.error(`❌ Error creating template ${template.documentNumber}:`, error.message);
      }
    }
    
    // Create Additional templates
    console.log('\n📋 Creating Additional Supporting Templates...');
    const additionalTemplates = createAdditionalTemplates(admin._id);
    
    for (const template of additionalTemplates) {
      try {
        const existing = await SOPTemplate.findOne({ documentNumber: template.documentNumber });
        
        if (existing) {
          console.log(`⚠️  Template ${template.documentNumber} already exists - skipping`);
          continue;
        }
        
        const newTemplate = await SOPTemplate.create(template);
        console.log(`✅ Created: ${newTemplate.title} (${newTemplate.documentNumber})`);
        
      } catch (error) {
        console.error(`❌ Error creating template ${template.documentNumber}:`, error.message);
      }
    }
    
    console.log('\n🎉 Jerky & Additional Template creation completed!');
    
  } catch (error) {
    console.error('❌ Error in template creation:', error);
  } finally {
    await mongoose.disconnect();
    console.log('📡 Disconnected from MongoDB');
  }
};

// Run the script
if (require.main === module) {
  createJerkyAdditionalTemplates();
}

module.exports = { createJerkyAdditionalTemplates, createJerkyTemplates, createAdditionalTemplates };
