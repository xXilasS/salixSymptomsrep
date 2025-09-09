const mfaService = require('../services/mfa.service');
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
 * @desc    Initialize MFA for user
 * @route   POST /api/mfa/initialize
 * @access  Private
 */
exports.initializeMFA = async (req, res) => {
  try {
    const userId = req.user.id;
    const tenantId = req.user.tenant;

    const result = await mfaService.initializeMFA(userId, tenantId);

    if (result.success) {
      sendSuccess(res, result.data, 'MFA initialized successfully');
    } else {
      sendError(res, result.message, 400);
    }
  } catch (error) {
    logger.error('Initialize MFA error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to initialize MFA', 500);
  }
};

/**
 * @desc    Verify TOTP and enable MFA
 * @route   POST /api/mfa/verify-enable
 * @access  Private
 */
exports.verifyAndEnableMFA = async (req, res) => {
  try {
    const userId = req.user.id;
    const { token, trustDevice = false } = req.body;

    if (!token) {
      return sendError(res, 'Verification token is required', 400);
    }

    const deviceInfo = {
      userAgent: req.get('user-agent'),
      ipAddress: req.ip,
      deviceName: req.body.deviceName || 'Unknown Device',
      location: req.body.location
    };

    const result = await mfaService.verifyAndEnableMFA(userId, token, deviceInfo);

    if (result.success) {
      // Trust device if requested
      if (trustDevice) {
        await mfaService.trustDevice(userId, deviceInfo);
      }

      sendSuccess(res, result.data, result.message);
    } else {
      sendError(res, result.message, 400);
    }
  } catch (error) {
    logger.error('Verify and enable MFA error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to verify and enable MFA', 500);
  }
};

/**
 * @desc    Verify MFA token during login
 * @route   POST /api/mfa/verify
 * @access  Public (used during login)
 */
exports.verifyMFAToken = async (req, res) => {
  try {
    const { userId, token, method = 'totp', trustDevice = false } = req.body;

    if (!userId || !token) {
      return sendError(res, 'User ID and token are required', 400);
    }

    const deviceInfo = {
      userAgent: req.get('user-agent'),
      ipAddress: req.ip,
      deviceName: req.body.deviceName || 'Unknown Device',
      location: req.body.location
    };

    const result = await mfaService.verifyMFAToken(userId, token, method, deviceInfo);

    if (result.success) {
      // Trust device if requested and verification was successful
      if (trustDevice && !result.trusted) {
        await mfaService.trustDevice(userId, deviceInfo);
      }

      sendSuccess(res, {
        verified: true,
        trusted: result.trusted,
        usedBackupCode: result.usedBackupCode,
        usedRecoveryCode: result.usedRecoveryCode,
        remainingBackupCodes: result.remainingBackupCodes,
        remainingRecoveryCodes: result.remainingRecoveryCodes
      }, result.message);
    } else {
      sendError(res, result.message, 401);
    }
  } catch (error) {
    logger.error('Verify MFA token error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to verify MFA token', 500);
  }
};

/**
 * @desc    Get MFA status for user
 * @route   GET /api/mfa/status
 * @access  Private
 */
exports.getMFAStatus = async (req, res) => {
  try {
    const userId = req.user.id;

    const status = await mfaService.getMFAStatus(userId);

    if (status.error) {
      return sendError(res, status.error, 500);
    }

    sendSuccess(res, status, 'MFA status retrieved successfully');
  } catch (error) {
    logger.error('Get MFA status error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to get MFA status', 500);
  }
};

/**
 * @desc    Disable MFA for user
 * @route   POST /api/mfa/disable
 * @access  Private
 */
exports.disableMFA = async (req, res) => {
  try {
    const userId = req.user.id;
    const { confirmationToken } = req.body;

    // Require current MFA token to disable MFA
    if (!confirmationToken) {
      return sendError(res, 'Current MFA token required to disable MFA', 400);
    }

    const deviceInfo = {
      userAgent: req.get('user-agent'),
      ipAddress: req.ip
    };

    // Verify current token first
    const verifyResult = await mfaService.verifyMFAToken(userId, confirmationToken, 'totp', deviceInfo);
    
    if (!verifyResult.success) {
      return sendError(res, 'Invalid confirmation token', 401);
    }

    const result = await mfaService.disableMFA(userId, deviceInfo);

    if (result.success) {
      sendSuccess(res, null, result.message);
    } else {
      sendError(res, result.message, 400);
    }
  } catch (error) {
    logger.error('Disable MFA error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to disable MFA', 500);
  }
};

/**
 * @desc    Regenerate backup codes
 * @route   POST /api/mfa/regenerate-backup-codes
 * @access  Private
 */
exports.regenerateBackupCodes = async (req, res) => {
  try {
    const userId = req.user.id;
    const { confirmationToken } = req.body;

    // Require current MFA token to regenerate backup codes
    if (!confirmationToken) {
      return sendError(res, 'Current MFA token required to regenerate backup codes', 400);
    }

    const deviceInfo = {
      userAgent: req.get('user-agent'),
      ipAddress: req.ip
    };

    // Verify current token first
    const verifyResult = await mfaService.verifyMFAToken(userId, confirmationToken, 'totp', deviceInfo);
    
    if (!verifyResult.success) {
      return sendError(res, 'Invalid confirmation token', 401);
    }

    const result = await mfaService.regenerateBackupCodes(userId);

    if (result.success) {
      sendSuccess(res, { backupCodes: result.backupCodes }, 'Backup codes regenerated successfully');
    } else {
      sendError(res, result.message, 400);
    }
  } catch (error) {
    logger.error('Regenerate backup codes error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to regenerate backup codes', 500);
  }
};

/**
 * @desc    Trust current device
 * @route   POST /api/mfa/trust-device
 * @access  Private
 */
exports.trustDevice = async (req, res) => {
  try {
    const userId = req.user.id;
    const { deviceName, location } = req.body;

    const deviceInfo = {
      userAgent: req.get('user-agent'),
      ipAddress: req.ip,
      deviceName: deviceName || 'Unknown Device',
      location
    };

    const result = await mfaService.trustDevice(userId, deviceInfo);

    if (result.success) {
      sendSuccess(res, {
        deviceId: result.deviceId,
        expiresIn: result.expiresIn
      }, result.message);
    } else {
      sendError(res, result.message, 400);
    }
  } catch (error) {
    logger.error('Trust device error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to trust device', 500);
  }
};

/**
 * @desc    Get MFA security events
 * @route   GET /api/mfa/security-events
 * @access  Private
 */
exports.getSecurityEvents = async (req, res) => {
  try {
    const userId = req.user.id;
    const MFA = require('../models/MFA');

    const mfa = await MFA.findOne({ userId }).select('securityEvents');

    if (!mfa) {
      return sendError(res, 'MFA not found', 404);
    }

    // Return last 20 events
    const events = mfa.securityEvents
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 20);

    sendSuccess(res, { events }, 'Security events retrieved successfully');
  } catch (error) {
    logger.error('Get security events error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to get security events', 500);
  }
};

/**
 * @desc    Get trusted devices
 * @route   GET /api/mfa/trusted-devices
 * @access  Private
 */
exports.getTrustedDevices = async (req, res) => {
  try {
    const userId = req.user.id;
    const MFA = require('../models/MFA');

    const mfa = await MFA.findOne({ userId }).select('trustedDevices');

    if (!mfa) {
      return sendError(res, 'MFA not found', 404);
    }

    // Clean up expired devices
    mfa.cleanupExpiredDevices();
    await mfa.save();

    const devices = mfa.trustedDevices
      .filter(d => d.isActive && d.expiresAt > new Date())
      .map(d => ({
        deviceId: d.deviceId,
        deviceName: d.deviceName,
        location: d.location,
        trustedAt: d.trustedAt,
        expiresAt: d.expiresAt,
        userAgent: d.userAgent.substring(0, 100) // Truncate for security
      }));

    sendSuccess(res, { devices }, 'Trusted devices retrieved successfully');
  } catch (error) {
    logger.error('Get trusted devices error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to get trusted devices', 500);
  }
};

/**
 * @desc    Revoke trusted device
 * @route   DELETE /api/mfa/trusted-devices/:deviceId
 * @access  Private
 */
exports.revokeTrustedDevice = async (req, res) => {
  try {
    const userId = req.user.id;
    const { deviceId } = req.params;
    const MFA = require('../models/MFA');

    const mfa = await MFA.findOne({ userId });

    if (!mfa) {
      return sendError(res, 'MFA not found', 404);
    }

    const device = mfa.trustedDevices.find(d => d.deviceId === deviceId);
    
    if (!device) {
      return sendError(res, 'Trusted device not found', 404);
    }

    device.isActive = false;
    await mfa.save();

    sendSuccess(res, null, 'Trusted device revoked successfully');
  } catch (error) {
    logger.error('Revoke trusted device error:', { error: error.message, stack: error.stack });
    sendError(res, 'Failed to revoke trusted device', 500);
  }
};
