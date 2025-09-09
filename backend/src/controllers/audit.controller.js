const auditService = require('../services/auditService');
const AuditLog = require('../models/AuditLog');
const { logger } = require('../utils/logger');

exports.getAuditLogs = async(req, res) => {
  try {
    const {
      userId,
      action,
      resourceType,
      resourceId,
      startDate,
      endDate,
      page = 1,
      limit = 50,
      sortField = 'timestamp',
      sortOrder = 'desc'
    } = req.query;

    // Build filters for new schema
    const filters = {};
    if (userId) {
      filters['actor.user'] = userId;
    }
    if (action) {
      filters.action = action;
    }
    if (resourceType) {
      filters['target.resourceType'] = resourceType;
    }
    if (resourceId) {
      filters['target.resourceId'] = resourceId;
    }
    if (startDate && endDate) {
      filters.timestamp = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    // Build sort
    const sort = {};
    sort[sortField] = sortOrder === 'desc' ? -1 : 1;

    // Get logs
    const result = await auditService.getAuditLogs(
      filters,
      parseInt(page, 10),
      parseInt(limit, 10),
      sort
    );

    return res.status(200).json({
      success: true,
      data: result.logs,
      pagination: result.pagination,
      message: 'Audit logs retrieved successfully'
    });
  } catch (error) {
    logger.error('Error retrieving audit logs:', { error: error.message, stack: error.stack });
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve audit logs'
    });
  }
};

exports.getAuditLog = async(req, res) => {
  try {
    const { id } = req.params;

    const log = await AuditLog.findById(id)
      .populate('actor.user', 'name email role')
      .populate('tenant', 'name displayName');

    if (!log) {
      return res.status(404).json({
        success: false,
        message: 'Audit log not found'
      });
    }

    return res.status(200).json({
      success: true,
      data: log,
      message: 'Audit log retrieved successfully'
    });
  } catch (error) {
    logger.error('Error retrieving audit log:', { error: error.message, stack: error.stack });
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve audit log'
    });
  }
};
