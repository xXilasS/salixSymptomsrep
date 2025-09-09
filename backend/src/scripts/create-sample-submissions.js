const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');
const SOPTemplate = require('../models/SOPTemplate');
const SOPSubmission = require('../models/SOPSubmission');
const Tenant = require('../models/Tenant');
const Location = require('../models/Location');

// Load environment variables
dotenv.config();

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log('MongoDB connected for sample submission creation');
    
    try {
      // Get users
      const qaUser = await User.findOne({ role: 'qa' });
      const usdaUser = await User.findOne({ role: 'usda' });
      
      if (!qaUser || !usdaUser) {
        console.error('QA or USDA user not found. Please run create-admin.js first.');
        process.exit(1);
      }
      
      // Get templates
      const templates = await SOPTemplate.find();
      
      if (templates.length === 0) {
        console.error('No templates found. Please run create-sample-templates.js first.');
        process.exit(1);
      }
      
      // Get tenant and location
      const tenant = await Tenant.findOne();
      const location = await Location.findOne();
      
      if (!tenant || !location) {
        console.error('Tenant or Location not found. Please run create-sample-tenants-locations.js first.');
        process.exit(1);
      }
      
      // Sample submissions
      const submissions = [
        {
          template: templates[0]._id,
          submittedBy: qaUser._id,
          tenant: tenant._id,
          location: location._id,
          status: 'draft',
          formData: {
            slicerClean: true,
            grinderClean: true,
            tableClean: true,
            knivesClean: false,
            equipmentNotes: 'Some knives need additional sanitizing',
            floorClean: true,
            drainsFunctional: true,
            wallsClean: true,
            lightingFunctional: true,
            facilityNotes: 'All areas clean and functional',
            correctiveActions: 'Knives were re-sanitized before use',
            actionDate: new Date().toISOString().split('T')[0],
            actionBy: qaUser.name
          },
          version: templates[0].version,
          documentNumber: templates[0].documentNumber
        },
        {
          template: templates[0]._id,
          submittedBy: qaUser._id,
          tenant: tenant._id,
          location: location._id,
          status: 'submitted',
          formData: {
            slicerClean: true,
            grinderClean: true,
            tableClean: true,
            knivesClean: true,
            equipmentNotes: 'All equipment properly sanitized',
            floorClean: true,
            drainsFunctional: true,
            wallsClean: true,
            lightingFunctional: true,
            facilityNotes: 'All areas clean and functional',
            correctiveActions: '',
            actionDate: '',
            actionBy: ''
          },
          version: templates[0].version,
          documentNumber: templates[0].documentNumber
        },
        {
          template: templates[1]._id,
          submittedBy: qaUser._id,
          tenant: tenant._id,
          location: location._id,
          status: 'submitted',
          formData: {
            coolerTemp: 38,
            freezerTemp: 0,
            cookingTemp: 165,
            tempCheckTime: '08:30 AM',
            testType: 'E. coli',
            testResult: 'Negative',
            testDate: new Date().toISOString().split('T')[0],
            testNotes: 'All tests passed'
          },
          version: templates[1].version,
          documentNumber: templates[1].documentNumber
        },
        {
          template: templates[1]._id,
          submittedBy: qaUser._id,
          tenant: tenant._id,
          location: location._id,
          status: 'approved',
          reviewedBy: usdaUser._id,
          reviewDate: new Date(),
          reviewComments: 'All parameters within acceptable ranges',
          formData: {
            coolerTemp: 36,
            freezerTemp: -2,
            cookingTemp: 168,
            tempCheckTime: '09:15 AM',
            testType: 'Listeria',
            testResult: 'Negative',
            testDate: new Date(Date.now() - 86400000).toISOString().split('T')[0], // Yesterday
            testNotes: 'All tests passed'
          },
          version: templates[1].version,
          documentNumber: templates[1].documentNumber
        },
        {
          template: templates[0]._id,
          submittedBy: qaUser._id,
          tenant: tenant._id,
          location: location._id,
          status: 'rejected',
          reviewedBy: usdaUser._id,
          reviewDate: new Date(),
          reviewComments: 'Corrective actions not properly documented. Please provide more details.',
          formData: {
            slicerClean: true,
            grinderClean: false,
            tableClean: true,
            knivesClean: true,
            equipmentNotes: 'Grinder needs additional cleaning',
            floorClean: true,
            drainsFunctional: true,
            wallsClean: true,
            lightingFunctional: true,
            facilityNotes: 'All areas clean and functional',
            correctiveActions: 'Cleaned grinder',
            actionDate: new Date(Date.now() - 172800000).toISOString().split('T')[0], // 2 days ago
            actionBy: qaUser.name
          },
          version: templates[0].version,
          documentNumber: templates[0].documentNumber
        }
      ];
      
      // Create submissions
      for (const submission of submissions) {
        // Check if similar submission already exists
        const existingSubmission = await SOPSubmission.findOne({ 
          template: submission.template,
          submittedBy: submission.submittedBy,
          status: submission.status
        });
        
        if (existingSubmission) {
          console.log(`Similar submission already exists for template ${submission.documentNumber} with status ${submission.status}`);
        } else {
          const newSubmission = await SOPSubmission.create(submission);
          console.log(`Submission created for template ${submission.documentNumber} with status ${submission.status}`);
        }
      }
      
      console.log('Sample submissions created successfully');
    } catch (error) {
      console.error('Error creating sample submissions:', error);
    }
    
    // Disconnect from MongoDB
    mongoose.disconnect();
  })
  .catch(err => {
    console.error('Error connecting to MongoDB:', err);
    process.exit(1);
  });
