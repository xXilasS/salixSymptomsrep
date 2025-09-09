const express = require('express');
const {
  getSubmissions,
  getSubmission,
  createSubmission,
  updateSubmission,
  submitSubmission,
  resubmitSubmission,
  approveSubmission,
  rejectSubmission,
  requestRevision,
  getAuditTrail,
  deleteSubmission
} = require('../controllers/sopSubmission.controller');
const { protect, authorize } = require('../middleware/auth');
const { auditRequest } = require('../middleware/auditMiddleware');
const { sopSubmissionValidationRules } = require('../middleware/validation');
const SOPSubmission = require('../models/SOPSubmission');

const router = express.Router();

// Resource finder function for audit middleware
router.use((req, res, next) => {
  req.findResourceById = async(id) => {
    return SOPSubmission.findById(id);
  };
  next();
});


router.use(auditRequest('sop_submission'));

// Routes accessible to all authenticated users
router.get('/', getSubmissions);
router.get('/:id', getSubmission);

// Routes for QA users and admins
router.post(
  '/',
  authorize('qa', 'admin'),
  sopSubmissionValidationRules.create,
  createSubmission
);

// Route for submitting a draft submission
router.put(
  '/:id/submit',
  authorize('qa', 'admin'),
  submitSubmission
);

// Route for resubmitting corrected submission
router.put(
  '/:id/resubmit',
  authorize('qa', 'admin'),
  resubmitSubmission
);

// Routes for approval/rejection (Admin and USDA only)
router.put(
  '/:id/approve',
  authorize('admin', 'usda'),
  approveSubmission
);

router.put(
  '/:id/reject',
  authorize('admin', 'usda'),
  rejectSubmission
);

// Route for requesting revision
router.put(
  '/:id/request-revision',
  authorize('admin', 'usda'),
  requestRevision
);

// Route for audit trail (Admin and USDA only)
router.get(
  '/:id/audit-trail',
  authorize('admin', 'usda'),
  getAuditTrail
);

// Routes with ownership or role-based access
router.put(
  '/:id',
  updateSubmission
);

router.delete(
  '/:id',
  deleteSubmission
);

module.exports = router;
