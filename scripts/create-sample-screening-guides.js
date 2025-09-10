const mongoose = require('mongoose');
const SymptomGuide = require('../backend/src/models/SymptomGuide');
const User = require('../backend/src/models/User');
const Tenant = require('../backend/src/models/Tenant');

// Sample screening guides data
const sampleGuides = [
  {
    id: 'chest_pain',
    title: 'Chest Pain Screening',
    description: 'Comprehensive screening for chest pain symptoms to determine appropriate care level and urgency',
    category: 'emergency',
    synonyms: ['chest discomfort', 'chest pressure', 'chest tightness'],
    keywords: ['pain', 'chest', 'heart', 'cardiac'],
    questions: [
      {
        id: 'q1',
        prompt: 'Is the chest pain severe, crushing, or associated with fainting?',
        type: 'yes-no',
        answers: [
          {
            label: 'Yes - Severe/crushing pain or fainting',
            next: null,
            dispositionTag: 'ER_NOW',
            priority: 10
          },
          {
            label: 'No - Mild to moderate pain',
            next: 'q2',
            dispositionTag: null,
            priority: 5
          }
        ],
        required: true
      },
      {
        id: 'q2',
        prompt: 'Are you experiencing shortness of breath, sweating, or nausea with the chest pain?',
        type: 'yes-no',
        answers: [
          {
            label: 'Yes - Multiple symptoms present',
            next: null,
            dispositionTag: 'URGENT_CARE_NOW',
            priority: 8
          },
          {
            label: 'No - Chest pain only',
            next: 'q3',
            dispositionTag: null,
            priority: 3
          }
        ],
        required: true
      },
      {
        id: 'q3',
        prompt: 'How long have you been experiencing this chest pain?',
        type: 'single-choice',
        answers: [
          {
            label: 'Less than 30 minutes',
            next: null,
            dispositionTag: 'NURSE_TRIAGE_IMMEDIATE',
            priority: 7
          },
          {
            label: '30 minutes to 2 hours',
            next: null,
            dispositionTag: 'APPT_WITHIN_24_48H_PCP',
            priority: 4
          },
          {
            label: 'More than 2 hours',
            next: null,
            dispositionTag: 'APPT_WITHIN_24_48H_PCP',
            priority: 3
          }
        ],
        required: true
      }
    ],
    estimatedDuration: 5,
    priority: 9,
    isActive: true,
    isPublished: true
  },
  {
    id: 'temperature_monitoring',
    title: 'Temperature Monitoring',
    description: 'Food safety temperature monitoring and compliance screening for refrigeration units',
    category: 'food-safety',
    synonyms: ['temp check', 'temperature log', 'cooler check'],
    keywords: ['temperature', 'monitoring', 'food safety', 'refrigeration'],
    questions: [
      {
        id: 'q1',
        prompt: 'What is the current temperature reading?',
        type: 'single-choice',
        answers: [
          {
            label: 'Above 40°F (Critical violation)',
            next: null,
            dispositionTag: 'CRITICAL_TEMP_VIOLATION',
            priority: 10
          },
          {
            label: '35-40°F (Warning range)',
            next: 'q2',
            dispositionTag: null,
            priority: 6
          },
          {
            label: 'Below 35°F (Safe range)',
            next: null,
            dispositionTag: 'SAFE_TEMPERATURE',
            priority: 1
          }
        ],
        required: true,
        helpText: 'Check the digital thermometer display and record the exact temperature'
      },
      {
        id: 'q2',
        prompt: 'How long has the temperature been in the warning range?',
        type: 'single-choice',
        answers: [
          {
            label: 'More than 2 hours',
            next: null,
            dispositionTag: 'TEMP_ALERT_REQUIRED',
            priority: 8
          },
          {
            label: '1-2 hours',
            next: 'q3',
            dispositionTag: null,
            priority: 5
          },
          {
            label: 'Less than 1 hour',
            next: null,
            dispositionTag: 'TEMP_ALERT_REQUIRED',
            priority: 4
          }
        ],
        required: true
      },
      {
        id: 'q3',
        prompt: 'Have corrective actions been taken?',
        type: 'yes-no',
        answers: [
          {
            label: 'Yes - Actions documented',
            next: null,
            dispositionTag: 'SAFE_TEMPERATURE',
            priority: 2
          },
          {
            label: 'No - No actions taken',
            next: null,
            dispositionTag: 'IMMEDIATE_CORRECTIVE_ACTION',
            priority: 7
          }
        ],
        required: true
      }
    ],
    estimatedDuration: 3,
    priority: 8,
    isActive: true,
    isPublished: true
  },
  {
    id: 'species_verification',
    title: 'Species Verification',
    description: 'Verify product species matches labeling for USDA compliance and food safety',
    category: 'compliance',
    synonyms: ['species check', 'product verification', 'label verification'],
    keywords: ['species', 'verification', 'labeling', 'compliance'],
    questions: [
      {
        id: 'q1',
        prompt: 'Does the product species match the label description?',
        type: 'yes-no',
        answers: [
          {
            label: 'No - Species mismatch detected',
            next: null,
            dispositionTag: 'CRITICAL_MISLABELING',
            priority: 10
          },
          {
            label: 'Yes - Species matches label',
            next: 'q2',
            dispositionTag: null,
            priority: 2
          }
        ],
        required: true,
        helpText: 'Compare the actual product with the species listed on the packaging label'
      },
      {
        id: 'q2',
        prompt: 'Is proper documentation present and complete?',
        type: 'single-choice',
        answers: [
          {
            label: 'Missing required documentation',
            next: null,
            dispositionTag: 'DOCUMENTATION_REQUIRED',
            priority: 7
          },
          {
            label: 'Documentation incomplete',
            next: 'q3',
            dispositionTag: null,
            priority: 5
          },
          {
            label: 'Documentation complete and accurate',
            next: null,
            dispositionTag: 'VERIFICATION_COMPLETE',
            priority: 1
          }
        ],
        required: true
      },
      {
        id: 'q3',
        prompt: 'Can missing documentation be obtained within 24 hours?',
        type: 'yes-no',
        answers: [
          {
            label: 'Yes - Documentation can be obtained',
            next: null,
            dispositionTag: 'DOCUMENTATION_REQUIRED',
            priority: 4
          },
          {
            label: 'No - Documentation not available',
            next: null,
            dispositionTag: 'COMPLIANCE_VIOLATION',
            priority: 8
          }
        ],
        required: true
      }
    ],
    estimatedDuration: 4,
    priority: 7,
    isActive: true,
    isPublished: true
  },
  {
    id: 'haccp_ccp_monitoring',
    title: 'HACCP Critical Control Point Monitoring',
    description: 'Monitor critical control points in HACCP system for food safety compliance',
    category: 'haccp-process',
    synonyms: ['ccp monitoring', 'critical control', 'haccp check'],
    keywords: ['haccp', 'ccp', 'critical control', 'monitoring'],
    questions: [
      {
        id: 'q1',
        prompt: 'Are all CCP parameters within acceptable limits?',
        type: 'yes-no',
        answers: [
          {
            label: 'No - Critical deviation detected',
            next: null,
            dispositionTag: 'IMMEDIATE_CORRECTIVE_ACTION',
            priority: 10
          },
          {
            label: 'Yes - All parameters normal',
            next: 'q2',
            dispositionTag: null,
            priority: 2
          }
        ],
        required: true,
        helpText: 'Check temperature, pH, time, and other critical parameters against established limits'
      },
      {
        id: 'q2',
        prompt: 'Have monitoring records been properly documented?',
        type: 'yes-no',
        answers: [
          {
            label: 'No - Documentation incomplete',
            next: null,
            dispositionTag: 'DOCUMENTATION_REQUIRED',
            priority: 6
          },
          {
            label: 'Yes - All records complete',
            next: 'q3',
            dispositionTag: null,
            priority: 1
          }
        ],
        required: true
      },
      {
        id: 'q3',
        prompt: 'Are verification activities up to date?',
        type: 'yes-no',
        answers: [
          {
            label: 'No - Verification overdue',
            next: null,
            dispositionTag: 'COMPLIANCE_VIOLATION',
            priority: 7
          },
          {
            label: 'Yes - Verification current',
            next: null,
            dispositionTag: 'CCP_COMPLIANT',
            priority: 1
          }
        ],
        required: true
      }
    ],
    estimatedDuration: 6,
    priority: 9,
    isActive: true,
    isPublished: true
  }
];

async function createSampleGuides() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/salix-sop');
    console.log('Connected to MongoDB');

    // Find a user to assign as creator (use first admin user)
    const adminUser = await User.findOne({ role: 'admin' });
    if (!adminUser) {
      console.error('No admin user found. Please create an admin user first.');
      process.exit(1);
    }

    // Find default tenant
    const tenant = await Tenant.findOne();
    if (!tenant) {
      console.error('No tenant found. Please create a tenant first.');
      process.exit(1);
    }

    console.log(`Creating sample guides for user: ${adminUser.name} (${adminUser.email})`);
    console.log(`Tenant: ${tenant.name}`);

    // Clear existing sample guides
    await SymptomGuide.deleteMany({ 
      id: { $in: sampleGuides.map(g => g.id) }
    });
    console.log('Cleared existing sample guides');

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
      console.log(`✓ Created guide: ${guide.title}`);
    }

    console.log('\n🎉 Successfully created all sample screening guides!');
    console.log('\nGuides created:');
    sampleGuides.forEach((guide, index) => {
      console.log(`${index + 1}. ${guide.title} (${guide.category})`);
    });

  } catch (error) {
    console.error('Error creating sample guides:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\nDisconnected from MongoDB');
  }
}

// Run the script
if (require.main === module) {
  createSampleGuides();
}

module.exports = { createSampleGuides, sampleGuides };
