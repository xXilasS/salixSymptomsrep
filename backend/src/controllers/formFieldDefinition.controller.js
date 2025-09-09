const { FormFieldDefinition } = require('../models');
const { logger } = require('../utils/logger');
const { validationResult } = require('express-validator');

/**
 * FORM FIELD DEFINITION CONTROLLER
 * 
 * Enterprise-grade dynamic form field management.
 * Supports complete CRUD operations with audit trail.
 */

// Get all form field definitions
exports.getAllFormFields = async (req, res) => {
  try {
    const { category, fieldType, active, page = 1, limit = 50 } = req.query;
    
    // Build query
    const query = { tenant: req.user.tenant };
    
    if (category) query.category = category;
    if (fieldType) query.fieldType = fieldType;
    if (active !== undefined) query.isActive = active === 'true';
    
    // Execute query with pagination
    const skip = (page - 1) * limit;
    const formFields = await FormFieldDefinition.find(query)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .sort({ category: 1, name: 1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await FormFieldDefinition.countDocuments(query);
    
    res.json({
      success: true,
      data: formFields,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    logger.error('Error fetching form fields:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch form field definitions',
      error: error.message
    });
  }
};

// Get form field by ID
exports.getFormFieldById = async (req, res) => {
  try {
    const formField = await FormFieldDefinition.findOne({
      _id: req.params.id,
      tenant: req.user.tenant
    })
    .populate('createdBy', 'name email')
    .populate('updatedBy', 'name email');
    
    if (!formField) {
      return res.status(404).json({
        success: false,
        message: 'Form field definition not found'
      });
    }
    
    res.json({
      success: true,
      data: formField
    });
  } catch (error) {
    logger.error('Error fetching form field:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch form field definition',
      error: error.message
    });
  }
};

// Create new form field definition
exports.createFormField = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }
    
    // Check if field name already exists for this tenant
    const existingField = await FormFieldDefinition.findOne({
      name: req.body.name,
      tenant: req.user.tenant,
      isActive: true
    });
    
    if (existingField) {
      return res.status(409).json({
        success: false,
        message: 'Form field with this name already exists'
      });
    }
    
    // Create new form field
    const formFieldData = {
      ...req.body,
      tenant: req.user.tenant,
      createdBy: req.user._id
    };
    
    const formField = await FormFieldDefinition.create(formFieldData);
    
    // Populate references
    await formField.populate('createdBy', 'name email');
    
    res.status(201).json({
      success: true,
      message: 'Form field definition created successfully',
      data: formField
    });
  } catch (error) {
    logger.error('Error creating form field:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to create form field definition',
      error: error.message
    });
  }
};

// Update form field definition
exports.updateFormField = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }
    
    const formField = await FormFieldDefinition.findOne({
      _id: req.params.id,
      tenant: req.user.tenant
    });
    
    if (!formField) {
      return res.status(404).json({
        success: false,
        message: 'Form field definition not found'
      });
    }
    
    // Update form field
    const updateData = {
      ...req.body,
      updatedBy: req.user._id
    };
    
    const updatedFormField = await FormFieldDefinition.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    )
    .populate('createdBy', 'name email')
    .populate('updatedBy', 'name email');
    
    res.json({
      success: true,
      message: 'Form field definition updated successfully',
      data: updatedFormField
    });
  } catch (error) {
    logger.error('Error updating form field:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to update form field definition',
      error: error.message
    });
  }
};

// Delete form field definition (soft delete)
exports.deleteFormField = async (req, res) => {
  try {
    const formField = await FormFieldDefinition.findOne({
      _id: req.params.id,
      tenant: req.user.tenant
    });
    
    if (!formField) {
      return res.status(404).json({
        success: false,
        message: 'Form field definition not found'
      });
    }
    
    // Soft delete by setting isActive to false
    formField.isActive = false;
    formField.updatedBy = req.user._id;
    await formField.save();
    
    res.json({
      success: true,
      message: 'Form field definition deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting form field:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to delete form field definition',
      error: error.message
    });
  }
};

// Get form fields by category
exports.getFormFieldsByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    
    const formFields = await FormFieldDefinition.find({
      category,
      tenant: req.user.tenant,
      isActive: true
    })
    .select('name label fieldType required options validation')
    .sort({ name: 1 });
    
    res.json({
      success: true,
      data: formFields
    });
  } catch (error) {
    logger.error('Error fetching form fields by category:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch form fields by category',
      error: error.message
    });
  }
};

// Get form fields for specific form type
exports.getFormFieldsForFormType = async (req, res) => {
  try {
    const { formType } = req.params;
    
    // This would typically involve looking up which fields are used in a specific form type
    // For now, return all active fields that could be used
    const formFields = await FormFieldDefinition.find({
      tenant: req.user.tenant,
      isActive: true
    })
    .select('name label fieldType required options validation category')
    .sort({ category: 1, name: 1 });
    
    res.json({
      success: true,
      data: formFields
    });
  } catch (error) {
    logger.error('Error fetching form fields for form type:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch form fields for form type',
      error: error.message
    });
  }
};

// Increment usage count for a form field
exports.incrementUsage = async (req, res) => {
  try {
    const formField = await FormFieldDefinition.findOne({
      _id: req.params.id,
      tenant: req.user.tenant
    });
    
    if (!formField) {
      return res.status(404).json({
        success: false,
        message: 'Form field definition not found'
      });
    }
    
    await formField.incrementUsage();
    
    res.json({
      success: true,
      message: 'Usage count updated'
    });
  } catch (error) {
    logger.error('Error incrementing usage:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to update usage count',
      error: error.message
    });
  }
};

// Create new version of form field
exports.createVersion = async (req, res) => {
  try {
    const formField = await FormFieldDefinition.findOne({
      _id: req.params.id,
      tenant: req.user.tenant
    });
    
    if (!formField) {
      return res.status(404).json({
        success: false,
        message: 'Form field definition not found'
      });
    }
    
    const newVersion = await formField.createNewVersion();
    await newVersion.populate('createdBy', 'name email');
    
    res.status(201).json({
      success: true,
      message: 'New version created successfully',
      data: newVersion
    });
  } catch (error) {
    logger.error('Error creating version:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to create new version',
      error: error.message
    });
  }
};