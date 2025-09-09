const { SOPFormImport, SOPFormTemplate } = require('../models');
const { logger } = require('../utils/logger');

/**
 * @desc    Get all SOP form imports
 * @route   GET /api/sop-form-imports
 * @access  Private/Admin
 */
exports.getFormImports = async(req, res) => {
  try {
    // Build query
    const query = {};

    // Filter by status if specified
    if (req.query.status) {
      query.status = req.query.status;
    }

    // Filter by importedBy if specified
    if (req.query.importedBy) {
      query.importedBy = req.query.importedBy;
    }

    // Execute query with pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const startIndex = (page - 1) * limit;

    const formImports = await SOPFormImport.find(query)
      .sort({ createdAt: -1 })
      .skip(startIndex)
      .limit(limit)
      .populate('importedBy', 'name email')
      .populate('formTemplate', 'title documentNumber')
      .populate('sopTemplate', 'title documentNumber version');

    const total = await SOPFormImport.countDocuments(query);

    res.status(200).json({
      success: true,
      count: formImports.length,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit)
      },
      data: formImports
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
 * @desc    Get single SOP form import
 * @route   GET /api/sop-form-imports/:id
 * @access  Private/Admin
 */
exports.getFormImport = async(req, res) => {
  try {
    const formImport = await SOPFormImport.findById(req.params.id)
      .populate('importedBy', 'name email')
      .populate('formTemplate', 'title documentNumber filename')
      .populate('sopTemplate', 'title documentNumber version');

    if (!formImport) {
      return res.status(404).json({
        success: false,
        message: `Form import not found with id of ${req.params.id}`
      });
    }

    res.status(200).json({
      success: true,
      data: formImport
    });
  } catch (error) {
    // Check if error is a valid ObjectId
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: `Invalid form import ID format: ${req.params.id}`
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
 * @desc    Retry a failed SOP form import conversion
 * @route   POST /api/sop-form-imports/:id/retry
 * @access  Private/Admin
 */
exports.retryFormImport = async(req, res) => {
  try {
    const formImport = await SOPFormImport.findById(req.params.id);

    if (!formImport) {
      return res.status(404).json({
        success: false,
        message: `Form import not found with id of ${req.params.id}`
      });
    }

    // Check if the import is in a failed state
    if (formImport.status !== 'failed') {
      return res.status(400).json({
        success: false,
        message: `Cannot retry an import that is not in a failed state. Current status: ${formImport.status}`
      });
    }

    // Check if the form template exists
    const formTemplate = await SOPFormTemplate.findById(formImport.formTemplate);

    if (!formTemplate) {
      return res.status(404).json({
        success: false,
        message: 'The associated form template no longer exists'
      });
    }

    // Check if already imported
    if (formTemplate.isImported && formTemplate.importedTemplateId) {
      return res.status(400).json({
        success: false,
        message: 'This form template has already been converted to an SOP template'
      });
    }

    // Update the import status
    formImport.status = 'converting';
    formImport.error = null;
    await formImport.save();

    // Add a log entry
    await formImport.addLog('info', 'Retrying conversion', { retryBy: req.user._id });

    // Convert to SOP template
    const sopTemplate = await formTemplate.convertToSOPTemplate(req.user._id);

    // Update the import record
    await formImport.markCompleted(sopTemplate._id, {
      fieldsConverted: formTemplate.fields.length,
      sectionsCreated: sopTemplate.sections.length
    });

    res.status(200).json({
      success: true,
      data: {
        formImport: {
          _id: formImport._id,
          status: formImport.status
        },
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
    // Mark the import as failed again
    try {
      const formImport = await SOPFormImport.findById(req.params.id);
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
 * @desc    Delete SOP form import
 * @route   DELETE /api/sop-form-imports/:id
 * @access  Private/Admin
 */
exports.deleteFormImport = async(req, res) => {
  try {
    const formImport = await SOPFormImport.findById(req.params.id);

    if (!formImport) {
      return res.status(404).json({
        success: false,
        message: `Form import not found with id of ${req.params.id}`
      });
    }

    // Check if the import is completed and has a template
    if (formImport.status === 'converted' && formImport.sopTemplate) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete an import that has successfully created an SOP template'
      });
    }

    // Delete the import
    await formImport.deleteOne();

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (error) {
    // Check if error is a valid ObjectId
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: `Invalid form import ID format: ${req.params.id}`
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};
