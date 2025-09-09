const express = require('express');
const {
  getTenantConfig,
  updateTenantConfig,
  getTenantBranding,
  updateTenantBranding,
  getTenantFeatures,
  updateTenantFeatures,
  getTenantCompliance,
  updateTenantCompliance
} = require('../controllers/tenant.controller');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Public tenant config endpoint (no auth required for basic tenant info)
router.get('/config', getTenantConfig);



// Tenant branding endpoints
router.get('/branding', getTenantBranding);
router.put('/branding', authorize('admin'), updateTenantBranding);

// Tenant features endpoints
router.get('/features', getTenantFeatures);
router.put('/features', authorize('admin'), updateTenantFeatures);

// Tenant compliance endpoints
router.get('/compliance', getTenantCompliance);
router.put('/compliance', authorize('admin'), updateTenantCompliance);

// Admin-only tenant configuration
router.put('/config', authorize('admin'), updateTenantConfig);

module.exports = router;
