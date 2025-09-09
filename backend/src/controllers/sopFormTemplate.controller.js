const fs = require('fs');
const path = require('path');
const { SOPFormTemplate, SOPFormImport } = require('../models');
const { parseHtmlForm } = require('../utils/formParser');
const { logger } = require('../utils/logger');

/**
 * @desc    Get all SOP form templates
 * @route   GET /api/sop-form-templates
 * @access  Private/Admin
 */
exports.getFormTemplates = async(req, res) => {
  try {
    // Build query
    const query = {};

    // Filter by category if specified
    if (req.query.category) {
      query.category = req.query.category;
    }

    // Filter by formType if specified
    if (req.query.formType) {
      query.formType = req.query.formType;
    }

    // Filter by isActive if specified
    if (req.query.isActive) {
      query.isActive = req.query.isActive === 'true';
    }

    // Filter by isImported if specified
    if (req.query.isImported) {
      query.isImported = req.query.isImported === 'true';
    }

    // Execute query with pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const startIndex = (page - 1) * limit;

    const formTemplates = await SOPFormTemplate.find(query)
      .select('-htmlContent -cssContent') // Exclude large fields
      .sort({ createdAt: -1 })
      .skip(startIndex)
      .limit(limit)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .populate('importedBy', 'name email');

    const total = await SOPFormTemplate.countDocuments(query);

    res.status(200).json({
      success: true,
      count: formTemplates.length,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit)
      },
      data: formTemplates
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

/**
 * @desc    Get single SOP form template
 * @route   GET /api/sop-form-templates/:id
 * @access  Private/Admin
 */
exports.getFormTemplate = async(req, res) => {
  try {
    const formTemplate = await SOPFormTemplate.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .populate('importedBy', 'name email')
      .populate('importedTemplateId', 'title documentNumber version');

    if (!formTemplate) {
      return res.status(404).json({
        success: false,
        message: `Form template not found with id of ${req.params.id}`
      });
    }

    res.status(200).json({
      success: true,
      data: formTemplate
    });
  } catch (error) {
    // Check if error is a valid ObjectId
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: `Invalid form template ID format: ${req.params.id}`
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

/**
 * @desc    Upload and create new SOP form template from HTML file
 * @route   POST /api/sop-form-templates/upload
 * @access  Private/Admin
 */
exports.uploadFormTemplate = async(req, res) => {
  try {
    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an HTML file'
      });
    }

    // Get file details
    const { originalname, path: filePath, mimetype, size } = req.file;

    // Validate file type
    if (mimetype !== 'text/html') {
      // Delete the uploaded file
      fs.unlinkSync(filePath);

      return res.status(400).json({
        success: false,
        message: 'Please upload an HTML file'
      });
    }

    // Read the file content
    const htmlContent = fs.readFileSync(filePath, 'utf8');

    // Create a new import record
    const formImport = await SOPFormImport.create({
      originalFile: {
        name: originalname,
        path: filePath,
        type: mimetype,
        size
      },
      importedBy: req.user._id,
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
    const baseFilename = path.basename(originalname, '.html');
    const documentNumber = `SOP-${baseFilename.replace(/[^a-zA-Z0-9]/g, '-').toUpperCase()}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;

    // Create the form template
    const formTemplate = await SOPFormTemplate.create({
      title: baseFilename.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()),
      filename: originalname,
      htmlContent,
      cssContent,
      documentNumber,
      createdBy: req.user._id,
      structure,
      fields,
      formType: structure.tables && structure.tables.length > 0 ? 'table' : 'standard',
      category: getCategoryFromFilename(baseFilename)
    });

    // Update the import record with the form template ID
    formImport.formTemplate = formTemplate._id;
    formImport.status = 'parsed';
    await formImport.save();

    res.status(201).json({
      success: true,
      data: {
        formTemplate: {
          _id: formTemplate._id,
          title: formTemplate.title,
          documentNumber: formTemplate.documentNumber,
          category: formTemplate.category,
          formType: formTemplate.formType
        },
        importId: formImport._id
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

/**
 * @desc    Convert SOP form template to SOP template
 * @route   POST /api/sop-form-templates/:id/convert
 * @access  Private/Admin
 */
exports.convertToSOPTemplate = async(req, res) => {
  try {
    const formTemplate = await SOPFormTemplate.findById(req.params.id);

    if (!formTemplate) {
      return res.status(404).json({
        success: false,
        message: `Form template not found with id of ${req.params.id}`
      });
    }

    // Check if already imported
    if (formTemplate.isImported && formTemplate.importedTemplateId) {
      return res.status(400).json({
        success: false,
        message: 'This form template has already been converted to an SOP template'
      });
    }

    // Find the import record
    const formImport = await SOPFormImport.findOne({ formTemplate: formTemplate._id });

    if (formImport) {
      formImport.status = 'converting';
      await formImport.save();
    }

    // Convert to SOP template
    const sopTemplate = await formTemplate.convertToSOPTemplate(req.user._id);

    // Update the import record
    if (formImport) {
      await formImport.markCompleted(sopTemplate._id, {
        fieldsConverted: formTemplate.fields.length,
        sectionsCreated: sopTemplate.sections.length
      });
    }

    res.status(200).json({
      success: true,
      data: {
        formTemplate: {
          _id: formTemplate._id,
          title: formTemplate.title,
          documentNumber: formTemplate.documentNumber
        },
        sopTemplate: {
          _id: sopTemplate._id,
          title: sopTemplate.title,
          documentNumber: sopTemplate.documentNumber,
          version: sopTemplate.version
        }
      }
    });
  } catch (error) {
    // If there's an import record, mark it as failed
    try {
      const formImport = await SOPFormImport.findOne({ formTemplate: req.params.id });
      if (formImport) {
        await formImport.markFailed(error);
      }
    } catch (importError) {
      logger.error('Error updating import record:', { error: importError.message, stack: importError.stack });
    }

    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

/**
 * @desc    Delete SOP form template
 * @route   DELETE /api/sop-form-templates/:id
 * @access  Private/Admin
 */
exports.deleteFormTemplate = async(req, res) => {
  try {
    const formTemplate = await SOPFormTemplate.findById(req.params.id);

    if (!formTemplate) {
      return res.status(404).json({
        success: false,
        message: `Form template not found with id of ${req.params.id}`
      });
    }

    // Check if already imported and has a template
    if (formTemplate.isImported && formTemplate.importedTemplateId) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete a form template that has been converted to an SOP template'
      });
    }

    // Delete the form template
    await formTemplate.deleteOne();

    // Delete any associated import records
    await SOPFormImport.deleteMany({ formTemplate: formTemplate._id });

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (error) {
    // Check if error is a valid ObjectId
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: `Invalid form template ID format: ${req.params.id}`
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

/**
 * Helper function to determine category from filename
 */
function getCategoryFromFilename(filename) {
  const lowerFilename = filename.toLowerCase();

  if (lowerFilename.includes('sanit') || lowerFilename.includes('clean')) {
    return 'sanitation';
  } else if (lowerFilename.includes('haccp') || lowerFilename.includes('ccp')) {
    return 'haccp';
  } else if (lowerFilename.includes('receiv') || lowerFilename.includes('temp log')) {
    return 'receiving';
  } else if (lowerFilename.includes('process') || lowerFilename.includes('weight')) {
    return 'processing';
  } else if (lowerFilename.includes('pack')) {
    return 'packaging';
  } else if (lowerFilename.includes('ship')) {
    return 'shipping';
  } else {
    return 'other';
  }
}
