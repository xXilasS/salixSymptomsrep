const express = require('express');
const {
  getDashboardStats,
  getRecentSubmissions,
  getQuickStats,
  getSystemLogs,
  getSubmissionsByStatus,
  getPendingApprovals
} = require('../controllers/dashboard.controller');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Apply protection to all routes
router.use(protect);

// Dashboard statistics
router.get('/stats', getDashboardStats);

// Recent submissions for dashboard
router.get('/recent-submissions', getRecentSubmissions);

// Quick stats for admin panel (admin only)
router.get('/quick-stats', authorize('admin'), getQuickStats);

// System logs for admin panel (admin only)
router.get('/system-logs', authorize('admin'), getSystemLogs);

// Submissions by status for SOP Forms page
router.get('/submissions-by-status', getSubmissionsByStatus);

// Pending approvals for Approvals page - allow all authenticated users for now
router.get('/pending-approvals', protect, getPendingApprovals);

module.exports = router;
