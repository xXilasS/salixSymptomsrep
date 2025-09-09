const { SystemConfiguration } = require('../models');
const { logger } = require('../utils/logger');
const { getCache, setCache, deleteCache } = require('../utils/cache');
const { validationResult } = require('express-validator');

/**
 * SYSTEM CONFIGURATION CONTROLLER
 * 
 * Enterprise-grade runtime configuration management.
 * Supports dynamic configuration changes without deployment.
 */

// Get all system configurations
exports.getAllConfigurations = async (req, res) => {
  try {
    const { category, environment, accessLevel, page = 1, limit = 50 } = req.query;
    
    // Build query based on user access level
    const query = {};
    
    // Filter by access level based on user role
    if (req.user.role !== 'admin') {
      query.accessLevel = { $in: ['public', 'authenticated'] };
    }
    
    if (category) query.category = category;
    if (environment) query.environment = { $in: [environment, 'all'] };
    if (accessLevel && req.user.role === 'admin') query.accessLevel = accessLevel;
    
    query.isActive = true;
    
    // Execute query with pagination
    const skip = (page - 1) * limit;
    const configurations = await SystemConfiguration.find(query)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .sort({ category: 1, key: 1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await SystemConfiguration.countDocuments(query);
    
    res.json({
      success: true,
      data: configurations,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    logger.error('Error fetching configurations:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch system configurations',
      error: error.message
    });
  }
};

// Get configuration by key
exports.getConfigurationByKey = async (req, res) => {
  try {
    const { key } = req.params;
    const cacheKey = `config:${key}`;

    let configuration = getCache(cacheKey);

    if (!configuration) {
      configuration = await SystemConfiguration.findOne({
        key,
        isActive: true
      })
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email');

      if (configuration) {
        setCache(cacheKey, configuration.toObject(), 3600); // Cache for 1 hour
      }
    }
    
    if (!configuration) {
      return res.status(404).json({
        success: false,
        message: 'Configuration not found'
      });
    }
    
    // Check access permissions
    if (configuration.accessLevel === 'admin' && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions to access this configuration'
      });
    }
    
    res.json({
      success: true,
      data: configuration
    });
  } catch (error) {
    logger.error('Error fetching configuration:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch configuration',
      error: error.message
    });
  }
};

// Get configuration value by key (simplified endpoint)
exports.getConfigurationValue = async (req, res) => {
  try {
    const { key } = req.params;
    
    const value = await SystemConfiguration.getConfig(key);
    
    if (value === null) {
      return res.status(404).json({
        success: false,
        message: 'Configuration not found'
      });
    }
    
    res.json({
      success: true,
      data: { key, value }
    });
  } catch (error) {
    logger.error('Error fetching configuration value:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch configuration value',
      error: error.message
    });
  }
};

// Create new configuration
exports.createConfiguration = async (req, res) => {
  try {
    // Only admins can create configurations
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can create system configurations'
      });
    }
    
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }
    
    // Check if configuration key already exists
    const existingConfig = await SystemConfiguration.findOne({
      key: req.body.key
    });
    
    if (existingConfig) {
      return res.status(409).json({
        success: false,
        message: 'Configuration with this key already exists'
      });
    }
    
    // Create new configuration
    const configData = {
      ...req.body,
      createdBy: req.user._id
    };
    
    const configuration = await SystemConfiguration.create(configData);
    
    // Populate references
    await configuration.populate('createdBy', 'name email');
    
    res.status(201).json({
      success: true,
      message: 'System configuration created successfully',
      data: configuration
    });
  } catch (error) {
    logger.error('Error creating configuration:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to create system configuration',
      error: error.message
    });
  }
};

// Update configuration
exports.updateConfiguration = async (req, res) => {
  try {
    // Only admins can update configurations
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can update system configurations'
      });
    }
    
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }
    
    const { key } = req.params;
    const { value, reason } = req.body;
    
    const configuration = await SystemConfiguration.findOne({ key });
    
    if (!configuration) {
      return res.status(404).json({
        success: false,
        message: 'Configuration not found'
      });
    }
    
    // Update configuration value
    await configuration.updateValue(value, req.user._id, reason);
    
    // Populate references
    await configuration.populate('createdBy', 'name email');
    await configuration.populate('updatedBy', 'name email');

    deleteCache(`config:${key}`); // Invalidate cache

    res.json({
      success: true,
      message: 'Configuration updated successfully',
      data: configuration
    });
  } catch (error) {
    logger.error('Error updating configuration:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to update configuration',
      error: error.message
    });
  }
};

// Delete configuration
exports.deleteConfiguration = async (req, res) => {
  try {
    // Only admins can delete configurations
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can delete system configurations'
      });
    }
    
    const { key } = req.params;
    
    const configuration = await SystemConfiguration.findOne({ key });
    
    if (!configuration) {
      return res.status(404).json({
        success: false,
        message: 'Configuration not found'
      });
    }
    
    // Soft delete by setting isActive to false
    configuration.isActive = false;
    configuration.updatedBy = req.user._id;
    await configuration.save();
    
    deleteCache(`config:${key}`); // Invalidate cache

    res.json({
      success: true,
      message: 'Configuration deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting configuration:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to delete configuration',
      error: error.message
    });
  }
};

// Get configurations by category
exports.getConfigurationsByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    
    const query = {
      category,
      isActive: true
    };
    
    // Filter by access level based on user role
    if (req.user.role !== 'admin') {
      query.accessLevel = { $in: ['public', 'authenticated'] };
    }
    
    const configurations = await SystemConfiguration.find(query)
      .select('key name description config.value config.dataType')
      .sort({ key: 1 });
    
    res.json({
      success: true,
      data: configurations
    });
  } catch (error) {
    logger.error('Error fetching configurations by category:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch configurations by category',
      error: error.message
    });
  }
};

// Get configuration change history
exports.getConfigurationHistory = async (req, res) => {
  try {
    // Only admins can view configuration history
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can view configuration history'
      });
    }
    
    const { key } = req.params;
    
    const configuration = await SystemConfiguration.findOne({ key })
      .populate('changeHistory.changedBy', 'name email')
      .select('key name changeHistory');
    
    if (!configuration) {
      return res.status(404).json({
        success: false,
        message: 'Configuration not found'
      });
    }
    
    res.json({
      success: true,
      data: {
        key: configuration.key,
        name: configuration.name,
        history: configuration.changeHistory.sort((a, b) => b.changeDate - a.changeDate)
      }
    });
  } catch (error) {
    logger.error('Error fetching configuration history:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch configuration history',
      error: error.message
    });
  }
};

// Bulk update configurations
exports.bulkUpdateConfigurations = async (req, res) => {
  try {
    // Only admins can bulk update configurations
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can bulk update configurations'
      });
    }
    
    const { configurations, reason } = req.body;
    
    if (!Array.isArray(configurations) || configurations.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Configurations array is required'
      });
    }
    
    const results = [];
    
    for (const config of configurations) {
      try {
        const result = await SystemConfiguration.setConfig(
          config.key,
          config.value,
          req.user._id,
          reason || 'Bulk update'
        );
        
        if (result) {
          results.push({
            key: config.key,
            success: true,
            message: 'Updated successfully'
          });
        } else {
          results.push({
            key: config.key,
            success: false,
            message: 'Configuration not found'
          });
        }
      } catch (error) {
        results.push({
          key: config.key,
          success: false,
          message: error.message
        });
      }
    }
    
    res.json({
      success: true,
      message: 'Bulk update completed',
      data: results
    });
  } catch (error) {
    logger.error('Error bulk updating configurations:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to bulk update configurations',
      error: error.message
    });
  }
};

// Export configurations (for backup/migration)
exports.exportConfigurations = async (req, res) => {
  try {
    // Only admins can export configurations
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can export configurations'
      });
    }
    
    const { category, environment } = req.query;
    
    const query = { isActive: true };
    if (category) query.category = category;
    if (environment) query.environment = { $in: [environment, 'all'] };
    
    const configurations = await SystemConfiguration.find(query)
      .select('-changeHistory -createdBy -updatedBy -__v')
      .sort({ category: 1, key: 1 });
    
    res.json({
      success: true,
      data: configurations,
      exportedAt: new Date().toISOString(),
      exportedBy: req.user.name
    });
  } catch (error) {
    logger.error('Error exporting configurations:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to export configurations',
      error: error.message
    });
  }
};

// System action methods for admin panel
exports.triggerBackup = async (req, res) => {
  try {
    // Only admins can trigger backups
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can trigger backups'
      });
    }

    // Mock backup process (in production, this would trigger actual backup)
    console.log('Backup triggered by:', req.user.name);
    
    // Simulate backup process
    setTimeout(() => {
      console.log('Backup completed successfully');
    }, 2000);

    res.json({
      success: true,
      message: 'Backup initiated successfully',
      timestamp: new Date().toISOString(),
      triggeredBy: req.user.name
    });
  } catch (error) {
    logger.error('Error triggering backup:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to trigger backup',
      error: error.message
    });
  }
};

exports.clearCache = async (req, res) => {
  try {
    // Only admins can clear cache
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can clear cache'
      });
    }

    // Mock cache clearing (in production, this would clear actual cache)
    console.log('Cache cleared by:', req.user.name);

    res.json({
      success: true,
      message: 'Cache cleared successfully',
      timestamp: new Date().toISOString(),
      clearedBy: req.user.name
    });
  } catch (error) {
    logger.error('Error clearing cache:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to clear cache',
      error: error.message
    });
  }
};

exports.runDiagnostics = async (req, res) => {
  try {
    // Only admins can run diagnostics
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can run diagnostics'
      });
    }

    // Mock diagnostics (in production, this would run actual system checks)
    console.log('Diagnostics started by:', req.user.name);
    
    const diagnostics = {
      database: {
        status: 'healthy',
        connectionTime: '45ms',
        activeConnections: 12
      },
      memory: {
        status: 'healthy',
        usage: '68%',
        available: '2.1GB'
      },
      disk: {
        status: 'healthy',
        usage: '42%',
        available: '15.8GB'
      },
      api: {
        status: 'healthy',
        responseTime: '120ms',
        uptime: '99.9%'
      }
    };

    res.json({
      success: true,
      message: 'Diagnostics completed successfully',
      results: diagnostics,
      timestamp: new Date().toISOString(),
      runBy: req.user.name
    });
  } catch (error) {
    logger.error('Error running diagnostics:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to run diagnostics',
      error: error.message
    });
  }
};