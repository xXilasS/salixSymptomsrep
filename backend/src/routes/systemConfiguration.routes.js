const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

const systemConfigController = require('../controllers/systemConfiguration.controller');
const { protect } = require('../middleware/auth');

/**
 * SYSTEM CONFIGURATION ROUTES
 * 
 * Enterprise-grade runtime configuration management API.
 * All routes require authentication, admin routes require admin role.
 */

// Validation middleware for configuration creation
const validateConfiguration = [
  body('key')
    .notEmpty()
    .withMessage('Configuration key is required')
    .matches(/^[a-z][a-z0-9_.]*[a-z0-9]$/)
    .withMessage('Key must start with lowercase letter, contain only lowercase letters, numbers, dots, and underscores'),
  
  body('name')
    .notEmpty()
    .withMessage('Configuration name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  
  body('category')
    .notEmpty()
    .withMessage('Category is required')
    .isIn([
      'system', 'security', 'database', 'email', 'api',
      'ui', 'compliance', 'usda', 'audit', 'performance',
      'integration', 'notification', 'backup', 'monitoring'
    ])
    .withMessage('Invalid category'),
  
  body('config.value')
    .exists()
    .withMessage('Configuration value is required'),
  
  body('config.dataType')
    .notEmpty()
    .withMessage('Data type is required')
    .isIn(['string', 'number', 'boolean', 'object', 'array', 'date'])
    .withMessage('Invalid data type'),
  
  body('environment')
    .optional()
    .isIn(['development', 'staging', 'production', 'all'])
    .withMessage('Invalid environment'),
  
  body('accessLevel')
    .optional()
    .isIn(['public', 'authenticated', 'admin', 'system'])
    .withMessage('Invalid access level')
];

// Validation middleware for configuration update
const validateConfigurationUpdate = [
  body('value')
    .exists()
    .withMessage('Configuration value is required'),
  
  body('reason')
    .optional()
    .isLength({ min: 5, max: 200 })
    .withMessage('Reason must be between 5 and 200 characters')
];

// Apply authentication to all routes
router.use(protect);

// GET /api/system-config - Get all configurations
router.get('/', systemConfigController.getAllConfigurations);

// GET /api/system-config/category/:category - Get configurations by category
router.get('/category/:category', systemConfigController.getConfigurationsByCategory);

// GET /api/system-config/export - Export configurations (admin only)
router.get('/export', systemConfigController.exportConfigurations);

// GET /api/system-config/:key - Get configuration by key
router.get('/:key', systemConfigController.getConfigurationByKey);

// GET /api/system-config/:key/value - Get configuration value only
router.get('/:key/value', systemConfigController.getConfigurationValue);

// GET /api/system-config/:key/history - Get configuration change history (admin only)
router.get('/:key/history', systemConfigController.getConfigurationHistory);

// POST /api/system-config - Create new configuration (admin only)
router.post('/', validateConfiguration, systemConfigController.createConfiguration);

// PUT /api/system-config/:key - Update configuration (admin only)
router.put('/:key', validateConfigurationUpdate, systemConfigController.updateConfiguration);

// DELETE /api/system-config/:key - Delete configuration (admin only)
router.delete('/:key', systemConfigController.deleteConfiguration);

// POST /api/system-config/bulk-update - Bulk update configurations (admin only)
router.post('/bulk-update', [
  body('configurations')
    .isArray({ min: 1 })
    .withMessage('Configurations array is required'),
  body('configurations.*.key')
    .notEmpty()
    .withMessage('Each configuration must have a key'),
  body('configurations.*.value')
    .exists()
    .withMessage('Each configuration must have a value'),
  body('reason')
    .optional()
    .isLength({ min: 5, max: 200 })
    .withMessage('Reason must be between 5 and 200 characters')
], systemConfigController.bulkUpdateConfigurations);

// System action endpoints for admin panel
// POST /api/system-config/backup - Trigger system backup (admin only)
router.post('/backup', systemConfigController.triggerBackup);

// POST /api/system-config/clear-cache - Clear system cache (admin only)
router.post('/clear-cache', systemConfigController.clearCache);

// POST /api/system-config/diagnostics - Run system diagnostics (admin only)
router.post('/diagnostics', systemConfigController.runDiagnostics);

module.exports = router;