const express = require('express');
const {
  initializeMFA,
  verifyAndEnableMFA,
  verifyMFAToken,
  getMFAStatus,
  disableMFA,
  regenerateBackupCodes,
  trustDevice,
  getSecurityEvents,
  getTrustedDevices,
  revokeTrustedDevice
} = require('../controllers/mfa.controller');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Public routes (used during authentication)
router.post('/verify', verifyMFAToken);

// Protected routes (require authentication)
router.use(protect);

// MFA setup and management
router.post('/initialize', initializeMFA);
router.post('/verify-enable', verifyAndEnableMFA);
router.get('/status', getMFAStatus);
router.post('/disable', disableMFA);

// Backup codes management
router.post('/regenerate-backup-codes', regenerateBackupCodes);

// Device trust management
router.post('/trust-device', trustDevice);
router.get('/trusted-devices', getTrustedDevices);
router.delete('/trusted-devices/:deviceId', revokeTrustedDevice);

// Security monitoring
router.get('/security-events', getSecurityEvents);

module.exports = router;
