/**
 * Enhanced Middleware for validating request data using express-validator
 */

const mongoose = require('mongoose');
const { body, param, query, validationResult } = require('express-validator');

/**
 * Centralized validation result handler
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(error => ({
        field: error.path,
        message: error.msg,
        value: error.value
      }))
    });
  }
  next();
};

/**
 * Express-validator rules for common validations
 */

// MongoDB ObjectId validation rules
const validateObjectIdParam = (paramName = 'id') => [
  param(paramName)
    .isMongoId()
    .withMessage(`Invalid ${paramName} format`),
  handleValidationErrors
];

// Legacy middleware for backward compatibility


/**
 * Enhanced validation rules using express-validator
 */

// User validation rules
const userValidationRules = {
  create: [
    body('name')
      .trim()
      .isLength({ min: 2, max: 50 })
      .withMessage('Name must be between 2 and 50 characters')
      .matches(/^[a-zA-Z\s'-]+$/)
      .withMessage('Name can only contain letters, spaces, hyphens, and apostrophes'),

    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Please provide a valid email address'),

    body('password')
      .isLength({ min: 6, max: 128 })
      .withMessage('Password must be between 6 and 128 characters')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),

    body('role')
      .optional()
      .isIn(['admin', 'qa', 'usda', 'manager', 'inspector', 'viewer'])
      .withMessage('Invalid role specified'),

    handleValidationErrors
  ],

  update: [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 50 })
      .withMessage('Name must be between 2 and 50 characters'),

    body('email')
      .optional()
      .isEmail()
      .normalizeEmail()
      .withMessage('Please provide a valid email address'),

    body('password')
      .optional()
      .isLength({ min: 6, max: 128 })
      .withMessage('Password must be between 6 and 128 characters'),

    body('role')
      .optional()
      .isIn(['admin', 'qa', 'usda', 'manager', 'inspector', 'viewer'])
      .withMessage('Invalid role specified'),

    handleValidationErrors
  ]
};

// SOP Template validation rules
const sopTemplateValidationRules = {
  create: [
    body('title')
      .trim()
      .isLength({ min: 3, max: 200 })
      .withMessage('Title must be between 3 and 200 characters'),

    body('description')
      .trim()
      .isLength({ min: 10, max: 1000 })
      .withMessage('Description must be between 10 and 1000 characters'),

    body('documentNumber')
      .trim()
      .isLength({ min: 1, max: 50 })
      .withMessage('Document number is required and must be less than 50 characters')
      .matches(/^[A-Z0-9-_]+$/)
      .withMessage('Document number can only contain uppercase letters, numbers, hyphens, and underscores'),

    body('sections')
      .isArray({ min: 1 })
      .withMessage('At least one section is required'),

    body('sections.*.title')
      .trim()
      .isLength({ min: 1, max: 200 })
      .withMessage('Section title is required and must be less than 200 characters'),

    body('sections.*.content')
      .trim()
      .isLength({ min: 1 })
      .withMessage('Section content is required'),

    handleValidationErrors
  ],

  update: [
    body('title')
      .optional()
      .trim()
      .isLength({ min: 3, max: 200 })
      .withMessage('Title must be between 3 and 200 characters'),

    body('description')
      .optional()
      .trim()
      .isLength({ min: 10, max: 1000 })
      .withMessage('Description must be between 10 and 1000 characters'),

    body('sections')
      .optional()
      .isArray({ min: 1 })
      .withMessage('At least one section is required'),

    handleValidationErrors
  ]
};

// SOP Submission validation rules
const sopSubmissionValidationRules = {
  create: [
    body('template')
      .isMongoId()
      .withMessage('Valid template ID is required'),

    body('formData')
      .isObject()
      .withMessage('Form data must be an object')
      .custom((value) => {
        if (Object.keys(value).length === 0) {
          throw new Error('Form data cannot be empty');
        }
        return true;
      }),

    body('status')
      .optional()
      .isIn(['draft', 'submitted', 'approved', 'rejected'])
      .withMessage('Status must be one of: draft, submitted, approved, rejected'),

    body('submitterName')
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Submitter name must be between 2 and 100 characters'),

    handleValidationErrors
  ],

  update: [
    body('formData')
      .optional()
      .isObject()
      .withMessage('Form data must be an object'),

    body('status')
      .optional()
      .isIn(['draft', 'submitted', 'approved', 'rejected'])
      .withMessage('Status must be one of: draft, submitted, approved, rejected'),

    handleValidationErrors
  ]
};

// Authentication validation rules
const authValidationRules = {
  login: [
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Please provide a valid email address'),

    body('password')
      .notEmpty()
      .withMessage('Password is required'),

    handleValidationErrors
  ],

  register: userValidationRules.create
};

// Validate user creation/update


// Validate SOP template


// Validate SOP submission


/**
 * Export all validation rules and middleware
 */
module.exports = {
  handleValidationErrors,
  validateObjectIdParam,
  userValidationRules,
  sopTemplateValidationRules,
  sopSubmissionValidationRules,
  authValidationRules,

  // Common validation patterns
  validatePagination: [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer'),

    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100'),

    handleValidationErrors
  ],

  validateDateRange: [
    query('startDate')
      .optional()
      .isISO8601()
      .withMessage('Start date must be a valid ISO 8601 date'),

    query('endDate')
      .optional()
      .isISO8601()
      .withMessage('End date must be a valid ISO 8601 date'),

    handleValidationErrors
  ]
};
