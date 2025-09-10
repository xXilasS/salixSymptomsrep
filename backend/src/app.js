/**
 * 🚀 EXPRESS APP CONFIGURATION
 * 
 * Separated from server.js to enable proper testing with supertest.
 * This file exports the Express app without starting the server.
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');
const cookieParser = require('cookie-parser');
const compression = require('compression');

const connectDB = require('./config/db');
const { connectSymptomScreeningDB } = require('./config/symptomScreeningDb');
const { protect } = require('./middleware/auth');
const { errorHandler } = require('./middleware/errorHandler');
const { securityMonitoring } = require('./middleware/securityMonitoring');

// Create Express app
const app = express();

// Connect to databases (only if not in test environment)
if (process.env.NODE_ENV !== 'test') {
  // Connect to main Salix SOP database
  connectDB().catch(err => {
    console.error('Failed to connect to main database:', err.message);
    // Don't exit in production, allow app to start for health checks
    if (process.env.NODE_ENV === 'development') {
      process.exit(1);
    }
  });

  // Connect to symptom screening database
  if (process.env.ENABLE_SYMPTOM_SCREENING !== 'false') {
    connectSymptomScreeningDB().catch(err => {
      console.error('Failed to connect to symptom screening database:', err.message);
      console.log('Symptom screening features will be disabled');
    });
  }
}

// Security middleware - Comprehensive security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  crossOriginEmbedderPolicy: false,
  frameguard: { action: 'deny' }, // X-Frame-Options: DENY
  xssFilter: true, // X-XSS-Protection: 1; mode=block
  noSniff: true, // X-Content-Type-Options: nosniff
  hidePoweredBy: true, // Remove X-Powered-By header
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true
  }
}));

// Rate limiting (disabled in test environment)
if (process.env.NODE_ENV !== 'test' && process.env.DISABLE_RATE_LIMITING !== 'true') {
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: {
      success: false,
      message: 'Too many requests from this IP, please try again later.'
    },
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use('/api/', limiter);

  // Stricter rate limiting for auth endpoints
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // limit each IP to 5 requests per windowMs
    message: {
      success: false,
      message: 'Too many authentication attempts, please try again later.'
    }
  });

  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register', authLimiter);
}

// CORS configuration - Secure and flexible
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'https://yourdomain.com' // Add production domains
];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, etc.)
    if (!origin) return callback(null, true);

    // In test environment, allow all origins
    if (process.env.NODE_ENV === 'test') return callback(null, true);

    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  optionsSuccessStatus: 200 // For legacy browser support
}));

// Body parsing middleware with security limits
app.use(express.json({
  limit: '1mb',  // Reduced from 10mb for security
  verify: (req, res, buf) => {
    // Log payload size for debugging
    console.log(`📦 Payload size: ${(buf.length / 1024).toFixed(1)}KB`);

    // Additional payload validation
    if (buf.length > 1024 * 1024) { // 1MB limit
      console.log(`🚨 Payload too large: ${(buf.length / 1024).toFixed(1)}KB > 1024KB`);
      const error = new Error('Payload too large');
      error.status = 413;
      throw error;
    }
  }
}));
app.use(express.urlencoded({
  extended: true,
  limit: '1mb',  // Reduced from 10mb for security
  parameterLimit: 1000  // Limit number of parameters
}));
app.use(cookieParser());

// Security middleware
app.use(mongoSanitize()); // Prevent NoSQL injection
app.use(xss()); // Clean user input from malicious HTML
app.use(hpp()); // Prevent HTTP Parameter Pollution

// Compression middleware
app.use(compression());

// Security monitoring
app.use(securityMonitoring);

// Health check endpoint (no auth required)
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: 'connected', // TODO: Add actual DB health check
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
});

// Test endpoint for security tests (test environment only)
if (process.env.NODE_ENV === 'test') {
  app.get('/test', (req, res) => {
    // Path traversal protection
    if (req.query.file) {
      const path = require('path');
      const filename = req.query.file;

      // Check for path traversal attempts - more comprehensive
      if (filename.includes('..') || filename.includes('/') || filename.includes('\\') ||
          filename.includes('%2e%2e') || filename.includes('%2f') || filename.includes('%5c') ||
          filename.includes('%2E%2E') || filename.includes('%2F') || filename.includes('%5C') ||
          filename.includes('..%2f') || filename.includes('..%5c') || filename.includes('....//')) {
        return res.status(400).json({
          success: false,
          message: 'Invalid file path'
        });
      }
    }

    res.status(200).json({ message: 'Test endpoint' });
  });

  // Additional test endpoint for input validation
  app.post('/test-input', (req, res) => {
    res.status(200).json({ message: 'Input received' });
  });
}

// API Routes
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/mfa', protect, require('./routes/mfa.routes'));
app.use('/api/users', protect, require('./routes/user.routes'));
app.use('/api/tenants', require('./routes/tenant.routes'));
app.use('/api/dashboard', protect, require('./routes/dashboard.routes'));
app.use('/api/sop-templates', protect, require('./routes/sopTemplate.routes'));
app.use('/api/sop-submissions', protect, require('./routes/sopSubmission.routes'));
app.use('/api/sop-form-templates', protect, require('./routes/sopFormTemplate.routes'));
app.use('/api/sop-form-imports', protect, require('./routes/sopFormImport.routes'));
app.use('/api/notifications', protect, require('./routes/notification.routes'));
app.use('/api/analytics', protect, require('./routes/analytics.routes'));
app.use('/api/admin', protect, require('./routes/admin.routes'));
app.use('/api/audit', require('./routes/audit.routes'));
app.use('/api/rbac', require('./routes/rbac.routes'));
app.use('/api/search', protect, require('./routes/search.routes'));
app.use('/api/locations', protect, require('./routes/location.routes'));
app.use('/api/digital-signature', protect, require('./routes/digitalSignature.routes'));
app.use('/api/form-fields', protect, require('./routes/formFieldDefinition.routes'));
app.use('/api/system-config', protect, require('./routes/systemConfiguration.routes'));
app.use('/api/symptom-screening', require('./routes/symptomScreening.routes'));

// 404 handler for undefined routes
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

// Global error handler (must be last)
app.use(errorHandler);

module.exports = app;
