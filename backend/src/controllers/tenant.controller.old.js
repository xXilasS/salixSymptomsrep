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
    let tenant = await Tenant.findOne({ isDefault: true });
    
    if (!tenant) {
      // Create default tenant
      tenant = await Tenant.create({
        name: 'Salix SOP System',
        displayName: 'Salix SOP',
        subdomain: 'default',
        isDefault: true,
        isActive: true,
        settings: {
          allowRegistration: true,
          requireEmailVerification: false,
          maxUsers: 1000,
          features: {
            sopManagement: true,
            analytics: true,
            auditLogs: true,
            notifications: true,
            messaging: true
          }
        },
        branding: {
          primaryColor: '#059669',
          secondaryColor: '#6b7280',
          logoUrl: '/assets/salix-logo.png'
        },
        compliance: {
          usdaCompliant: true,
          haccp: true,
          iso22000: false
        }
      });
    }

    // Return public tenant information
    const publicConfig = {
      _id: tenant._id,
      name: tenant.name,
      displayName: tenant.displayName,
      subdomain: tenant.subdomain,
      isDefault: tenant.isDefault,
      isActive: tenant.isActive,
      settings: tenant.settings,
      branding: tenant.branding,
      compliance: tenant.compliance,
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
