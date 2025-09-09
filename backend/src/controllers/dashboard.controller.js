const SOPSubmission = require('../models/SOPSubmission');
const SOPTemplate = require('../models/SOPTemplate');
const User = require('../models/User');
const { sendSuccess, asyncHandler } = require('../utils/responseHandler');
const { logger } = require('../utils/logger');

/**
 * @desc    Get dashboard statistics
 * @route   GET /api/dashboard/stats
 * @access  Private
 */
exports.getDashboardStats = asyncHandler(async(req, res) => {
  // Get real data from database
  const [pendingCount, approvedCount, needsRevisionCount, totalSubmissions] = await Promise.all([
    SOPSubmission.countDocuments({
      status: { $in: ['submitted', 'in-review'] }
    }),
    SOPSubmission.countDocuments({
      status: 'approved'
    }),
    SOPSubmission.countDocuments({
      status: { $in: ['rejected', 'requires-correction'] }
    }),
    SOPSubmission.countDocuments()
  ]);

  const stats = {
    pendingSOPs: pendingCount,
    approvedSOPs: approvedCount,
    needsRevision: needsRevisionCount,
    totalSubmissions
  };

  sendSuccess(res, stats, 'Dashboard statistics retrieved successfully');
});

/**
 * @desc    Get recent SOP submissions for dashboard table
 * @route   GET /api/dashboard/recent-submissions
 * @access  Private
 */
exports.getRecentSubmissions = async(req, res) => {
  try {
    const { limit = 10 } = req.query;

    // Use aggregation pipeline for better performance
    const submissions = await SOPSubmission.aggregate([
      {
        $lookup: {
          from: 'users',
          localField: 'submittedBy',
          foreignField: '_id',
          as: 'submittedBy',
          pipeline: [
            { $project: { name: 1, email: 1 } }
          ]
        }
      },
      {
        $lookup: {
          from: 'soptemplates',
          localField: 'template',
          foreignField: '_id',
          as: 'template',
          pipeline: [
            { $project: { title: 1, documentNumber: 1, category: 1 } }
          ]
        }
      },
      {
        $addFields: {
          submittedBy: { $arrayElemAt: ['$submittedBy', 0] },
          template: { $arrayElemAt: ['$template', 0] }
        }
      },
      {
        $project: {
          documentNumber: 1,
          status: 1,
          submissionDate: 1,
          createdAt: 1,
          formData: 1,
          submittedBy: 1,
          template: 1
        }
      },
      { $sort: { createdAt: -1 } },
      { $limit: parseInt(limit) }
    ]);

    // Format data for frontend - match SOPSubmission interface
    const formattedSubmissions = submissions.map(submission => ({
      _id: submission._id,
      documentNumber: submission.documentNumber,
      template: {
        _id: submission.template?._id || '',
        title: submission.template?.title || 'Unknown Template',
        category: submission.template?.category || 'other',
        documentNumber: submission.template?.documentNumber || ''
      },
      status: submission.status,
      submissionDate: submission.submissionDate || submission.createdAt,
      completionDate: submission.submissionDate || submission.createdAt,
      submittedBy: {
        name: submission.submittedBy?.name || 'Unknown User',
        email: submission.submittedBy?.email || 'unknown@email.com'
      },
      formData: submission.formData || {}
    }));

    res.json({
      success: true,
      data: formattedSubmissions
    });
  } catch (error) {
    logger.error('Recent submissions error:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

/**
 * @desc    Get quick statistics for Admin Panel
 * @route   GET /api/dashboard/quick-stats
 * @access  Private/Admin
 */
exports.getQuickStats = async(req, res) => {
  try {
    const [totalUsers, activeUsers, totalSubmissions, pendingApprovals] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ status: 'active' }),
      SOPSubmission.countDocuments(),
      SOPSubmission.countDocuments({ status: { $in: ['submitted', 'in-review'] } })
    ]);

    // Calculate system uptime (mock for now - in production this would come from system metrics)
    const uptimeMs = process.uptime() * 1000;
    const uptimeDays = Math.floor(uptimeMs / (1000 * 60 * 60 * 24));
    const uptimeHours = Math.floor((uptimeMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const systemUptime = `${uptimeDays} days, ${uptimeHours} hours`;

    // Mock database size (in production this would come from actual DB stats)
    const databaseSize = '256 MB';

    const stats = {
      totalUsers,
      activeUsers,
      totalSubmissions,
      pendingApprovals,
      systemUptime,
      databaseSize,
      lastBackup: new Date().toISOString()
    };

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    logger.error('Quick stats error:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

/**
 * @desc    Get system logs for Admin Panel
 * @route   GET /api/dashboard/system-logs
 * @access  Private/Admin
 */
exports.getSystemLogs = async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    
    // Mock system logs (in production, these would come from actual log files or database)
    const logs = [
      {
        id: '1',
        timestamp: new Date().toISOString(),
        level: 'info',
        message: 'System initialized successfully',
        source: 'system'
      },
      {
        id: '2',
        timestamp: new Date(Date.now() - 300000).toISOString(),
        level: 'info',
        message: 'Dashboard metrics service started',
        source: 'dashboard'
      },
      {
        id: '3',
        timestamp: new Date(Date.now() - 600000).toISOString(),
        level: 'warning',
        message: 'High memory usage detected',
        source: 'system'
      },
      {
        id: '4',
        timestamp: new Date(Date.now() - 900000).toISOString(),
        level: 'info',
        message: 'User authentication successful',
        source: 'auth'
      },
      {
        id: '5',
        timestamp: new Date(Date.now() - 1200000).toISOString(),
        level: 'error',
        message: 'Database connection timeout',
        source: 'database'
      }
    ];

    // Limit the results
    const limitedLogs = logs.slice(0, parseInt(limit));

    res.json({
      success: true,
      logs: limitedLogs
    });
  } catch (error) {
    logger.error('System logs error:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

/**
 * @desc    Get submissions grouped by status for SOP Forms page
 * @route   GET /api/dashboard/submissions-by-status
 * @access  Private
 */
exports.getSubmissionsByStatus = async(req, res) => {
  try {
    const { status, limit = 20, page = 1 } = req.query;

    const query = {};

    // Filter by status if provided
    if (status && status !== 'all') {
      if (status === 'drafts') {
        query.status = 'draft';
      } else if (status === 'submitted') {
        query.status = { $in: ['submitted', 'in-review'] };
      } else if (status === 'approved') {
        query.status = 'approved';
      }
    }

    // Role-based filtering
    if (req.user.role === 'qa') {
      query.submittedBy = req.user._id;
    }

    // Use aggregation pipeline for better performance
    const pipeline = [
      { $match: query },
      {
        $lookup: {
          from: 'users',
          localField: 'submittedBy',
          foreignField: '_id',
          as: 'submittedBy',
          pipeline: [{ $project: { name: 1, email: 1 } }]
        }
      },
      {
        $lookup: {
          from: 'soptemplates',
          localField: 'template',
          foreignField: '_id',
          as: 'template',
          pipeline: [{ $project: { title: 1, documentNumber: 1, category: 1 } }]
        }
      },
      {
        $addFields: {
          submittedBy: { $arrayElemAt: ['$submittedBy', 0] },
          template: { $arrayElemAt: ['$template', 0] }
        }
      },
      {
        $facet: {
          data: [
            { $sort: { createdAt: -1 } },
            { $skip: (parseInt(page) - 1) * parseInt(limit) },
            { $limit: parseInt(limit) }
          ],
          count: [{ $count: 'total' }]
        }
      }
    ];

    const [result] = await SOPSubmission.aggregate(pipeline);
    const submissions = result.data || [];
    const total = result.count[0]?.total || 0;

    // Format data for frontend
    const formattedSubmissions = submissions.map(submission => ({
      id: submission._id,
      sopId: submission.documentNumber,
      title: submission.template?.title || 'Unknown Template',
      category: submission.template?.category || 'other',
      submittedBy: submission.submittedBy?.name || 'Unknown User',
      lastUpdated: submission.updatedAt,
      status: submission.status
    }));

    res.json({
      success: true,
      data: formattedSubmissions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    logger.error('Submissions by status error:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

/**
 * @desc    Get submissions pending approval for Approvals page
 * @route   GET /api/dashboard/pending-approvals
 * @access  Private/QA/Admin
 */
exports.getPendingApprovals = async(req, res) => {
  try {
    const { limit = 20, page = 1, search } = req.query;

    const query = {
      status: { $in: ['submitted', 'in-review'] }
    };

    // Add search functionality
    if (search) {
      query.$or = [
        { documentNumber: { $regex: search, $options: 'i' } }
      ];
    }

    // Use aggregation pipeline for better performance
    const submissions = await SOPSubmission.aggregate([
      { $match: query },
      {
        $lookup: {
          from: 'users',
          localField: 'submittedBy',
          foreignField: '_id',
          as: 'submittedBy',
          pipeline: [{ $project: { name: 1, email: 1 } }]
        }
      },
      {
        $lookup: {
          from: 'soptemplates',
          localField: 'template',
          foreignField: '_id',
          as: 'template',
          pipeline: [{ $project: { title: 1, documentNumber: 1, category: 1 } }]
        }
      },
      {
        $addFields: {
          submittedBy: { $arrayElemAt: ['$submittedBy', 0] },
          template: { $arrayElemAt: ['$template', 0] }
        }
      },
      { $sort: { submissionDate: 1 } }, // Oldest first for approvals
      { $skip: (parseInt(page) - 1) * parseInt(limit) },
      { $limit: parseInt(limit) }
    ]);

    const total = await SOPSubmission.countDocuments(query);

    // Format data for frontend
    const formattedSubmissions = submissions.map(submission => ({
      _id: submission._id,
      documentNumber: submission.documentNumber,
      template: {
        title: submission.template?.title || 'Unknown Template',
        category: submission.template?.category || 'other'
      },
      submittedBy: {
        name: submission.submittedBy?.name || 'Unknown User',
        email: submission.submittedBy?.email || 'unknown@email.com'
      },
      submissionDate: submission.submissionDate || submission.createdAt,
      status: submission.status,
      version: submission.version || '1.0',
      formData: submission.formData || {}
    }));

    res.json({
      success: true,
      data: formattedSubmissions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    logger.error('Pending approvals error:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};
