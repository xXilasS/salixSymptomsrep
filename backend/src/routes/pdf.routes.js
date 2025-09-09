const express = require('express');
const {
  generateSOPPDF,
  generateComplianceReport,
  generateAnalyticsReport,
  generateBulkExport,
  getPDFInfo
} = require('../controllers/pdf.controller');
const { protect, authorize } = require('../middleware/auth');
const { validateObjectIdParam } = require('../middleware/validation');

const router = express.Router();

// Apply protection to all routes
router.use(protect);

// PDF service info
router.get('/info', getPDFInfo);

// SOP PDF generation
router.get('/sop/:id', validateObjectIdParam(), generateSOPPDF);

// Compliance reports (Admin/USDA only)
router.post('/compliance-report', authorize('admin', 'usda'), generateComplianceReport);

// Analytics reports (Admin only)
router.post('/analytics-report', authorize('admin'), generateAnalyticsReport);

// Bulk export (Admin/USDA only)
router.post('/bulk-export', authorize('admin', 'usda'), generateBulkExport);

module.exports = router;
