/**
 * ADVANCED SECURITY MIDDLEWARE
 * Enterprise-grade security controls for 90+ security rating
 */

const slowDown = require('express-slow-down');
const hpp = require('hpp');
const { body, validationResult } = require('express-validator');
const { fileTypeFromBuffer } = require('file-type');
const { logSecurityEvent } = require('../utils/logger');

/**
 * Advanced rate limiting with progressive delays
 */
const createAdvancedRateLimit = () => {
  return slowDown({
    windowMs: 15 * 60 * 1000, // 15 minutes
    delayAfter: 5, // Allow 5 requests per windowMs without delay
    delayMs: (hits) => hits * 100, // Add 100ms delay per request after delayAfter
    maxDelayMs: 5000, // Maximum delay of 5 seconds
    skipSuccessfulRequests: true,
    skipFailedRequests: false,
    // Removed deprecated onLimitReached option for v7 compatibility
    message: {
      error: 'Too many requests, please slow down',
      retryAfter: '15 minutes'
    }
  });
};

/**
 * HTTP Parameter Pollution protection
 */
const parameterPollutionProtection = hpp({
  whitelist: ['tags', 'categories', 'filters'] // Allow arrays for these parameters
});

/**
 * Advanced Content Security Policy
 */
const advancedCSP = {
  directives: {
    defaultSrc: ["'self'"],
    styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
    fontSrc: ["'self'", "https://fonts.gstatic.com"],
    imgSrc: ["'self'", "data:", "https:"],
    scriptSrc: ["'self'"],
    objectSrc: ["'none'"],
    mediaSrc: ["'self'"],
    frameSrc: ["'none'"],
    connectSrc: ["'self'"],
    workerSrc: ["'none'"],
    manifestSrc: ["'self'"],
    formAction: ["'self'"],
    frameAncestors: ["'none'"],
    baseUri: ["'self'"],
    upgradeInsecureRequests: []
  },
  reportOnly: false
};

/**
 * File upload security validator
 */
const createFileUploadValidator = (options = {}) => {
  const {
    maxSize = 10 * 1024 * 1024, // 10MB default
    allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'],
    allowedExtensions = ['.jpg', '.jpeg', '.png', '.pdf']
  } = options;

  return async (req, res, next) => {
    try {
      if (!req.file && !req.files) {
        return next();
      }

      const files = req.files || [req.file];
      
      for (const file of files) {
        if (!file) continue;

        // Check file size
        if (file.size > maxSize) {
          logSecurityEvent('File upload size violation', {
            filename: file.originalname,
            size: file.size,
            maxSize,
            ip: req.ip
          });
          
          return res.status(413).json({
            error: 'File too large',
            maxSize: `${maxSize / (1024 * 1024)}MB`
          });
        }

        // Check file type by content (not just extension)
        const fileType = await fileTypeFromBuffer(file.buffer);
        
        if (fileType && !allowedTypes.includes(fileType.mime)) {
          logSecurityEvent('File upload type violation', {
            filename: file.originalname,
            detectedType: fileType.mime,
            allowedTypes,
            ip: req.ip
          });
          
          return res.status(415).json({
            error: 'File type not allowed',
            allowedTypes
          });
        }

        // Check file extension
        const extension = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
        if (!allowedExtensions.includes(extension)) {
          logSecurityEvent('File upload extension violation', {
            filename: file.originalname,
            extension,
            allowedExtensions,
            ip: req.ip
          });
          
          return res.status(415).json({
            error: 'File extension not allowed',
            allowedExtensions
          });
        }

        // Check for malicious filenames
        if (file.originalname.includes('..') || file.originalname.includes('/') || file.originalname.includes('\\')) {
          logSecurityEvent('Malicious filename detected', {
            filename: file.originalname,
            ip: req.ip
          });
          
          return res.status(400).json({
            error: 'Invalid filename'
          });
        }
      }

      next();
    } catch (error) {
      logSecurityEvent('File upload validation error', {
        error: error.message,
        ip: req.ip
      });
      
      res.status(500).json({
        error: 'File validation failed'
      });
    }
  };
};

/**
 * Advanced input validation middleware
 */
const createInputValidator = (validationRules) => {
  return [
    ...validationRules,
    (req, res, next) => {
      const errors = validationResult(req);
      
      if (!errors.isEmpty()) {
        logSecurityEvent('Input validation failed', {
          errors: errors.array(),
          path: req.path,
          method: req.method,
          ip: req.ip,
          body: req.body
        });
        
        return res.status(400).json({
          error: 'Validation failed',
          details: errors.array()
        });
      }
      
      next();
    }
  ];
};

/**
 * Common validation rules
 */
const validationRules = {
  email: body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email required'),
    
  password: body('password')
    .isLength({ min: 8, max: 128 })
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must be 8-128 characters with uppercase, lowercase, number, and special character'),
    
  username: body('username')
    .isLength({ min: 3, max: 30 })
    .matches(/^[a-zA-Z0-9_-]+$/)
    .withMessage('Username must be 3-30 characters, alphanumeric with _ or -'),
    
  id: body('id')
    .isMongoId()
    .withMessage('Valid ID required'),
    
  text: (field, options = {}) => body(field)
    .isLength({ min: options.min || 1, max: options.max || 1000 })
    .trim()
    .escape()
    .withMessage(`${field} must be ${options.min || 1}-${options.max || 1000} characters`),
    
  number: (field, options = {}) => body(field)
    .isNumeric()
    .isFloat({ min: options.min, max: options.max })
    .withMessage(`${field} must be a valid number`),
    
  boolean: (field) => body(field)
    .isBoolean()
    .withMessage(`${field} must be true or false`),
    
  array: (field, options = {}) => body(field)
    .isArray({ min: options.min, max: options.max })
    .withMessage(`${field} must be an array`),
    
  url: (field) => body(field)
    .isURL()
    .withMessage(`${field} must be a valid URL`),
    
  date: (field) => body(field)
    .isISO8601()
    .toDate()
    .withMessage(`${field} must be a valid date`)
};

/**
 * Request sanitization middleware
 */
const sanitizeRequest = (req, res, next) => {
  // Remove null bytes
  const sanitizeString = (str) => {
    if (typeof str === 'string') {
      return str.replace(/\0/g, '');
    }
    return str;
  };

  const sanitizeObject = (obj) => {
    if (obj && typeof obj === 'object') {
      for (const key in obj) {
        if (typeof obj[key] === 'string') {
          obj[key] = sanitizeString(obj[key]);
        } else if (typeof obj[key] === 'object') {
          sanitizeObject(obj[key]);
        }
      }
    }
  };

  sanitizeObject(req.body);
  sanitizeObject(req.query);
  sanitizeObject(req.params);

  next();
};

/**
 * Security headers middleware
 */
const securityHeaders = (req, res, next) => {
  // Additional security headers beyond Helmet
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  
  next();
};

/**
 * API key validation middleware
 */
const validateAPIKey = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  
  if (process.env.API_KEY_REQUIRED === 'true') {
    if (!apiKey || apiKey !== process.env.API_KEY) {
      logSecurityEvent('Invalid API key attempt', {
        providedKey: apiKey ? 'provided' : 'missing',
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });
      
      return res.status(401).json({
        error: 'Valid API key required'
      });
    }
  }
  
  next();
};

/**
 * Request timing attack protection
 */
const timingAttackProtection = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    
    // Log suspiciously fast responses (potential timing attacks)
    if (duration < 10 && req.method === 'POST') {
      logSecurityEvent('Suspiciously fast response', {
        duration,
        path: req.path,
        method: req.method,
        ip: req.ip
      });
    }
  });
  
  next();
};

module.exports = {
  createAdvancedRateLimit,
  parameterPollutionProtection,
  advancedCSP,
  createFileUploadValidator,
  createInputValidator,
  validationRules,
  sanitizeRequest,
  securityHeaders,
  validateAPIKey,
  timingAttackProtection
};