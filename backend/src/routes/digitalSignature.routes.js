const express = require('express');
const {
  signSOP,
  verifySignature,
  getSOPSignatures,
  getSignatureRequirements,
  getUserSignatureHistory,
  getSignatureStats,
  bulkVerifySignatures,
  getSignatureCertificate
} = require('../controllers/digitalSignature.controller');
const { protect, authorize } = require('../middleware/auth');
const { validateObjectIdParam } = require('../middleware/validation');

const router = express.Router();

// Apply protection to all routes
router.use(protect);

// SOP signature routes
router.post('/sop/:sopId/sign', validateObjectIdParam(), signSOP);
router.get('/sop/:sopId', validateObjectIdParam(), getSOPSignatures);
router.get('/sop/:sopId/requirements', validateObjectIdParam(), getSignatureRequirements);
router.get('/sop/:sopId/verify/:signatureId', validateObjectIdParam(), verifySignature);
router.get('/certificate/:sopId/:signatureId', validateObjectIdParam(), getSignatureCertificate);

// User signature history
router.get('/user/history', getUserSignatureHistory);

// Admin routes
router.get('/stats', authorize('admin'), getSignatureStats);
router.post('/bulk-verify', authorize('admin', 'usda'), bulkVerifySignatures);

module.exports = router;
