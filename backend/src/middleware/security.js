const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { logSecurityEvent } = require('../utils/logger');

// Enhanced Content Security Policy
const cspConfig = {
  directives: {
    defaultSrc: ['\'self\''],
    styleSrc: [
      '\'self\'',
      '\'unsafe-inline\'', // Required for some UI frameworks. Consider refactoring to avoid inline styles for stricter CSP.
      'https://fonts.googleapis.com',
      'https://cdnjs.cloudflare.com'
    ],
    fontSrc: [
      '\'self\'',
      'https://fonts.gstatic.com',
      'https://cdnjs.cloudflare.com'
    ],
    imgSrc: [
      '\'self\'',
      'data:',
      'https:',
      'blob:'
    ],
    scriptSrc: [
      '\'self\'',
      process.env.NODE_ENV === 'development' ? '\'unsafe-eval\'' : null
    ].filter(Boolean),
    connectSrc: [
      '\'self\'',
      process.env.NODE_ENV === 'development' ? 'ws://localhost:*' : null,
      process.env.NODE_ENV === 'development' ? 'http://localhost:*' : null
    ].filter(Boolean),
    objectSrc: ['\'none\''],
    mediaSrc: ['\'self\''],
    frameSrc: ['\'none\''],
    baseUri: ['\'self\''],
    formAction: ['\'self\'']
  },
  reportOnly: process.env.NODE_ENV === 'development'
};

// Enhanced Helmet configuration
const helmetConfig = {
  contentSecurityPolicy: cspConfig,
  crossOriginEmbedderPolicy: false, // May interfere with some integrations
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  dnsPrefetchControl: true,
  frameguard: { action: 'deny' },
  hidePoweredBy: true,
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true
  },
  ieNoOpen: true,
  noSniff: true,
  originAgentCluster: true,
  permittedCrossDomainPolicies: false,
  referrerPolicy: { policy: 'no-referrer' },
  xssFilter: true
};

// Role-based rate limiting
const createRateLimiter = (windowMs, maxRequests, message) => {
  return rateLimit({
    windowMs,
    max: (req) => {
      // Different limits based on user role
      if (!req.user) {
        return Math.floor(maxRequests * 0.5);
      } // Unauthenticated users get 50%

      switch (req.user.role) {
      case 'admin':
        return maxRequests * 5;
      case 'qa':
      case 'manager':
        return maxRequests * 2;
      case 'usda':
      case 'inspector':
        return maxRequests * 1.5;
      default:
        return maxRequests;
      }
    },
    message: {
      success: false,
      message: message || 'Too many requests from this IP, please try again later.',
      retryAfter: Math.ceil(windowMs / 1000)
    },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      logSecurityEvent('RATE_LIMIT_EXCEEDED', {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        userId: req.user?.id,
        endpoint: req.path
      });

      res.status(429).json({
        success: false,
        message: 'Too many requests from this IP, please try again later.',
        retryAfter: Math.ceil(windowMs / 1000)
      });
    }
  });
};

// Different rate limiters for different endpoints
const rateLimiters = {
  // General API rate limiting
  general: createRateLimiter(
    15 * 60 * 1000, // 15 minutes
    1000, // requests
    'Too many API requests'
  ),

  // Authentication endpoints (stricter)
  auth: createRateLimiter(
    15 * 60 * 1000, // 15 minutes
    10, // requests
    'Too many authentication attempts'
  ),

  // File upload endpoints
  upload: createRateLimiter(
    60 * 60 * 1000, // 1 hour
    50, // requests
    'Too many file upload requests'
  ),

  // Password reset (very strict)
  passwordReset: createRateLimiter(
    60 * 60 * 1000, // 1 hour
    3, // requests
    'Too many password reset attempts'
  )
};

// IP whitelist middleware
const ipWhitelist = (allowedIPs = []) => {
  return (req, res, next) => {
    if (allowedIPs.length === 0) {
      return next(); // No whitelist configured
    }

    const clientIP = req.ip || req.connection.remoteAddress;

    if (!allowedIPs.includes(clientIP)) {
      logSecurityEvent('IP_NOT_WHITELISTED', {
        ip: clientIP,
        userAgent: req.get('User-Agent'),
        endpoint: req.path
      });

      return res.status(403).json({
        success: false,
        message: 'Access denied from this IP address'
      });
    }

    next();
  };
};

// Suspicious activity detection
const suspiciousActivityDetection = (req, res, next) => {
  const userAgent = req.get('User-Agent') || '';
  const suspiciousPatterns = [
    /bot/i,
    /crawler/i,
    /spider/i,
    /scraper/i,
    /curl/i,
    /wget/i,
    /python/i,
    /php/i
  ];

  // Check for suspicious user agents
  if (suspiciousPatterns.some(pattern => pattern.test(userAgent))) {
    logSecurityEvent('SUSPICIOUS_USER_AGENT', {
      ip: req.ip,
      userAgent,
      endpoint: req.path
    });
  }

  // Check for SQL injection patterns in query parameters
  const queryString = JSON.stringify(req.query).toLowerCase();
  const sqlInjectionPatterns = [
    /union.*select/,
    /drop.*table/,
    /insert.*into/,
    /delete.*from/,
    /update.*set/,
    /'.*or.*'/,
    /--/,
    /\/\*/
  ];

  if (sqlInjectionPatterns.some(pattern => pattern.test(queryString))) {
    logSecurityEvent('POTENTIAL_SQL_INJECTION', {
      ip: req.ip,
      userAgent,
      query: req.query,
      endpoint: req.path
    });
  }

  next();
};

// Request size limiting
const requestSizeLimit = (maxSize = '10mb') => {
  return (req, res, next) => {
    const contentLength = parseInt(req.get('Content-Length') || '0');
    const maxSizeBytes = typeof maxSize === 'string'
      ? parseInt(maxSize) * 1024 * 1024
      : maxSize;

    if (contentLength > maxSizeBytes) {
      logSecurityEvent('REQUEST_SIZE_EXCEEDED', {
        ip: req.ip,
        contentLength,
        maxSize: maxSizeBytes,
        endpoint: req.path
      });

      return res.status(413).json({
        success: false,
        message: 'Request entity too large'
      });
    }

    next();
  };
};

// CORS configuration
const corsConfig = {
  origin: (origin, callback) => {
    const allowedOrigins = process.env.ALLOWED_ORIGINS
      ? process.env.ALLOWED_ORIGINS.split(',')
      : ['http://localhost:3000', 'http://localhost:5173'];

    // Allow requests with no origin (mobile apps, etc.)
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      logSecurityEvent('CORS_VIOLATION', {
        origin,
        allowedOrigins
      });
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'X-Correlation-ID',
    'X-Tenant-ID'
  ]
};

module.exports = {
  helmetConfig,
  rateLimiters,
  ipWhitelist,
  suspiciousActivityDetection,
  requestSizeLimit,
  corsConfig,
  helmet: () => helmet(helmetConfig)
};
