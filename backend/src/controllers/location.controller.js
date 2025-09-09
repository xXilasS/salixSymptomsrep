/**
 * LOCATION CONTROLLER - Multi-Location Management
 * Handles: Location CRUD, location-specific SOPs, compliance tracking
 */

const Location = require('../models/Location');
const SOPSubmission = require('../models/SOPSubmission');
const { sendSuccess, sendError, asyncHandler } = require('../utils/responseHandler');
const { logger } = require('../utils/logger');

/**
 * @desc    Get all locations
 * @route   GET /api/locations
 * @access  Private
 */
exports.getLocations = asyncHandler(async(req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;
  const startIndex = (page - 1) * limit;

  // Build query
  const query = {};
  if (req.user.tenant) {
    query.tenant = req.user.tenant;
  }

  // Filter by active status
  if (req.query.active !== undefined) {
    query['operations.isActive'] = req.query.active === 'true';
  }

  // Filter by type
  if (req.query.type) {
    query.type = req.query.type;
  }

  const locations = await Location.find(query)
    .populate('contact.manager', 'name email')
    .populate('parentLocation', 'name code')
    .sort({ name: 1 })
    .skip(startIndex)
    .limit(limit);

  const total = await Location.countDocuments(query);

  sendSuccess(res, locations, 'Locations retrieved successfully', 200, {
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

/**
 * @desc    Get single location
 * @route   GET /api/locations/:id
 * @access  Private
 */
exports.getLocation = asyncHandler(async(req, res) => {
  const location = await Location.findById(req.params.id)
    .populate('contact.manager', 'name email phone')
    .populate('parentLocation', 'name code type')
    .populate('childLocations', 'name code type');

  if (!location) {
    return sendError(res, 'Location not found', 404);
  }

  // Check tenant access
  if (req.user.tenant && location.tenant.toString() !== req.user.tenant.toString()) {
    return sendError(res, 'Not authorized to access this location', 403);
  }

  // Get location statistics
  const stats = await this.getLocationStats(location._id);

  sendSuccess(res, { ...location.toObject(), stats }, 'Location retrieved successfully');
});

/**
 * @desc    Create new location
 * @route   POST /api/locations
 * @access  Private (Admin only)
 */
exports.createLocation = asyncHandler(async(req, res) => {
  // Check if user has admin role (support both RBAC role and legacy role)
  const userRole = req.user.role || req.user.legacyRole;
  if (!userRole || userRole.toString().toLowerCase() !== 'admin') {
    return sendError(res, 'Not authorized to create locations', 403);
  }

  // Add tenant and creator info
  req.body.tenant = req.user.tenant;
  req.body.createdBy = req.user._id;

  // Validate unique code within tenant
  const existingLocation = await Location.findOne({
    code: req.body.code,
    tenant: req.user.tenant
  });

  if (existingLocation) {
    return sendError(res, 'Location code already exists', 400);
  }

  const location = await Location.create(req.body);

  // Populate the created location
  const populatedLocation = await Location.findById(location._id)
    .populate('contact.manager', 'name email')
    .populate('parentLocation', 'name code');

  sendSuccess(res, populatedLocation, 'Location created successfully', 201);
});

/**
 * @desc    Update location
 * @route   PUT /api/locations/:id
 * @access  Private (Admin only)
 */
exports.updateLocation = asyncHandler(async(req, res) => {
  if (req.user.role !== 'admin') {
    return sendError(res, 'Not authorized to update locations', 403);
  }

  let location = await Location.findById(req.params.id);

  if (!location) {
    return sendError(res, 'Location not found', 404);
  }

  // Check tenant access
  if (req.user.tenant && location.tenant.toString() !== req.user.tenant.toString()) {
    return sendError(res, 'Not authorized to update this location', 403);
  }

  // Check for code uniqueness if code is being updated
  if (req.body.code && req.body.code !== location.code) {
    const existingLocation = await Location.findOne({
      code: req.body.code,
      tenant: req.user.tenant,
      _id: { $ne: req.params.id }
    });

    if (existingLocation) {
      return sendError(res, 'Location code already exists', 400);
    }
  }

  // Add updater info
  req.body.updatedBy = req.user._id;

  location = await Location.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  ).populate('contact.manager', 'name email')
    .populate('parentLocation', 'name code');

  sendSuccess(res, location, 'Location updated successfully');
});

/**
 * @desc    Delete location
 * @route   DELETE /api/locations/:id
 * @access  Private (Admin only)
 */
exports.deleteLocation = asyncHandler(async(req, res) => {
  if (req.user.role !== 'admin') {
    return sendError(res, 'Not authorized to delete locations', 403);
  }

  const location = await Location.findById(req.params.id);

  if (!location) {
    return sendError(res, 'Location not found', 404);
  }

  // Check tenant access
  if (req.user.tenant && location.tenant.toString() !== req.user.tenant.toString()) {
    return sendError(res, 'Not authorized to delete this location', 403);
  }

  // Check if location has SOPs
  const sopCount = await SOPSubmission.countDocuments({ location: req.params.id });
  if (sopCount > 0) {
    return sendError(res, `Cannot delete location with ${sopCount} associated SOPs`, 400);
  }

  // Check if location has child locations
  const childCount = await Location.countDocuments({ parentLocation: req.params.id });
  if (childCount > 0) {
    return sendError(res, `Cannot delete location with ${childCount} child locations`, 400);
  }

  await location.deleteOne();

  sendSuccess(res, {}, 'Location deleted successfully');
});

/**
 * @desc    Get location statistics
 * @route   GET /api/locations/:id/stats
 * @access  Private
 */
exports.getLocationStats = asyncHandler(async(req, res) => {
  const locationId = req.params.id || req.params.locationId;

  const stats = await this.getLocationStats(locationId);

  sendSuccess(res, stats, 'Location statistics retrieved successfully');
});

/**
 * Helper method to calculate location statistics
 */
exports.getLocationStats = async(locationId) => {
  try {
    const stats = await SOPSubmission.aggregate([
      { $match: { location: new require('mongoose').Types.ObjectId(locationId) } },
      {
        $group: {
          _id: null,
          totalSOPs: { $sum: 1 },
          approvedSOPs: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
          pendingSOPs: { $sum: { $cond: [{ $eq: ['$status', 'submitted'] }, 1, 0] } },
          rejectedSOPs: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
          draftSOPs: { $sum: { $cond: [{ $eq: ['$status', 'draft'] }, 1, 0] } }
        }
      }
    ]);

    const result = stats[0] || {
      totalSOPs: 0,
      approvedSOPs: 0,
      pendingSOPs: 0,
      rejectedSOPs: 0,
      draftSOPs: 0
    };

    // Calculate compliance score
    result.complianceScore = result.totalSOPs > 0
      ? Math.round((result.approvedSOPs / result.totalSOPs) * 100)
      : 100;

    // Get recent activity (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentActivity = await SOPSubmission.countDocuments({
      location: locationId,
      submissionDate: { $gte: thirtyDaysAgo }
    });

    result.recentActivity = recentActivity;

    return result;
  } catch (error) {
    logger.error('Error calculating location stats:', { error: error.message, stack: error.stack });
    return {
      totalSOPs: 0,
      approvedSOPs: 0,
      pendingSOPs: 0,
      rejectedSOPs: 0,
      draftSOPs: 0,
      complianceScore: 100,
      recentActivity: 0
    };
  }
};

/**
 * @desc    Get location SOPs
 * @route   GET /api/locations/:id/sops
 * @access  Private
 */
exports.getLocationSOPs = asyncHandler(async(req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;
  const startIndex = (page - 1) * limit;

  const query = { location: req.params.id };

  // Filter by status
  if (req.query.status) {
    query.status = req.query.status;
  }

  // Date range filter
  if (req.query.dateFrom || req.query.dateTo) {
    query.submissionDate = {};
    if (req.query.dateFrom) {
      query.submissionDate.$gte = new Date(req.query.dateFrom);
    }
    if (req.query.dateTo) {
      query.submissionDate.$lte = new Date(req.query.dateTo);
    }
  }

  const sops = await SOPSubmission.find(query)
    .populate('template', 'title documentNumber')
    .populate('submittedBy', 'name email')
    .populate('reviewedBy', 'name email')
    .sort({ submissionDate: -1 })
    .skip(startIndex)
    .limit(limit);

  const total = await SOPSubmission.countDocuments(query);

  sendSuccess(res, sops, 'Location SOPs retrieved successfully', 200, {
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

/**
 * @desc    Get location compliance report
 * @route   GET /api/locations/:id/compliance
 * @access  Private (Admin/USDA only)
 */
exports.getLocationCompliance = asyncHandler(async(req, res) => {
  if (req.user.role !== 'admin' && req.user.role !== 'usda') {
    return sendError(res, 'Not authorized to access compliance reports', 403);
  }

  const locationId = req.params.id;
  const { dateFrom, dateTo } = req.query;

  // Build date filter
  const dateFilter = {};
  if (dateFrom || dateTo) {
    dateFilter.submissionDate = {};
    if (dateFrom) {
      dateFilter.submissionDate.$gte = new Date(dateFrom);
    }
    if (dateTo) {
      dateFilter.submissionDate.$lte = new Date(dateTo);
    }
  }

  // Get location details
  const location = await Location.findById(locationId);
  if (!location) {
    return sendError(res, 'Location not found', 404);
  }

  // Get compliance data
  const complianceData = await SOPSubmission.aggregate([
    { $match: { location: new require('mongoose').Types.ObjectId(locationId), ...dateFilter } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        sops: { $push: { _id: '$_id', documentNumber: '$documentNumber', submissionDate: '$submissionDate' } }
      }
    }
  ]);

  // Get recent violations or issues
  const issues = await SOPSubmission.find({
    location: locationId,
    status: 'rejected',
    ...dateFilter
  })
    .populate('template', 'title')
    .populate('reviewedBy', 'name')
    .select('documentNumber reviewComments reviewDate template reviewedBy')
    .sort({ reviewDate: -1 })
    .limit(10);

  const report = {
    location: {
      _id: location._id,
      name: location.name,
      code: location.code,
      type: location.type
    },
    period: {
      from: dateFrom || 'All time',
      to: dateTo || 'Present'
    },
    summary: complianceData.reduce((acc, item) => {
      acc[item._id] = item.count;
      acc.total = (acc.total || 0) + item.count;
      return acc;
    }, {}),
    complianceScore: 0,
    issues,
    recommendations: []
  };

  // Calculate compliance score
  if (report.summary.total > 0) {
    const approved = report.summary.approved || 0;
    report.complianceScore = Math.round((approved / report.summary.total) * 100);
  } else {
    report.complianceScore = 100;
  }

  // Generate recommendations based on compliance score
  if (report.complianceScore < 80) {
    report.recommendations.push('Increase training frequency for staff');
    report.recommendations.push('Review and update SOP procedures');
  }
  if (report.summary.rejected > 5) {
    report.recommendations.push('Implement additional quality checks');
  }
  if (issues.length > 3) {
    report.recommendations.push('Schedule compliance audit');
  }

  sendSuccess(res, report, 'Location compliance report generated successfully');
});

/**
 * @desc    Get location types
 * @route   GET /api/locations/types
 * @access  Private
 */
exports.getLocationTypes = asyncHandler((req, res) => {
  const types = [
    { value: 'meat_processing', label: 'Meat Processing' },
    { value: 'slaughterhouse', label: 'Slaughterhouse' },
    { value: 'packaging', label: 'Packaging' },
    { value: 'storage', label: 'Storage' },
    { value: 'distribution', label: 'Distribution' },
    { value: 'retail', label: 'Retail' },
    { value: 'headquarters', label: 'Headquarters' },
    { value: 'laboratory', label: 'Laboratory' }
  ];

  sendSuccess(res, types, 'Location types retrieved successfully');
});
