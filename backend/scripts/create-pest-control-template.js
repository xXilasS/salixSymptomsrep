const mongoose = require('mongoose');
require('dotenv').config();

const SOPTemplate = require('../src/models/SOPTemplate');
const User = require('../src/models/User');

async function getAdminUser() {
  const adminUser = await User.findOne({ legacyRole: 'admin' });
  if (!adminUser) {
    throw new Error('Admin user not found. Please create an admin user first.');
  }
  return adminUser._id;
}

const pestControlTemplate = {
  title: 'Pest Control Log - Meat Processing Establishment',
  description: 'Comprehensive pest control monitoring and documentation for meat processing facilities',
  documentNumber: 'SOP-007',
  version: 1,
  category: 'sanitation',
  formType: 'complex',
  reviewFrequency: 'monthly',
  usda: {
    required: true,
    regulationReference: 'CFR Title 9, Part 416 - Sanitation',
    complianceNotes: 'Required for all meat processing establishments'
  },
  sections: [
    {
      title: 'Facility Information',
      description: 'Basic facility and personnel information',
      layout: 'grid',
      fields: [
        {
          name: 'facilityName',
          label: 'Facility Name:',
          type: 'text',
          required: true,
          width: 50
        },
        {
          name: 'location',
          label: 'Location:',
          type: 'text',
          required: true,
          width: 50
        },
        {
          name: 'monthYear',
          label: 'Month/Year:',
          type: 'text',
          required: true,
          width: 33
        },
        {
          name: 'pcoCompany',
          label: 'PCO Company:',
          type: 'text',
          required: true,
          width: 33
        },
        {
          name: 'pcoTechnician',
          label: 'PCO Technician:',
          type: 'text',
          required: true,
          width: 33
        },
        {
          name: 'qaSupervisor',
          label: 'QA Supervisor:',
          type: 'text',
          required: true,
          width: 50
        }
      ]
    },
    {
      title: 'Weekly Pest Monitoring Record',
      description: 'Weekly monitoring of pest control devices and findings',
      layout: 'table',
      fields: [
        {
          name: 'weeklyMonitoring',
          label: 'Weekly Pest Monitoring',
          type: 'table',
          required: true,
          tableConfig: {
            columns: [
              { header: 'Date', field: 'date', type: 'date', width: '12%' },
              { header: 'Area Inspected', field: 'areaInspected', type: 'text', width: '15%' },
              { header: 'Device/Monitoring Device Type', field: 'deviceType', type: 'text', width: '18%' },
              { header: 'Finding ID/Location', field: 'findingLocation', type: 'text', width: '15%' },
              { header: 'Findings', field: 'findings', type: 'text', width: '15%' },
              { header: 'Action Taken', field: 'actionTaken', type: 'text', width: '15%' },
              { header: 'Inspected By', field: 'inspectedBy', type: 'text', width: '10%' }
            ],
            minRows: 8,
            defaultRows: 10,
            allowAddRows: true
          }
        }
      ]
    },
    {
      title: 'Monthly Pest Control Service Summary',
      description: 'Monthly summary of pest control services',
      layout: 'table',
      fields: [
        {
          name: 'monthlyService',
          label: 'Monthly Service Summary',
          type: 'table',
          required: true,
          tableConfig: {
            columns: [
              { header: 'Service Date', field: 'serviceDate', type: 'date', width: '15%' },
              { header: 'PCO Technician Name', field: 'technicianName', type: 'text', width: '20%' },
              { header: 'Areas Treated', field: 'areasTreated', type: 'text', width: '15%' },
              { header: 'Pesticide Used (Name, EPA #)', field: 'pesticideUsed', type: 'text', width: '20%' },
              { header: 'Issues Noted', field: 'issuesNoted', type: 'text', width: '15%' },
              { header: 'Recommendations', field: 'recommendations', type: 'text', width: '15%' }
            ],
            minRows: 4,
            defaultRows: 6,
            allowAddRows: true
          }
        }
      ]
    },
    {
      title: 'Pest Sighting Log (Employee Reports)',
      description: 'Employee reports of pest sightings',
      layout: 'table',
      fields: [
        {
          name: 'pestSightings',
          label: 'Pest Sighting Reports',
          type: 'table',
          required: true,
          tableConfig: {
            columns: [
              { header: 'Date', field: 'date', type: 'date', width: '12%' },
              { header: 'Time', field: 'time', type: 'time', width: '10%' },
              { header: 'Location', field: 'location', type: 'text', width: '15%' },
              { header: 'Pest Type', field: 'pestType', type: 'text', width: '15%' },
              { header: 'Description', field: 'description', type: 'text', width: '20%' },
              { header: 'Reported By', field: 'reportedBy', type: 'text', width: '15%' },
              { header: 'Corrective Action', field: 'correctiveAction', type: 'text', width: '13%' }
            ],
            minRows: 5,
            defaultRows: 8,
            allowAddRows: true
          }
        }
      ]
    },
    {
      title: 'Verification Checklist (QA Weekly Review)',
      description: 'QA weekly verification checklist',
      layout: 'table',
      fields: [
        {
          name: 'qaVerification',
          label: 'QA Weekly Verification',
          type: 'table',
          required: true,
          tableConfig: {
            columns: [
              { header: 'Date', field: 'date', type: 'date', width: '15%' },
              { header: 'Floor Plan Reviewed', field: 'floorPlanReviewed', type: 'checkbox', width: '20%' },
              { header: 'Devices Checked', field: 'devicesChecked', type: 'checkbox', width: '20%' },
              { header: 'Findings Reviewed', field: 'findingsReviewed', type: 'checkbox', width: '20%' },
              { header: 'Corrective Actions Verified', field: 'correctiveActionsVerified', type: 'checkbox', width: '25%' }
            ],
            minRows: 4,
            defaultRows: 6,
            allowAddRows: true
          }
        }
      ]
    },
    {
      title: 'Attachments',
      description: 'Required documentation attachments',
      layout: 'standard',
      fields: [
        {
          name: 'facilityMapAttached',
          label: 'Pest Control Facility Map with Trap IDs',
          type: 'checkbox',
          required: false
        },
        {
          name: 'pcoLicensesAttached',
          label: 'Copies of PCO licenses and certifications',
          type: 'checkbox',
          required: false
        },
        {
          name: 'msdsAttached',
          label: 'MSDS for pesticides used',
          type: 'checkbox',
          required: false
        },
        {
          name: 'auditNotesAttached',
          label: 'Audit or inspection notes (if applicable)',
          type: 'checkbox',
          required: false
        },
        {
          name: 'additionalNotes',
          label: 'Additional Notes',
          type: 'textarea',
          rows: 4,
          placeholder: 'Any additional observations, concerns, or notes...'
        }
      ]
    }
  ]
};

async function createPestControlTemplate() {
  try {
    console.log('🐛 Creating Pest Control Log Template...');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    console.log('🔍 Finding admin user...');
    const adminUserId = await getAdminUser();
    console.log(`✅ Admin user found: ${adminUserId}`);

    // Check if template already exists
    const existingTemplate = await SOPTemplate.findOne({ 
      documentNumber: pestControlTemplate.documentNumber 
    });

    if (existingTemplate) {
      console.log(`⚠️  Template ${pestControlTemplate.documentNumber} already exists, updating...`);
      await SOPTemplate.findByIdAndUpdate(existingTemplate._id, {
        ...pestControlTemplate,
        updatedBy: adminUserId
      });
      console.log(`✅ Updated: ${pestControlTemplate.title}`);
    } else {
      const template = new SOPTemplate({
        ...pestControlTemplate,
        createdBy: adminUserId,
        isActive: true
      });

      await template.save();
      console.log(`✅ Created: ${pestControlTemplate.title} (${pestControlTemplate.documentNumber})`);
    }

    console.log('🎉 Pest Control Template creation completed!');
    
  } catch (error) {
    console.error('❌ Error creating template:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

createPestControlTemplate();
