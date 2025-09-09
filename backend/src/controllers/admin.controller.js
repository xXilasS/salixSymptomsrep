const User = require('../models/User');
const SOPSubmission = require('../models/SOPSubmission');
const SOPTemplate = require('../models/SOPTemplate');
const { sendSuccess, asyncHandler } = require('../utils/responseHandler');
const { logger } = require('../utils/logger');

/**
 * @desc    Get system statistics for admin dashboard
 * @route   GET /api/admin/stats
 * @access  Private/Admin
 */
exports.getSystemStats = asyncHandler(async (req, res) => {
  try {
    // Get counts from database
    const [
      totalUsers,
      totalSubmissions,
      totalTemplates,
      activeUsers,
      pendingApprovals
    ] = await Promise.all([
      User.countDocuments(),
      SOPSubmission.countDocuments(),
      SOPTemplate.countDocuments({ isActive: true }),
      User.countDocuments({ isActive: true }),
      SOPSubmission.countDocuments({ status: { $in: ['submitted', 'in-review'] } })
    ]);

    // Calculate system uptime (simplified)
    const uptime = process.uptime();
    const days = Math.floor(uptime / 86400);
    const hours = Math.floor((uptime % 86400) / 3600);
    const minutes = Math.floor((uptime % 3600) / 60);
    const systemUptime = `${days}d ${hours}h ${minutes}m`;

    const stats = {
      totalUsers,
      totalSubmissions,
      totalTemplates,
      activeUsers,
      pendingApprovals,
      systemUptime
    };

    sendSuccess(res, stats, 'System statistics retrieved successfully');
  } catch (error) {
    logger.error('Error fetching system stats:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch system statistics',
      error: error.message
    });
  }
});

/**
 * @desc    Get all users for admin management
 * @route   GET /api/admin/users
 * @access  Private/Admin
 */
exports.getAllUsers = asyncHandler(async (req, res) => {
  try {
    const users = await User.find({})
      .select('-password') // Exclude password field
      .populate('role', 'name displayName')
      .sort({ createdAt: -1 })
      .lean();

    // Transform users to include readable role names
    const transformedUsers = users.map(user => ({
      ...user,
      role: user.role?.name || user.legacyRole || 'qa', // Use RBAC role name, fallback to legacy role
      rbacRole: user.role, // Keep original RBAC role for reference
      displayRole: user.role?.displayName || user.legacyRole || 'QA'
    }));

    sendSuccess(res, transformedUsers, 'Users retrieved successfully');
  } catch (error) {
    logger.error('Error fetching users:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users',
      error: error.message
    });
  }
});

/**
 * @desc    Toggle user active status
 * @route   PUT /api/admin/users/:id/toggle-status
 * @access  Private/Admin
 */
exports.toggleUserStatus = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    // Prevent admin from deactivating themselves
    if (id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own account'
      });
    }

    const user = await User.findByIdAndUpdate(
      id,
      { isActive },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    sendSuccess(res, user, `User ${isActive ? 'activated' : 'deactivated'} successfully`);
  } catch (error) {
    logger.error('Error toggling user status:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to update user status',
      error: error.message
    });
  }
});

/**
 * @desc    Update user role
 * @route   PUT /api/admin/users/:id/role
 * @access  Private/Admin
 */
exports.updateUserRole = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    // Validate role
    const validRoles = ['admin', 'qa', 'usda', 'manager', 'inspector', 'viewer'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role specified'
      });
    }

    // Prevent admin from changing their own role to non-admin
    if (id === req.user._id.toString() && role !== 'admin') {
      return res.status(400).json({
        success: false,
        message: 'You cannot change your own admin role'
      });
    }

    const user = await User.findByIdAndUpdate(
      id,
      { legacyRole: role }, // Update legacy role for now
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    sendSuccess(res, user, `User role updated to ${role} successfully`);
  } catch (error) {
    logger.error('Error updating user role:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to update user role',
      error: error.message
    });
  }
});

/**
 * @desc    Create new user (admin only)
 * @route   POST /api/admin/users
 * @access  Private/Admin
 */
exports.createUser = asyncHandler(async (req, res) => {
  try {
    const { name, email, role, password } = req.body;

    // Validate required fields
    if (!name || !email || !role || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, role, and password are required'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Validate role
    const validRoles = ['admin', 'qa', 'usda', 'manager', 'inspector', 'viewer'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role specified'
      });
    }

    // Create user
    const user = await User.create({
      name,
      email,
      legacyRole: role, // Use legacy role for now
      password, // Will be hashed by the User model pre-save middleware
      isActive: true
    });

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    sendSuccess(res, userResponse, 'User created successfully', 201);
  } catch (error) {
    logger.error('Error creating user:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to create user',
      error: error.message
    });
  }
});

/**
 * @desc    Delete user (admin only)
 * @route   DELETE /api/admin/users/:id
 * @access  Private/Admin
 */
exports.deleteUser = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;

    // Prevent admin from deleting themselves
    if (id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account'
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if user has any submissions
    const submissionCount = await SOPSubmission.countDocuments({ submittedBy: id });
    if (submissionCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete user with ${submissionCount} existing submissions. Deactivate instead.`
      });
    }

    await User.findByIdAndDelete(id);

    sendSuccess(res, null, 'User deleted successfully');
  } catch (error) {
    logger.error('Error deleting user:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to delete user',
      error: error.message
    });
  }
});

/**
 * @desc    Get system activity logs
 * @route   GET /api/admin/activity-logs
 * @access  Private/Admin
 */
exports.getActivityLogs = asyncHandler(async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const skip = (page - 1) * limit;

    // Get recent submissions with user and template info for activity tracking
    const activities = await SOPSubmission.find({})
      .populate('submittedBy', 'name email')
      .populate('reviewedBy', 'name email')
      .populate('template', 'title documentNumber')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // Transform to activity log format
    const activityLogs = activities.map(submission => ({
      id: submission._id,
      type: 'submission',
      action: `SOP ${submission.status}`,
      user: submission.submittedBy?.name || 'Unknown User',
      target: submission.template?.title || 'Unknown Template',
      timestamp: submission.updatedAt,
      details: {
        status: submission.status,
        documentNumber: submission.template?.documentNumber,
        reviewedBy: submission.reviewedBy?.name
      }
    }));

    const total = await SOPSubmission.countDocuments();

    sendSuccess(res, activityLogs, 'Activity logs retrieved successfully', 200, {
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    logger.error('Error fetching activity logs:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch activity logs',
      error: error.message
    });
  }
});
