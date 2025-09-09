#!/usr/bin/env node

/**
 * Create HACCP Process Verification Log Template
 * 
 * This script creates a database template for the HACCP Process Verification Log
 * with the orange/amber color scheme and proper form structure.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const SOPTemplate = require('../src/models/SOPTemplate');
const User = require('../src/models/User');

async function getAdminUser() {
  // Try to find admin user first, then fall back to any qa user
  let admin = await User.findOne({ legacyRole: 'admin' });
  if (!admin) {
    admin = await User.findOne({ email: 'admin@salix.com' });
  }
  if (!admin) {
    admin = await User.findOne({ legacyRole: 'qa' });
  }
  if (!admin) {
    throw new Error('No suitable user found. Please create a user first.');
  }
  return admin._id;
}

const haccpProcessTemplate = {
  title: 'HACCP Process Verification Log',
  description: 'Critical Control Point Monitoring and Verification for HACCP Compliance',
  documentNumber: 'HACCP-PVL-001',
  version: 1,
  category: 'haccp',
  formType: 'table',
  reviewFrequency: 'daily',
  usda: {
    required: true,
    regulationReference: 'CFR Title 9, Part 417 - HACCP Systems',
    complianceNotes: 'Required for all HACCP critical control point monitoring'
  },
  sections: [
    {
      title: 'Process Information',
      description: 'Basic process and product identification',
      layout: 'standard',
      fields: [
        {
          name: 'submitterName',
          label: 'QA Inspector',
          type: 'text',
          required: true,
          validation: [{ type: 'required', message: 'QA Inspector name is required' }]
        },
        {
          name: 'submissionDate',
          label: 'Inspection Date',
          type: 'date',
          required: true,
          validation: [{ type: 'required', message: 'Inspection date is required' }]
        },
        {
          name: 'processType',
          label: 'Process Type',
          type: 'text',
          placeholder: 'e.g., RTE Fully Cooked NSS'
        },
        {
          name: 'productName',
          label: 'Product Name',
          type: 'text',
          placeholder: 'e.g., Hickory Smoked Ham'
        },
        {
          name: 'shift',
          label: 'Shift',
          type: 'text',
          placeholder: 'e.g., Day Shift'
        },
        {
          name: 'supervisor',
          label: 'Supervisor',
          type: 'text',
          placeholder: 'Supervisor name'
        }
      ]
    },
    {
      title: 'Critical Control Point Verification',
      description: 'Monitor and verify critical control points for HACCP compliance',
      layout: 'table',
      table: {
        columns: [
          { header: 'Time', field: 'time', type: 'time', width: '8%' },
          { header: 'Process Step', field: 'processStep', type: 'text', width: '12%' },
          { header: 'Product Type', field: 'productType', type: 'text', width: '10%' },
          { header: 'Batch #', field: 'batchNumber', type: 'text', width: '8%' },
          { header: 'Critical Limit', field: 'criticalLimit', type: 'text', width: '12%' },
          { header: 'Actual Value', field: 'actualValue', type: 'text', width: '10%' },
          { header: 'Monitoring Method', field: 'monitoringMethod', type: 'text', width: '12%' },
          { header: 'Temp (°F)', field: 'temperature', type: 'temperature', width: '8%' },
          { 
            header: 'Within Limits', 
            field: 'withinLimits', 
            type: 'select', 
            width: '8%',
            options: [
              { label: 'Yes', value: 'yes' },
              { label: 'No', value: 'no' }
            ]
          },
          { header: 'Operator', field: 'operatorInitials', type: 'initials', width: '6%' },
          { header: 'Corrective Action', field: 'corrective_action', type: 'text', width: '12%' },
          { header: 'Notes', field: 'notes', type: 'text', width: '14%' }
        ],
        minRows: 1,
        defaultRows: 5,
        allowAddRows: true,
        allowDeleteRows: true
      }
    }
  ]
};

async function createHACCPProcessTemplate() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected');

    console.log('🔍 Finding admin user...');
    const adminUserId = await getAdminUser();
    console.log(`✅ Admin user found: ${adminUserId}`);

    // Check if template already exists
    const existingTemplate = await SOPTemplate.findOne({ 
      documentNumber: haccpProcessTemplate.documentNumber 
    });

    if (existingTemplate) {
      console.log(`⚠️  Template ${haccpProcessTemplate.documentNumber} already exists, updating...`);
      await SOPTemplate.findByIdAndUpdate(existingTemplate._id, {
        ...haccpProcessTemplate,
        updatedBy: adminUserId
      });
      console.log(`✅ Updated: ${haccpProcessTemplate.title}`);
    } else {
      const template = new SOPTemplate({
        ...haccpProcessTemplate,
        createdBy: adminUserId,
        isActive: true
      });

      await template.save();
      console.log(`✅ Created: ${haccpProcessTemplate.title} (${haccpProcessTemplate.documentNumber})`);
    }

    console.log('🎉 HACCP Process Verification Template creation completed!');
    
  } catch (error) {
    console.error('❌ Error creating HACCP template:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 MongoDB disconnected');
  }
}

// Run the script
if (require.main === module) {
  createHACCPProcessTemplate();
}

module.exports = createHACCPProcessTemplate;
