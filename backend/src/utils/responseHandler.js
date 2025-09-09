/**
 * STANDARDIZED API RESPONSE HANDLER
 *
 * This module provides consistent response formatting across all API endpoints
 * to eliminate the communication issues between frontend and backend.
 */

/**
 * Create a standardized success response
 * @param {any} data - The response data
 * @param {string} message - Optional success message
 * @param {Object} meta - Optional metadata (pagination, etc.)
 * @returns {Object} Standardized response object
 */
const createSuccessResponse = (data = null, message = null, meta = {}) => {
  const response = {
    success: true,
    timestamp: new Date().toISOString(),
    data
  };

  if (message) {
    response.message = message;
  }

  if (Object.keys(meta).length > 0) {
    response.meta = meta;
  }

  return response;
};

/**
 * Create a standardized error response
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status code
 * @param {Object} details - Additional error details
 * @param {string} errorCode - Application-specific error code
 * @returns {Object} Standardized error response object
 */
const createErrorResponse = (message, statusCode = 500, details = {}, errorCode = null) => {
  const response = {
    success: false,
    timestamp: new Date().toISOString(),
    message,
    statusCode
  };

  if (errorCode) {
    response.errorCode = errorCode;
  }

  if (Object.keys(details).length > 0 && process.env.NODE_ENV !== 'production') {
    response.details = details;
  }

  return response;
};

/**
 * Send a standardized success response
 * @param {Object} res - Express response object
 * @param {any} data - The response data
 * @param {string} message - Optional success message
 * @param {number} statusCode - HTTP status code (default: 200)
 * @param {Object} meta - Optional metadata
 */
const sendSuccess = (res, data = null, message = null, statusCode = 200, meta = {}) => {
  const response = createSuccessResponse(data, message, meta);
  res.status(statusCode).json(response);
};

/**
 * Send a standardized error response
 * @param {Object} res - Express response object
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status code
 * @param {Object} details - Additional error details
 * @param {string} errorCode - Application-specific error code
 */
const sendError = (res, message, statusCode = 500, details = {}, errorCode = null) => {
  const response = createErrorResponse(message, statusCode, details, errorCode);
  res.status(statusCode).json(response);
};

/**
 * Handle async route errors consistently
 * @param {Function} fn - Async route handler function
 * @returns {Function} Express middleware function
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Global error handler middleware
 * @param {Error} err - Error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const globalErrorHandler = (err, req, res) => {
  console.error('🚨 Global Error Handler:', {
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    url: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal Server Error';
  let errorCode = err.code || null;
  const details = {};

  // Handle specific error types
  switch (err.name) {
  case 'ValidationError':
    statusCode = 400;
    message = 'Validation Error';
    details.validationErrors = Object.values(err.errors).map(e => ({
      field: e.path,
      message: e.message,
      value: e.value
    }));
    errorCode = 'VALIDATION_ERROR';
    break;

  case 'CastError':
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
    errorCode = 'CAST_ERROR';
    break;

  case 'JsonWebTokenError':
    statusCode = 401;
    message = 'Invalid authentication token';
    errorCode = 'INVALID_TOKEN';
    break;

  case 'TokenExpiredError':
    statusCode = 401;
    message = 'Authentication token has expired';
    errorCode = 'TOKEN_EXPIRED';
    break;

  case 'MongoServerError':
    if (err.code === 11000) {
      statusCode = 400;
      const field = Object.keys(err.keyValue)[0];
      const value = err.keyValue[field];
      message = `Duplicate value for ${field}: '${value}' already exists`;
      errorCode = 'DUPLICATE_KEY';
    }
    break;

  case 'MulterError':
    statusCode = 400;
    message = `File upload error: ${err.message}`;
    errorCode = 'FILE_UPLOAD_ERROR';
    break;

  default:
    // Keep default values
    break;
  }

  // Send standardized error response
  sendError(res, message, statusCode, details, errorCode);
};

/**
 * 404 handler for undefined routes
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const notFoundHandler = (req, res) => {
  const message = `Route not found: ${req.method} ${req.originalUrl}`;
  sendError(res, message, 404, {}, 'ROUTE_NOT_FOUND');
};

/**
 * Pagination helper
 * @param {number} page - Current page number
 * @param {number} limit - Items per page
 * @param {number} total - Total number of items
 * @returns {Object} Pagination metadata
 */
const createPaginationMeta = (page, limit, total) => {
  const totalPages = Math.ceil(total / limit);

  return {
    pagination: {
      currentPage: parseInt(page),
      itemsPerPage: parseInt(limit),
      totalItems: total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
      nextPage: page < totalPages ? page + 1 : null,
      prevPage: page > 1 ? page - 1 : null
    }
  };
};

module.exports = {
  createSuccessResponse,
  createErrorResponse,
  sendSuccess,
  sendError,
  asyncHandler,
  globalErrorHandler,
  notFoundHandler,
  createPaginationMeta
};
