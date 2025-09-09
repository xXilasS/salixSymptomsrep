const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

const formFieldController = require('../controllers/formFieldDefinition.controller');
const { protect } = require('../middleware/auth');

/**
 * FORM FIELD DEFINITION ROUTES
 * 
 * Enterprise-grade dynamic form field management API.
 * All routes require authentication.
 */

// Validation middleware for form field creation/update
const validateFormField = [
  body('name')
    .notEmpty()
    .withMessage('Field name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Field name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z][a-zA-Z0-9_]*$/)
    .withMessage('Field name must start with a letter and contain only letters, numbers, and underscores'),
  
  body('label')
    .notEmpty()
    .withMessage('Field label is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Field label must be between 2 and 100 characters'),
  
  body('fieldType')
    .notEmpty()
    .withMessage('Field type is required')
    .isIn([
      'text', 'textarea', 'number', 'email', 'phone', 'url',
      'date', 'time', 'datetime-local', 'month', 'week',
      'checkbox', 'radio', 'select', 'multiselect',
      'file', 'image', 'signature', 'barcode', 'qr-code',
      'temperature', 'weight', 'pressure', 'ph-level',
      'species-selector', 'usda-grade', 'lot-number',
      'ccp-status', 'corrective-action', 'audit-trail',
      'table', 'repeater', 'section-header', 'divider',
      'calculated', 'lookup', 'geolocation'
    ])
    .withMessage('Invalid field type'),
  
  body('category')
    .optional()
    .isIn(['identification', 'measurement', 'compliance', 'audit', 'calculation', 'lookup'])
    .withMessage('Invalid category'),
  
  body('required')
    .optional()
    .isBoolean()
    .withMessage('Required must be a boolean'),
  
  body('validation')
    .optional()
    .isArray()
    .withMessage('Validation must be an array'),
  
  body('options')
    .optional()
    .isArray()
    .withMessage('Options must be an array')
];

// Apply authentication to all routes
router.use(protect);

// GET /api/form-fields - Get all form field definitions
router.get('/', formFieldController.getAllFormFields);

// GET /api/form-fields/category/:category - Get form fields by category
router.get('/category/:category', formFieldController.getFormFieldsByCategory);

// GET /api/form-fields/form-type/:formType - Get form fields for specific form type
router.get('/form-type/:formType', formFieldController.getFormFieldsForFormType);

// GET /api/form-fields/:id - Get form field by ID
router.get('/:id', formFieldController.getFormFieldById);

// POST /api/form-fields - Create new form field definition
router.post('/', validateFormField, formFieldController.createFormField);

// PUT /api/form-fields/:id - Update form field definition
router.put('/:id', validateFormField, formFieldController.updateFormField);

// DELETE /api/form-fields/:id - Delete form field definition
router.delete('/:id', formFieldController.deleteFormField);

// POST /api/form-fields/:id/increment-usage - Increment usage count
router.post('/:id/increment-usage', formFieldController.incrementUsage);

// POST /api/form-fields/:id/create-version - Create new version
router.post('/:id/create-version', formFieldController.createVersion);

module.exports = router;