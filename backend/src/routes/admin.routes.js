const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getSystemStats,
  getAllUsers,
  toggleUserStatus,
  updateUserRole,
  createUser,
  deleteUser,
  getActivityLogs
} = require('../controllers/admin.controller');

// All admin routes require admin role
router.use(protect);
router.use(authorize('admin'));

// System statistics
router.get('/stats', getSystemStats);

// User management routes
router.route('/users')
  .get(getAllUsers)
  .post(createUser);

router.route('/users/:id')
  .delete(deleteUser);

router.put('/users/:id/toggle-status', toggleUserStatus);
router.put('/users/:id/role', updateUserRole);

// Activity logs
router.get('/activity-logs', getActivityLogs);

module.exports = router;
