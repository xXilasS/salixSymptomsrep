const sopTemplateService = require('../services/sopTemplate.service');
const SOPTemplate = require('../models/SOPTemplate');
const mongoose = require('mongoose');

/**
 * @desc    Get all SOP templates
 * @route   GET /api/sop-templates
 * @access  Private
 */
exports.getTemplates = async(req, res) => {
  console.log('🔍 SOP Templates function called');
  console.log('🔍 req.user exists:', !!req.user);
  console.log('🔍 req.user value:', req.user);

  try {
    // Safety check for req.user
    if (!req.user) {
      console.log('❌ req.user is undefined, returning 401');
      return res.status(401).json({
        success: false,
        message: 'Authentication required - req.user is undefined'
      });
    }

    console.log('✅ req.user exists, proceeding...');
    // Build query
    const query = {};

    // Filter by active status if specified
    if (req.query.isActive) {
      query.isActive = req.query.isActive === 'true';
    }

    // Filter by document number if specified
    if (req.query.documentNumber) {
      query.documentNumber = req.query.documentNumber;
    }

    // For non-admin users, only show active templates
    let userRoleName = null;

    // Check if role is populated (object with name)
    if (req.user.role && typeof req.user.role === 'object' && req.user.role.name) {
      userRoleName = req.user.role.name;
    }
    // Fall back to legacy role
    else if (req.user.legacyRole) {
      userRoleName = req.user.legacyRole;
    }

    if (!userRoleName || userRoleName.toLowerCase() !== 'admin') {
      query.isActive = true;
    }

    // Execute query with pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const startIndex = (page - 1) * limit;

    const templates = await sopTemplateService.getTemplates(query)
      .skip(startIndex)
      .limit(limit);

    const total = await SOPTemplate.countDocuments(query);

    res.status(200).json({
      success: true,
      count: templates.length,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit)
      },
      data: templates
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
 * @desc    Get single SOP template
 * @route   GET /api/sop-templates/:id
 * @access  Private
 */
exports.getTemplate = async(req, res) => {
  try {
    const template = await sopTemplateService.getTemplateById(req.params.id);

    if (!template) {
      return res.status(404).json({
        success: false,
        message: `Template not found with id of ${req.params.id}`
      });
    }

    // For non-admin users, only allow access to active templates
    let userRoleName = null;

    // Check if role is populated (object with name)
    if (req.user.role && typeof req.user.role === 'object' && req.user.role.name) {
      userRoleName = req.user.role.name;
    }
    // Fall back to legacy role
    else if (req.user.legacyRole) {
      userRoleName = req.user.legacyRole;
    }

    const isAdmin = userRoleName && userRoleName.toLowerCase() === 'admin';
    if (!isAdmin && !template.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this template'
      });
    }

    res.status(200).json({
      success: true,
      data: template
    });
  } catch (error) {
    // Check if error is a valid ObjectId
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: `Invalid template ID format: ${req.params.id}`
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
 * @desc    Create new SOP template
 * @route   POST /api/sop-templates
 * @access  Private/Admin
 */
exports.createTemplate = async(req, res) => {
  try {
    // Add user to req.body
    req.body.createdBy = req.user._id;

    // Create template
    const template = await sopTemplateService.createTemplate(req.body);

    res.status(201).json({
      success: true,
      data: template
    });
  } catch (error) {
    // Validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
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
 * @desc    Update SOP template
 * @route   PUT /api/sop-templates/:id
 * @access  Private/Admin
 */
exports.updateTemplate = async(req, res) => {
  try {
    let template = await sopTemplateService.getTemplateById(req.params.id);

    if (!template) {
      return res.status(404).json({
        success: false,
        message: `Template not found with id of ${req.params.id}`
      });
    }

    // If document number is being changed, check if it already exists
    if (req.body.documentNumber && req.body.documentNumber !== template.documentNumber) {
      const existingTemplate = await sopTemplateService.getTemplates({
        documentNumber: req.body.documentNumber
      });

      if (existingTemplate.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Template with document number ${req.body.documentNumber} already exists`
        });
      }
    }

    // Create a new version if sections are being modified
    if (req.body.sections) {
      // Create a new version
      const newVersion = template.version + 1;

      // Create a new template with incremented version
      const newTemplate = await sopTemplateService.createTemplate({
        ...template.toObject(),
        _id: new mongoose.Types.ObjectId(),
        version: newVersion,
        createdAt: Date.now(),
        ...req.body
      });

      // Mark the old version as inactive
      await sopTemplateService.updateTemplate(template._id, { isActive: false });

      return res.status(200).json({
        success: true,
        message: `Template updated with new version ${newVersion}`,
        data: newTemplate
      });
    } else {
      // For non-section updates, just update the existing template
      template = await sopTemplateService.updateTemplate(
        req.params.id,
        req.body
      );

      res.status(200).json({
        success: true,
        data: template
      });
    }
  } catch (error) {
    // Check if error is a valid ObjectId
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: `Invalid template ID format: ${req.params.id}`
      });
    }

    // Validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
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
 * @desc    Delete SOP template
 * @route   DELETE /api/sop-templates/:id
 * @access  Private/Admin
 */
exports.deleteTemplate = async(req, res) => {
  try {
    const template = await sopTemplateService.deleteTemplate(req.params.id);

    if (!template) {
      return res.status(404).json({
        success: false,
        message: `Template not found with id of ${req.params.id}`
      });
    }

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (error) {
    // Check if error is a valid ObjectId
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: `Invalid template ID format: ${req.params.id}`
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};
