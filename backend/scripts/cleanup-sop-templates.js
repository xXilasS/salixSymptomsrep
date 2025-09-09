const mongoose = require('mongoose');
require('dotenv').config();

const SOPTemplate = require('../src/models/SOPTemplate');

async function cleanupSOPTemplates() {
  try {
    console.log('🧹 Starting SOP Template Cleanup...');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Templates to delete (by document number)
    const templatesToDelete = [
      'SOP-003', // Packaging Standards
      'SOP-004', // Storage Procedures  
      'SOP-005', // Equipment Maintenance
      'SOP-007'  // Cooler Temperature Monitoring (duplicate)
    ];

    // Delete unwanted templates
    console.log('\n🗑️  Deleting unwanted templates...');
    for (const docNumber of templatesToDelete) {
      const result = await SOPTemplate.deleteOne({ documentNumber: docNumber });
      if (result.deletedCount > 0) {
        console.log(`✅ Deleted template: ${docNumber}`);
      } else {
        console.log(`⚠️  Template not found: ${docNumber}`);
      }
    }

    // Update document numbers for remaining templates
    console.log('\n📝 Updating document numbers...');
    
    // Heat Pack Temperature Log: SOP-006 → SOP-003
    await SOPTemplate.updateOne(
      { documentNumber: 'SOP-006' },
      { documentNumber: 'SOP-003' }
    );
    console.log('✅ Updated Heat Pack Temperature Log: SOP-006 → SOP-003');

    // Product Receiving Temperature Log: SOP-008 → SOP-004
    await SOPTemplate.updateOne(
      { documentNumber: 'SOP-008' },
      { documentNumber: 'SOP-004' }
    );
    console.log('✅ Updated Product Receiving Temperature Log: SOP-008 → SOP-004');

    // Weight Formulation Record: SOP-009 → SOP-005
    await SOPTemplate.updateOne(
      { documentNumber: 'SOP-009' },
      { documentNumber: 'SOP-005' }
    );
    console.log('✅ Updated Weight Formulation Record: SOP-009 → SOP-005');

    // HACCP Process Type: HACCP-RTE-001 → SOP-006
    await SOPTemplate.updateOne(
      { documentNumber: 'HACCP-RTE-001' },
      { documentNumber: 'SOP-006' }
    );
    console.log('✅ Updated HACCP Process Type: HACCP-RTE-001 → SOP-006');

    // Verify final state
    console.log('\n📊 Final template list:');
    const finalTemplates = await SOPTemplate.find({})
      .select('title documentNumber category')
      .sort({ documentNumber: 1 });

    finalTemplates.forEach((template, index) => {
      console.log(`${index + 1}. ${template.documentNumber} - ${template.title} (${template.category})`);
    });

    console.log(`\n🎉 Cleanup completed! Total templates: ${finalTemplates.length}`);
    
    if (finalTemplates.length !== 6) {
      console.log('⚠️  Warning: Expected 6 templates, but found', finalTemplates.length);
    }

  } catch (error) {
    console.error('❌ Error during cleanup:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

// Run the cleanup
cleanupSOPTemplates();
