const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const crypto = require('crypto');
const MFA = require('../models/MFA');
const User = require('../models/User');

/**
 * Multi-Factor Authentication Service
 * Handles TOTP, SMS, Email, and Recovery Codes
 */
class MFAService {
  
  /**
   * Initialize MFA for a user
   */
  async initializeMFA(userId, tenantId) {
    try {
      // Check if MFA already exists
      let mfa = await MFA.findOne({ userId });
      
      if (mfa) {
        return { success: false, message: 'MFA already initialized for this user' };
      }

      // Get user details
      const user = await User.findById(userId);
      if (!user) {
        return { success: false, message: 'User not found' };
      }

      // Generate TOTP secret
      const secret = speakeasy.generateSecret({
        name: `Salix SOP (${user.email})`,
        issuer: 'Salix SOP System',
        length: 32
      });

      // Create MFA record
      mfa = new MFA({
        userId,
        tenant: tenantId,
        totp: {
          secret: secret.base32,
          isEnabled: false
        },
        settings: {
          preferredMethod: 'totp',
          requireMFA: false,
          trustDevices: true,
          trustDuration: 30
        }
      });

      // Generate QR code data URL for storage
      const qrCodeDataUrl = await QRCode.toDataURL(secret.otpauth_url);
      mfa.totp.qrCodeUrl = qrCodeDataUrl;

      // Generate backup codes
      const backupCodes = mfa.generateBackupCodes(10);

      // Generate recovery codes
      const recoveryCodes = mfa.generateRecoveryCodes(8);

      await mfa.save();

      return {
        success: true,
        data: {
          secret: secret.base32,
          qrCode: secret.otpauth_url, // Return the TOTP URL, not the data URL
          qrCodeDataUrl: qrCodeDataUrl, // Also provide the data URL if needed
          backupCodes,
          recoveryCodes,
          manualEntryKey: secret.base32
        }
      };
    } catch (error) {
      console.error('MFA initialization error:', error);
      return { success: false, message: 'Failed to initialize MFA' };
    }
  }

  /**
   * Verify TOTP token and enable MFA
   */
  async verifyAndEnableMFA(userId, token, deviceInfo = {}) {
    try {
      const mfa = await MFA.findOne({ userId }).select('+totp.secret');
      
      if (!mfa) {
        return { success: false, message: 'MFA not initialized' };
      }

      // Verify TOTP token
      const verified = speakeasy.totp.verify({
        secret: mfa.totp.secret,
        encoding: 'base32',
        token: token,
        window: 2 // Allow 2 time steps (60 seconds) tolerance
      });

      if (!verified) {
        mfa.addSecurityEvent('verify_fail', { 
          method: 'totp', 
          ...deviceInfo 
        });
        await mfa.save();
        return { success: false, message: 'Invalid verification code' };
      }

      // Enable MFA
      mfa.isEnabled = true;
      mfa.isSetupComplete = true;
      mfa.totp.isEnabled = true;
      mfa.totp.lastUsed = new Date();
      mfa.lastVerified = new Date();

      // Add security event
      mfa.addSecurityEvent('enable', { 
        method: 'totp', 
        ...deviceInfo 
      });

      await mfa.save();

      return {
        success: true,
        message: 'MFA enabled successfully',
        data: {
          backupCodes: mfa.totp.backupCodes.filter(c => !c.used).map(c => c.code),
          recoveryCodes: mfa.recoveryCodes.filter(c => !c.used).map(c => c.code)
        }
      };
    } catch (error) {
      console.error('MFA verification error:', error);
      return { success: false, message: 'Failed to verify MFA' };
    }
  }

  /**
   * Verify MFA token during login
   */
  async verifyMFAToken(userId, token, method = 'totp', deviceInfo = {}) {
    try {
      const mfa = await MFA.findOne({ userId }).select('+totp.secret');
      
      if (!mfa || !mfa.isEnabled) {
        return { success: false, message: 'MFA not enabled' };
      }

      let verified = false;
      let usedBackupCode = false;
      let usedRecoveryCode = false;

      // Check if device is trusted
      if (mfa.settings.trustDevices && mfa.isDeviceTrusted(deviceInfo)) {
        return {
          success: true,
          message: 'Trusted device - MFA bypassed',
          trusted: true
        };
      }

      switch (method) {
        case 'totp':
          // Verify TOTP token
          verified = speakeasy.totp.verify({
            secret: mfa.totp.secret,
            encoding: 'base32',
            token: token,
            window: 2
          });

          // If TOTP fails, try backup codes
          if (!verified) {
            verified = mfa.useBackupCode(token);
            usedBackupCode = verified;
          }
          break;

        case 'recovery':
          verified = mfa.useRecoveryCode(token);
          usedRecoveryCode = verified;
          break;

        case 'sms':
          // TODO: Implement SMS verification
          verified = false;
          break;

        case 'email':
          // TODO: Implement email verification
          verified = false;
          break;
      }

      if (verified) {
        mfa.lastVerified = new Date();
        if (method === 'totp' && !usedBackupCode) {
          mfa.totp.lastUsed = new Date();
        }

        mfa.addSecurityEvent('verify_success', { 
          method, 
          usedBackupCode, 
          usedRecoveryCode,
          ...deviceInfo 
        });

        await mfa.save();

        return {
          success: true,
          message: 'MFA verification successful',
          usedBackupCode,
          usedRecoveryCode,
          remainingBackupCodes: mfa.totp.backupCodes.filter(c => !c.used).length,
          remainingRecoveryCodes: mfa.recoveryCodes.filter(c => !c.used).length
        };
      } else {
        mfa.addSecurityEvent('verify_fail', { 
          method, 
          ...deviceInfo 
        });
        await mfa.save();

        return { success: false, message: 'Invalid verification code' };
      }
    } catch (error) {
      console.error('MFA token verification error:', error);
      return { success: false, message: 'Failed to verify MFA token' };
    }
  }

  /**
   * Trust a device for MFA bypass
   */
  async trustDevice(userId, deviceInfo) {
    try {
      const mfa = await MFA.findOne({ userId });
      
      if (!mfa) {
        return { success: false, message: 'MFA not found' };
      }

      if (!mfa.settings.trustDevices) {
        return { success: false, message: 'Device trusting is disabled' };
      }

      const deviceId = mfa.trustDevice(deviceInfo);
      
      mfa.addSecurityEvent('device_trusted', { 
        deviceId,
        ...deviceInfo 
      });

      await mfa.save();

      return {
        success: true,
        message: 'Device trusted successfully',
        deviceId,
        expiresIn: mfa.settings.trustDuration
      };
    } catch (error) {
      console.error('Device trust error:', error);
      return { success: false, message: 'Failed to trust device' };
    }
  }

  /**
   * Get MFA status for user
   */
  async getMFAStatus(userId) {
    try {
      const mfa = await MFA.findOne({ userId });
      
      if (!mfa) {
        return {
          isInitialized: false,
          isEnabled: false,
          isSetupComplete: false
        };
      }

      // Clean up expired devices
      mfa.cleanupExpiredDevices();
      await mfa.save();

      return {
        isInitialized: true,
        isEnabled: mfa.isEnabled,
        isSetupComplete: mfa.isSetupComplete,
        preferredMethod: mfa.settings.preferredMethod,
        requireMFA: mfa.settings.requireMFA,
        trustDevices: mfa.settings.trustDevices,
        methods: {
          totp: mfa.totp.isEnabled,
          sms: mfa.sms.isEnabled,
          email: mfa.email.isEnabled
        },
        backupCodesRemaining: mfa.totp.backupCodes.filter(c => !c.used).length,
        recoveryCodesRemaining: mfa.recoveryCodes.filter(c => !c.used).length,
        trustedDevices: mfa.trustedDevices.filter(d => d.isActive && d.expiresAt > new Date()).length,
        lastVerified: mfa.lastVerified
      };
    } catch (error) {
      console.error('Get MFA status error:', error);
      return { error: 'Failed to get MFA status' };
    }
  }

  /**
   * Disable MFA for user
   */
  async disableMFA(userId, deviceInfo = {}) {
    try {
      const mfa = await MFA.findOne({ userId });
      
      if (!mfa) {
        return { success: false, message: 'MFA not found' };
      }

      mfa.isEnabled = false;
      mfa.totp.isEnabled = false;
      mfa.sms.isEnabled = false;
      mfa.email.isEnabled = false;

      mfa.addSecurityEvent('disable', deviceInfo);

      await mfa.save();

      return {
        success: true,
        message: 'MFA disabled successfully'
      };
    } catch (error) {
      console.error('Disable MFA error:', error);
      return { success: false, message: 'Failed to disable MFA' };
    }
  }

  /**
   * Generate new backup codes
   */
  async regenerateBackupCodes(userId) {
    try {
      const mfa = await MFA.findOne({ userId });
      
      if (!mfa) {
        return { success: false, message: 'MFA not found' };
      }

      const backupCodes = mfa.generateBackupCodes(10);
      await mfa.save();

      return {
        success: true,
        backupCodes
      };
    } catch (error) {
      console.error('Regenerate backup codes error:', error);
      return { success: false, message: 'Failed to regenerate backup codes' };
    }
  }
}

module.exports = new MFAService();
