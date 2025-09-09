/**
 * Create a standardized error object
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status code
 * @param {Object} details - Additional error details
 * @returns {Error} - Error object with additional properties
 */
exports.createError = (message, statusCode = 500, details = {}) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

/**
 * Handle errors in async routes
 * @param {Function} fn - Async route handler function
 * @returns {Function} - Express middleware function
 */
exports.asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

/**
 * Global error handler middleware
 */
exports.errorHandler = (err, req, res) => {
  console.error('Error:', err);

  // Default error values
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Server Error';
  const details = err.details || {};

  // Handle Mongoose validation errors
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(val => val.message);
    return res.status(400).json({
      success: false,
      message: messages.join(', '),
      error: 'ValidationError'
    });
  }

  // Handle Mongoose duplicate key errors
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const value = err.keyValue[field];
    return res.status(400).json({
      success: false,
      message: `Duplicate value: ${field} with value '${value}' already exists`,
      error: 'DuplicateKeyError'
    });
  }

  // Handle Mongoose cast errors
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path}: ${err.value}`,
      error: 'CastError'
    });
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token',
      error: 'JsonWebTokenError'
    });
  }

  // Handle JWT expiration
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expired',
      error: 'TokenExpiredError'
    });
  }

  // Handle multer errors
  if (err.name === 'MulterError') {
    return res.status(400).json({
      success: false,
      message: err.message,
      error: 'MulterError'
    });
  }

  // Return the error response
  res.status(statusCode).json({
    success: false,
    message,
    error: err.name,
    details: process.env.NODE_ENV === 'production' ? {} : details,
    stack: process.env.NODE_ENV === 'production' ? undefined : err.stack
  });
};
