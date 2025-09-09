/**
 * SEARCH CONTROLLER - Advanced Search & Filtering
 * Handles: Complex queries, faceted search, autocomplete, saved searches
 */

const searchService = require('../services/searchService');
const { sendSuccess, sendError, asyncHandler } = require('../utils/responseHandler');
const { logger } = require('../utils/logger');

/**
 * @desc    Advanced SOP search
 * @route   POST /api/search/sops
 * @access  Private
 */
exports.searchSOPs = asyncHandler(async(req, res) => {
  const searchParams = req.body;

  // Validate search parameters
  if (searchParams.page && (searchParams.page < 1 || searchParams.page > 1000)) {
    return sendError(res, 'Page must be between 1 and 1000', 400);
  }

  if (searchParams.limit && (searchParams.limit < 1 || searchParams.limit > 100)) {
    return sendError(res, 'Limit must be between 1 and 100', 400);
  }

  try {
    const results = await searchService.searchSOPs(searchParams, req.user);

    sendSuccess(res, results, 'Search completed successfully', 200, {
      searchTime: Date.now() - req.startTime,
      resultCount: results.results.length,
      totalResults: results.pagination.total
    });
  } catch (error) {
    logger.error('Search error:', { error: error.message, stack: error.stack });
    return sendError(res, error.message, 500);
  }
});

/**
 * @desc    Quick search for autocomplete
 * @route   GET /api/search/quick
 * @access  Private
 */
exports.quickSearch = asyncHandler(async(req, res) => {
  const { q: query, limit = 10 } = req.query;

  if (!query) {
    return sendError(res, 'Query parameter is required', 400);
  }

  if (query.length < 2) {
    return sendSuccess(res, [], 'Query too short');
  }

  try {
    const results = await searchService.quickSearch(query, req.user, parseInt(limit));

    sendSuccess(res, results, 'Quick search completed successfully');
  } catch (error) {
    logger.error('Quick search error:', { error: error.message, stack: error.stack });
    return sendError(res, error.message, 500);
  }
});

/**
 * @desc    Get search facets/filters
 * @route   GET /api/search/facets
 * @access  Private
 */
exports.getSearchFacets = asyncHandler(async(req, res) => {
  try {
    // Get facets based on user's accessible data
    const baseMatch = {};
    if (req.user.tenant) {
      baseMatch.tenant = req.user.tenant;
    }

    const facets = await searchService.getSearchFacets(baseMatch, req.user);

    sendSuccess(res, facets, 'Search facets retrieved successfully');
  } catch (error) {
    logger.error('Facets error:', { error: error.message, stack: error.stack });
    return sendError(res, error.message, 500);
  }
});

/**
 * @desc    Save search query
 * @route   POST /api/search/save
 * @access  Private
 */
exports.saveSearch = asyncHandler(async(req, res) => {
  const { searchParams, name } = req.body;

  if (!searchParams || !name) {
    return sendError(res, 'Search parameters and name are required', 400);
  }

  if (name.length > 100) {
    return sendError(res, 'Search name must be less than 100 characters', 400);
  }

  try {
    const savedSearch = await searchService.saveSearch(searchParams, name, req.user);

    sendSuccess(res, savedSearch, 'Search saved successfully', 201);
  } catch (error) {
    logger.error('Save search error:', { error: error.message, stack: error.stack });
    return sendError(res, error.message, 500);
  }
});

/**
 * @desc    Get search suggestions
 * @route   GET /api/search/suggestions
 * @access  Private
 */
exports.getSearchSuggestions = asyncHandler(async(req, res) => {
  try {
    const suggestions = await searchService.getSearchSuggestions(req.user);

    sendSuccess(res, suggestions, 'Search suggestions retrieved successfully');
  } catch (error) {
    logger.error('Search suggestions error:', { error: error.message, stack: error.stack });
    return sendError(res, error.message, 500);
  }
});

/**
 * @desc    Advanced analytics search
 * @route   POST /api/search/analytics
 * @access  Private (Admin only)
 */
exports.searchAnalytics = asyncHandler(async(req, res) => {
  if (req.user.role !== 'admin') {
    return sendError(res, 'Not authorized to access analytics search', 403);
  }

  const {
    dateFrom,
    dateTo,
    groupBy = 'day'
  } = req.body;

  try {
    // Build analytics aggregation pipeline
    const pipeline = [];

    // Match stage
    const match = {};
    if (req.user.tenant) {
      match.tenant = req.user.tenant;
    }

    if (dateFrom || dateTo) {
      match.submissionDate = {};
      if (dateFrom) {
        match.submissionDate.$gte = new Date(dateFrom);
      }
      if (dateTo) {
        match.submissionDate.$lte = new Date(dateTo);
      }
    }

    pipeline.push({ $match: match });

    // Group by time period
    let groupId;
    switch (groupBy) {
    case 'hour':
      groupId = {
        year: { $year: '$submissionDate' },
        month: { $month: '$submissionDate' },
        day: { $dayOfMonth: '$submissionDate' },
        hour: { $hour: '$submissionDate' }
      };
      break;
    case 'day':
      groupId = {
        year: { $year: '$submissionDate' },
        month: { $month: '$submissionDate' },
        day: { $dayOfMonth: '$submissionDate' }
      };
      break;
    case 'week':
      groupId = {
        year: { $year: '$submissionDate' },
        week: { $week: '$submissionDate' }
      };
      break;
    case 'month':
      groupId = {
        year: { $year: '$submissionDate' },
        month: { $month: '$submissionDate' }
      };
      break;
    default:
      groupId = {
        year: { $year: '$submissionDate' },
        month: { $month: '$submissionDate' },
        day: { $dayOfMonth: '$submissionDate' }
      };
    }

    // Group stage
    const groupStage = {
      _id: groupId,
      submissions: { $sum: 1 },
      approvals: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
      rejections: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
      pending: { $sum: { $cond: [{ $eq: ['$status', 'submitted'] }, 1, 0] } }
    };

    pipeline.push({ $group: groupStage });
    pipeline.push({ $sort: { '_id': 1 } });

    const results = await require('../models/SOPSubmission').aggregate(pipeline);

    // Format results
    const formattedResults = results.map(item => {
      const date = new Date(item._id.year, (item._id.month || 1) - 1, item._id.day || 1, item._id.hour || 0);
      return {
        date: date.toISOString(),
        period: groupBy,
        metrics: {
          submissions: item.submissions,
          approvals: item.approvals,
          rejections: item.rejections,
          pending: item.pending,
          approvalRate: item.submissions > 0 ? ((item.approvals / item.submissions) * 100).toFixed(1) : 0
        }
      };
    });

    sendSuccess(res, {
      results: formattedResults,
      summary: {
        totalPeriods: formattedResults.length,
        totalSubmissions: formattedResults.reduce((sum, r) => sum + r.metrics.submissions, 0),
        totalApprovals: formattedResults.reduce((sum, r) => sum + r.metrics.approvals, 0),
        totalRejections: formattedResults.reduce((sum, r) => sum + r.metrics.rejections, 0),
        overallApprovalRate: formattedResults.length > 0 ?
          (formattedResults.reduce((sum, r) => sum + parseFloat(r.metrics.approvalRate), 0) / formattedResults.length).toFixed(1) : 0
      },
      searchParams: req.body
    }, 'Analytics search completed successfully');

  } catch (error) {
    logger.error('Analytics search error:', { error: error.message, stack: error.stack });
    return sendError(res, error.message, 500);
  }
});

/**
 * @desc    Export search results
 * @route   POST /api/search/export
 * @access  Private
 */
exports.exportSearchResults = asyncHandler(async(req, res) => {
  const { searchParams, format = 'csv' } = req.body;

  if (!searchParams) {
    return sendError(res, 'Search parameters are required', 400);
  }

  if (!['csv', 'json', 'xlsx'].includes(format)) {
    return sendError(res, 'Format must be csv, json, or xlsx', 400);
  }

  try {
    // Get all results (no pagination for export)
    const exportParams = {
      ...searchParams,
      limit: 10000, // Max export limit
      page: 1,
      includeFormData: true
    };

    const results = await searchService.searchSOPs(exportParams, req.user);

    if (results.results.length === 0) {
      return sendError(res, 'No results to export', 404);
    }

    // Format data for export
    const exportData = results.results.map(sop => ({
      documentNumber: sop.documentNumber,
      title: sop.template?.title || 'N/A',
      status: sop.status,
      submittedBy: sop.submittedBy?.name || 'N/A',
      submissionDate: sop.submissionDate,
      reviewedBy: sop.reviewedBy?.name || 'N/A',
      reviewDate: sop.reviewDate,
      location: sop.location?.name || 'N/A',
      reviewComments: sop.reviewComments || ''
    }));

    // Set response headers based on format
    const timestamp = new Date().toISOString().split('T')[0];
    let filename, contentType, responseData;

    switch (format) {
    case 'csv':
      filename = `sop-search-results-${timestamp}.csv`;
      contentType = 'text/csv';
      responseData = this.convertToCSV(exportData);
      break;
    case 'xlsx':
      filename = `sop-search-results-${timestamp}.xlsx`;
      contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      responseData = await this.convertToXLSX(exportData);
      break;
    case 'json':
    default:
      filename = `sop-search-results-${timestamp}.json`;
      contentType = 'application/json';
      responseData = JSON.stringify(exportData, null, 2);
      break;
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    if (format === 'xlsx') {
      res.send(responseData);
    } else {
      res.send(responseData);
    }

  } catch (error) {
    logger.error('Export error:', { error: error.message, stack: error.stack });
    return sendError(res, error.message, 500);
  }
});

/**
 * Convert data to CSV format
 */
exports.convertToCSV = (data) => {
  if (data.length === 0) {
    return '';
  }

  const headers = Object.keys(data[0]);
  const csvHeaders = headers.join(',');

  const csvRows = data.map(row =>
    headers.map(header => {
      const value = row[header];
      // Escape commas and quotes in CSV
      if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value || '';
    }).join(',')
  );

  return [csvHeaders, ...csvRows].join('\n');
};

/**
 * Convert data to XLSX format (placeholder - would need xlsx library)
 */
exports.convertToXLSX = async(data) => {
  // This would require the 'xlsx' package
  // For now, return JSON as fallback
  return JSON.stringify(data, null, 2);
};
