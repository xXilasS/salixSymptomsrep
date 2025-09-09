const Tenant = require('../models/Tenant');
const { logger } = require('../utils/logger');

// Simple response helpers
const sendSuccess = (res, data, message = 'Success') => {
  res.status(200).json({
    success: true,
    message,
    data
  });
};

const sendError = (res, message, statusCode = 500) => {
  res.status(statusCode).json({
    success: false,
    message
  });
};

/**
 * @desc    Get tenant configuration (public endpoint)
 * @route   GET /api/tenant/config
 * @access  Public
 */
exports.getTenantConfig = async (req, res) => {
  try {
    // Get default tenant or create one if it doesn't exist
    let tenant = await Tenant.findOne({ subdomain: 'default' });
    
    if (!tenant) {
      // Create default tenant with all required fields
      tenant = await Tenant.create({
        companyName: 'Salix SOP System',
        subdomain: 'default',
        contact: {
          primaryEmail: 'admin@salix-sop.com',
          phone: '+1-555-0123',
          website: 'https://salix-sop.com'
        },
        details: {
          industry: 'meat_processing',
          size: 'medium',
          description: 'Advanced SOP Documentation System for Food Safety Compliance'
        },
        subscription: {
          plan: 'enterprise',
          status: 'active',
          limits: {
            users: 1000,
            locations: 10,
            sopSubmissions: 10000,
            storageGB: 100,
            apiCalls: 100000
          }
        },
        features: {
          sopManagement: true,
          userManagement: true,
          basicReporting: true,
          multiLocation: true,
          advancedAnalytics: true,
          digitalSignatures: true,
          apiAccess: true,
          customBranding: true
        },
        branding: {
          logoUrl: '/assets/salix-logo.png',
          primaryColor: '#059669',
          secondaryColor: '#6b7280',
          accentColor: '#10b981'
        },
        settings: {
          timezone: 'America/New_York',
          dateFormat: 'MM/DD/YYYY',
          currency: 'USD',
          language: 'en'
        },
        status: {
          isActive: true,
          isSetupComplete: true
        }
      });
    }

    // Return public tenant information
    const publicConfig = {
      _id: tenant._id,
      name: tenant.companyName,
      displayName: tenant.companyName,
      subdomain: tenant.subdomain,
      isDefault: tenant.subdomain === 'default',
      isActive: tenant.status?.isActive || true,
      settings: {
        allowRegistration: true,
        requireEmailVerification: false,
        maxUsers: tenant.subscription?.limits?.users || 1000,
        features: tenant.features || {}
      },
      branding: tenant.branding,
      compliance: {
        usdaCompliant: true,
        haccp: true,
        iso22000: false
      },
      createdAt: tenant.createdAt,
      updatedAt: tenant.updatedAt
    };

    sendSuccess(res, publicConfig, 'Tenant configuration retrieved successfully');
  } catch (error) {
    logger.error('Error getting tenant config:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to retrieve tenant configuration', 500);
  }
};

/**
 * @desc    Update tenant configuration
 * @route   PUT /api/tenant/config
 * @access  Private (Admin only)
 */
exports.updateTenantConfig = async (req, res) => {
  try {
    const tenantId = req.user?.tenant || req.body.tenantId;
    
    if (!tenantId) {
      return sendError(res, 'Tenant ID is required', 400);
    }

    const tenant = await Tenant.findByIdAndUpdate(
      tenantId,
      req.body,
      { new: true, runValidators: true }
    );

    if (!tenant) {
      return sendError(res, 'Tenant not found', 404);
    }

    sendSuccess(res, tenant, 'Tenant configuration updated successfully');
  } catch (error) {
    logger.error('Error updating tenant config:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to update tenant configuration', 500);
  }
};

/**
 * @desc    Get tenant branding
 * @route   GET /api/tenant/branding
 * @access  Private
 */
exports.getTenantBranding = async (req, res) => {
  try {
    const tenantId = req.user?.tenant;
    
    if (!tenantId) {
      // Return default branding
      const defaultBranding = {
        primaryColor: '#059669',
        secondaryColor: '#6b7280',
        logoUrl: '/assets/salix-logo.png'
      };
      return sendSuccess(res, defaultBranding, 'Default branding retrieved');
    }

    const tenant = await Tenant.findById(tenantId).select('branding');
    
    if (!tenant) {
      return sendError(res, 'Tenant not found', 404);
    }

    sendSuccess(res, tenant.branding, 'Tenant branding retrieved successfully');
  } catch (error) {
    logger.error('Error getting tenant branding:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to retrieve tenant branding', 500);
  }
};

/**
 * @desc    Update tenant branding
 * @route   PUT /api/tenant/branding
 * @access  Private (Admin only)
 */
exports.updateTenantBranding = async (req, res) => {
  try {
    const tenantId = req.user?.tenant;
    
    if (!tenantId) {
      return sendError(res, 'Tenant ID is required', 400);
    }

    const tenant = await Tenant.findByIdAndUpdate(
      tenantId,
      { branding: req.body },
      { new: true, runValidators: true }
    ).select('branding');

    if (!tenant) {
      return sendError(res, 'Tenant not found', 404);
    }

    sendSuccess(res, tenant.branding, 'Tenant branding updated successfully');
  } catch (error) {
    logger.error('Error updating tenant branding:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to update tenant branding', 500);
  }
};

/**
 * @desc    Get tenant features
 * @route   GET /api/tenant/features
 * @access  Private
 */
exports.getTenantFeatures = async (req, res) => {
  try {
    const tenantId = req.user?.tenant;
    
    if (!tenantId) {
      // Return default features
      const defaultFeatures = {
        sopManagement: true,
        analytics: true,
        auditLogs: true,
        notifications: true,
        messaging: true
      };
      return sendSuccess(res, defaultFeatures, 'Default features retrieved');
    }

    const tenant = await Tenant.findById(tenantId).select('settings.features');
    
    if (!tenant) {
      return sendError(res, 'Tenant not found', 404);
    }

    sendSuccess(res, tenant.settings.features, 'Tenant features retrieved successfully');
  } catch (error) {
    logger.error('Error getting tenant features:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to retrieve tenant features', 500);
  }
};

/**
 * @desc    Update tenant features
 * @route   PUT /api/tenant/features
 * @access  Private (Admin only)
 */
exports.updateTenantFeatures = async (req, res) => {
  try {
    const tenantId = req.user?.tenant;
    
    if (!tenantId) {
      return sendError(res, 'Tenant ID is required', 400);
    }

    const tenant = await Tenant.findByIdAndUpdate(
      tenantId,
      { 'settings.features': req.body },
      { new: true, runValidators: true }
    ).select('settings.features');

    if (!tenant) {
      return sendError(res, 'Tenant not found', 404);
    }

    sendSuccess(res, tenant.settings.features, 'Tenant features updated successfully');
  } catch (error) {
    logger.error('Error updating tenant features:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to update tenant features', 500);
  }
};

/**
 * @desc    Get tenant compliance
 * @route   GET /api/tenant/compliance
 * @access  Private
 */
exports.getTenantCompliance = async (req, res) => {
  try {
    const tenantId = req.user?.tenant;
    
    if (!tenantId) {
      // Return default compliance
      const defaultCompliance = {
        usdaCompliant: true,
        haccp: true,
        iso22000: false
      };
      return sendSuccess(res, defaultCompliance, 'Default compliance retrieved');
    }

    const tenant = await Tenant.findById(tenantId).select('compliance');
    
    if (!tenant) {
      return sendError(res, 'Tenant not found', 404);
    }

    sendSuccess(res, tenant.compliance, 'Tenant compliance retrieved successfully');
  } catch (error) {
    logger.error('Error getting tenant compliance:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to retrieve tenant compliance', 500);
  }
};

/**
 * @desc    Update tenant compliance
 * @route   PUT /api/tenant/compliance
 * @access  Private (Admin only)
 */
exports.updateTenantCompliance = async (req, res) => {
  try {
    const tenantId = req.user?.tenant;
    
    if (!tenantId) {
      return sendError(res, 'Tenant ID is required', 400);
    }

    const tenant = await Tenant.findByIdAndUpdate(
      tenantId,
      { compliance: req.body },
      { new: true, runValidators: true }
    ).select('compliance');

    if (!tenant) {
      return sendError(res, 'Tenant not found', 404);
    }

    sendSuccess(res, tenant.compliance, 'Tenant compliance updated successfully');
  } catch (error) {
    logger.error('Error updating tenant compliance:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to update tenant compliance', 500);
  }
};
