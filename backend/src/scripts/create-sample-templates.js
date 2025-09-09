const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');
const SOPTemplate = require('../models/SOPTemplate');

// Load environment variables
dotenv.config();

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(async() => {
    console.log('MongoDB connected for sample template creation');

    try {
      // Get admin user
      const admin = await User.findOne({ role: 'admin' });

      if (!admin) {
        console.error('Admin user not found. Please run create-admin.js first.');
        throw new Error('Admin user not found. Please run create-admin.js first.');
      }

      // Sample SOP templates
      const templates = [
        {
          title: 'Pre-Operational Sanitation Inspection',
          description: 'Daily inspection of equipment and facilities before operations begin',
          documentNumber: 'SOP-SAN-001',
          version: 1,
          createdBy: admin._id,
          sections: [
            {
              title: 'Equipment Inspection',
              description: 'Inspect all food contact surfaces for cleanliness',
              fields: [
                {
                  name: 'slicerClean',
                  label: 'Meat Slicer Clean and Sanitized',
                  type: 'checkbox',
                  required: true
                },
                {
                  name: 'grinderClean',
                  label: 'Meat Grinder Clean and Sanitized',
                  type: 'checkbox',
                  required: true
                },
                {
                  name: 'tableClean',
                  label: 'Processing Tables Clean and Sanitized',
                  type: 'checkbox',
                  required: true
                },
                {
                  name: 'knivesClean',
                  label: 'Knives and Tools Clean and Sanitized',
                  type: 'checkbox',
                  required: true
                },
                {
                  name: 'equipmentNotes',
                  label: 'Notes on Equipment Condition',
                  type: 'textarea',
                  required: false,
                  placeholder: 'Enter any observations or issues'
                }
              ]
            },
            {
              title: 'Facility Inspection',
              description: 'Inspect facility for cleanliness and proper conditions',
              fields: [
                {
                  name: 'floorClean',
                  label: 'Floors Clean and Dry',
                  type: 'checkbox',
                  required: true
                },
                {
                  name: 'drainsFunctional',
                  label: 'Drains Functional and Clean',
                  type: 'checkbox',
                  required: true
                },
                {
                  name: 'wallsClean',
                  label: 'Walls and Ceilings Clean',
                  type: 'checkbox',
                  required: true
                },
                {
                  name: 'lightingFunctional',
                  label: 'Lighting Functional and Adequate',
                  type: 'checkbox',
                  required: true
                },
                {
                  name: 'facilityNotes',
                  label: 'Notes on Facility Condition',
                  type: 'textarea',
                  required: false,
                  placeholder: 'Enter any observations or issues'
                }
              ]
            },
            {
              title: 'Corrective Actions',
              description: 'Document any corrective actions taken',
              fields: [
                {
                  name: 'correctiveActions',
                  label: 'Corrective Actions Taken',
                  type: 'textarea',
                  required: false,
                  placeholder: 'Describe any corrective actions taken'
                },
                {
                  name: 'actionDate',
                  label: 'Date of Corrective Action',
                  type: 'date',
                  required: false
                },
                {
                  name: 'actionBy',
                  label: 'Corrective Action Performed By',
                  type: 'text',
                  required: false
                }
              ]
            }
          ]
        },
        {
          title: 'HACCP Monitoring - Critical Control Points',
          description: 'Daily monitoring of critical control points as defined in the HACCP plan',
          documentNumber: 'SOP-HACCP-001',
          version: 1,
          createdBy: admin._id,
          sections: [
            {
              title: 'Temperature Monitoring',
              description: 'Monitor and record temperatures at critical control points',
              fields: [
                {
                  name: 'coolerTemp',
                  label: 'Cooler Temperature (°F)',
                  type: 'number',
                  required: true,
                  placeholder: 'Enter temperature'
                },
                {
                  name: 'freezerTemp',
                  label: 'Freezer Temperature (°F)',
                  type: 'number',
                  required: true,
                  placeholder: 'Enter temperature'
                },
                {
                  name: 'cookingTemp',
                  label: 'Cooking Temperature (°F)',
                  type: 'number',
                  required: true,
                  placeholder: 'Enter temperature'
                },
                {
                  name: 'tempCheckTime',
                  label: 'Time of Temperature Check',
                  type: 'text',
                  required: true,
                  placeholder: 'HH:MM AM/PM'
                }
              ]
            },
            {
              title: 'Product Testing',
              description: 'Record results of microbiological or other product testing',
              fields: [
                {
                  name: 'testType',
                  label: 'Type of Test Performed',
                  type: 'select',
                  required: true,
                  options: ['E. coli', 'Listeria', 'Salmonella', 'Other']
                },
                {
                  name: 'testResult',
                  label: 'Test Result',
                  type: 'select',
                  required: true,
                  options: ['Negative', 'Positive', 'Pending']
                },
                {
                  name: 'testDate',
                  label: 'Date of Test',
                  type: 'date',
                  required: true
                },
                {
                  name: 'testNotes',
                  label: 'Notes on Testing',
                  type: 'textarea',
                  required: false,
                  placeholder: 'Enter any additional information'
                }
              ]
            }
          ]
        }
      ];

      // Create templates
      for (const template of templates) {
        // Check if template already exists
        const existingTemplate = await SOPTemplate.findOne({
          documentNumber: template.documentNumber
        });

        if (existingTemplate) {
          console.log(`Template ${template.documentNumber} already exists`);
        } else {
          const newTemplate = await SOPTemplate.create(template);
          console.log(`Template created: ${newTemplate.title} (${newTemplate.documentNumber})`);
        }
      }

      console.log('Sample templates created successfully');
    } catch (error) {
      console.error('Error creating sample templates:', error);
    }

    // Disconnect from MongoDB
    mongoose.disconnect();
  })
  .catch(err => {
    console.error('Error connecting to MongoDB:', err);
    throw new Error(`Error connecting to MongoDB: ${err}`);
  });
