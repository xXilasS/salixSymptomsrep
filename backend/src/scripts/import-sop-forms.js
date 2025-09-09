const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const { SOPFormTemplate, SOPFormImport, User } = require('../models');
const { parseHtmlForm } = require('../utils/formParser');

// Load environment variables
dotenv.config();

// Connect to MongoDB
console.log('Connecting to MongoDB...');
console.log('MongoDB URI:', process.env.MONGODB_URI);
mongoose.connect(process.env.MONGODB_URI)
  .then(async() => {
    console.log('MongoDB connected for SOP form import');

    try {
      // Find admin user
      const adminUser = await User.findOne({ role: 'admin' });

      if (!adminUser) {
        console.error('Admin user not found. Please run create-admin.js first.');
        throw new Error('Admin user not found. Please run create-admin.js first.');
      }

      // Path to SOP forms directory
      const formsDir = path.join(__dirname, '../../../SOP FORMS');

      // Check if directory exists
      if (!fs.existsSync(formsDir)) {
        console.error(`SOP forms directory not found: ${formsDir}`);
        throw new Error(`SOP forms directory not found: ${formsDir}`);
      }

      // Get all HTML files
      const files = fs.readdirSync(formsDir)
        .filter(file => file.endsWith('.html') && !file.startsWith('.'));

      console.log(`Found ${files.length} HTML files in ${formsDir}`);

      // Process each file
      for (const file of files) {
        const filePath = path.join(formsDir, file);
        console.log(`Processing ${file}...`);

        try {
          // Check if file already imported
          const existingTemplate = await SOPFormTemplate.findOne({ filename: file });

          if (existingTemplate) {
            console.log(`File ${file} already imported as template ${existingTemplate._id}`);
            continue;
          }

          // Read the file content
          const htmlContent = fs.readFileSync(filePath, 'utf8');

          // Create a new import record
          const formImport = await SOPFormImport.create({
            originalFile: {
              name: file,
              path: filePath,
              type: 'text/html',
              size: fs.statSync(filePath).size
            },
            importedBy: adminUser._id,
            status: 'pending'
          });

          // Parse the HTML content
          const { structure, fields, cssContent } = await parseHtmlForm(htmlContent);

          // Update the import record with parsing details
          await formImport.updateParsingDetails({
            detectedFields: fields.length,
            detectedTables: structure.tables ? structure.tables.length : 0,
            detectedSections: structure.sections ? structure.sections.length : 0,
            complexity: fields.length > 20 ? 'complex' : fields.length > 10 ? 'medium' : 'simple'
          });

          // Generate a document number based on the filename
          const baseFilename = path.basename(file, '.html');
          const documentNumber = `SOP-${baseFilename.replace(/[^a-zA-Z0-9]/g, '-').toUpperCase()}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;

          // Determine category from filename
          let category = 'other';
          const lowerFilename = baseFilename.toLowerCase();

          if (lowerFilename.includes('sanit') || lowerFilename.includes('clean')) {
            category = 'sanitation';
          } else if (lowerFilename.includes('haccp') || lowerFilename.includes('ccp') || lowerFilename.includes('heat') || lowerFilename.includes('temp')) {
            category = 'haccp';
          } else if (lowerFilename.includes('receiv')) {
            category = 'receiving';
          } else if (lowerFilename.includes('process') || lowerFilename.includes('weight')) {
            category = 'processing';
          } else if (lowerFilename.includes('pack')) {
            category = 'packaging';
          } else if (lowerFilename.includes('ship')) {
            category = 'shipping';
          }

          // Create the form template
          const formTemplate = await SOPFormTemplate.create({
            title: baseFilename.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()),
            filename: file,
            htmlContent,
            cssContent,
            documentNumber,
            createdBy: adminUser._id,
            structure,
            fields,
            formType: structure.tables && structure.tables.length > 0 ? 'table' : 'standard',
            category
          });

          // Update the import record with the form template ID
          formImport.formTemplate = formTemplate._id;
          formImport.status = 'parsed';
          await formImport.save();

          console.log(`Successfully imported ${file} as template ${formTemplate._id}`);

          // Convert to SOP template
          try {
            formImport.status = 'converting';
            await formImport.save();

            const sopTemplate = await formTemplate.convertToSOPTemplate(adminUser._id);

            await formImport.markCompleted(sopTemplate._id, {
              fieldsConverted: formTemplate.fields.length,
              sectionsCreated: sopTemplate.sections.length
            });

            console.log(`Successfully converted to SOP template ${sopTemplate._id}`);
          } catch (conversionError) {
            console.error(`Error converting ${file} to SOP template:`, conversionError);
            await formImport.markFailed(conversionError);
          }
        } catch (fileError) {
          console.error(`Error processing file ${file}:`, fileError);
        }
      }

      console.log('SOP form import completed');
    } catch (error) {
      console.error('Error importing SOP forms:', error);
    }

    // Disconnect from MongoDB
    mongoose.disconnect();
  })
  .catch(err => {
    console.error('Error connecting to MongoDB:', err);
    throw new Error(`Error connecting to MongoDB: ${err}`);
  });
