// Load environment variables first
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');

// 🛡️ EASY SECURITY PACKAGES - Set and Forget!
const helmet = require('helmet');           // Security headers
const rateLimit = require('express-rate-limit'); // Rate limiting
const morgan = require('morgan');           // Request logging

// 🔒 ADVANCED SECURITY MIDDLEWARE - Enterprise Grade!
const {
  createAdvancedRateLimit,
  parameterPollutionProtection,
  advancedCSP,
  sanitizeRequest,
  securityHeaders,
  timingAttackProtection
} = require('./src/middleware/advancedSecurity');

// 🛡️ SECURITY MONITORING - Real-time Threat Detection!
const {
  threatDetection,
  honeypot,
  geolocationSecurity,
  authenticationMonitoring
} = require('./src/middleware/securityMonitoring');

// 🔐 AUTHENTICATION MIDDLEWARE
const { protect } = require('./src/middleware/auth');

// Add polyfill for older Node.js versions (as fallback)
if (typeof ReadableStream === 'undefined') {
  global.ReadableStream = require('web-streams-polyfill').ReadableStream;
}

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '.env') });

// 🔒 SECURITY: Setup console override for production logging
const { setupConsoleOverride, smartConsole } = require('./src/utils/consoleOverride');
setupConsoleOverride();

console.log('🔧 Environment check:');
console.log('PORT:', process.env.PORT);
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('MONGODB_URI exists:', !!process.env.MONGODB_URI);
console.log('JWT_SECRET exists:', !!process.env.JWT_SECRET);
console.log('Current working directory:', process.cwd());
console.log('__dirname:', __dirname);

// Validate required environment variables in production
if (process.env.NODE_ENV === 'production') {
  const requiredEnvVars = ['MONGODB_URI', 'JWT_SECRET'];
  const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar]);

  if (missingEnvVars.length > 0) {
    console.error('❌ Missing required environment variables:', missingEnvVars);
    console.error('📝 Please check your Railway environment settings');
    process.exit(1);
  }
}

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
const corsOptions = {
  origin: function(origin, callback) {
    // Allow any origin in development
    if (process.env.NODE_ENV !== 'production') {
      return callback(null, true);
    }

    // In production, check against whitelist
    const allowedOrigins = [
      'http://localhost:5173',
      'http://localhost:5174',
      'http://localhost:3000',
      process.env.ALLOWED_ORIGINS?.split(',') || [],
      process.env.CORS_ORIGIN
    ].flat().filter(Boolean);

    // Check if origin is in the whitelist or if it's null (like Postman requests)
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  optionsSuccessStatus: 200
};

// Simple, permissive CORS for all devices including iPhone Safari
app.use(cors({
  origin: true, // Allow all origins
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'HEAD', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin', 'Cache-Control', 'X-File-Name'], // Allow specific headers
  exposedHeaders: '*', // Expose all headers
  maxAge: 86400,
  optionsSuccessStatus: 200
}));

// Simple mobile logging
app.use((req, res, next) => {
  const userAgent = req.get('User-Agent') || '';
  const isMobile = /Mobile|Android|iPhone|iPad/.test(userAgent);

  if (isMobile) {
    console.log(`📱 Mobile request: ${req.method} ${req.url} from ${userAgent.substring(0, 30)}...`);
  }

  next();
});
// 🛡️ ENTERPRISE SECURITY MIDDLEWARE - Maximum Protection!
console.log('🛡️ Adding enterprise security middleware...');

// 1. Advanced Security Headers with CSP (Production-friendly)
if (process.env.NODE_ENV === 'production') {
  app.use(helmet({
    contentSecurityPolicy: false, // Disable strict CSP for now
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: false,
    crossOriginResourcePolicy: false,
    referrerPolicy: { policy: "no-referrer-when-downgrade" }
  }));
} else {
  // Development mode - less restrictive CORS policies
  app.use(helmet({
    contentSecurityPolicy: false, // Disable CSP in dev
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: false,
    crossOriginResourcePolicy: false,
    referrerPolicy: { policy: "no-referrer-when-downgrade" }
  }));
}

// 2. Additional Security Headers
app.use(securityHeaders);

// 3. Request Sanitization (remove malicious input)
app.use(sanitizeRequest);

// 4. HTTP Parameter Pollution Protection
app.use(parameterPollutionProtection);

// 5. Timing Attack Protection
app.use(timingAttackProtection);

// 6. Security Monitoring & Threat Detection
if (true) { // Enable all security features
  app.use(honeypot); // Must be early to catch attacks
  app.use(threatDetection);
  app.use(geolocationSecurity);
  app.use(authenticationMonitoring);
  console.log('🛡️ Advanced threat detection enabled');
} else {
  console.log('🔧 Advanced threat detection disabled');
}

// 7. Basic Rate Limiting (prevents spam/DOS attacks)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.'
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});
app.use('/api/', limiter);

// 8. Advanced Rate Limiting with Progressive Delays
app.use('/api/', createAdvancedRateLimit());

// 9. Request Logging (see who's accessing your API)
app.use(morgan('combined')); // Logs all requests

console.log('✅ Enterprise security middleware active!');

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static files handling - serve built frontend in production
if (process.env.NODE_ENV === 'production') {
  console.log('🏭 Production mode: Serving built frontend files');
  app.use(express.static(path.join(__dirname, '../frontend/dist')));
} else {
  console.log('🔧 Development mode: Frontend served by Vite, backend serves API only');
}

// Database connection
const connectDB = async () => {
  try {
    console.log('🔗 Connecting to MongoDB...');
    console.log('📍 MongoDB URI:', process.env.MONGODB_URI ? 'Atlas URI found' : 'No URI found, using localhost');
    console.log('📍 URI starts with:', process.env.MONGODB_URI?.substring(0, 30) + '...');

    // Clean the MongoDB URI to remove deprecated parameters
    let mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/albion-sop-system';

    // Remove deprecated parameters from the URI if they exist
    mongoUri = mongoUri
      .replace(/[&?]useNewUrlParser=true/g, '')
      .replace(/[&?]useUnifiedTopology=true/g, '')
      .replace(/[&?]bufferCommands=false/g, '')
      .replace(/[&?]bufferMaxEntries=\d+/g, '')
      .replace(/[&?]bufferMaxEntries=true/g, '')
      .replace(/[&?]bufferMaxEntries=false/g, '');

    console.log('🧹 Cleaned MongoDB URI of deprecated parameters');

    const mongoOptions = {
      serverSelectionTimeoutMS: 30000, // 30 seconds
      socketTimeoutMS: 45000, // 45 seconds
      connectTimeoutMS: 30000, // 30 seconds
      family: 4, // Use IPv4, skip trying IPv6
      retryWrites: true,
      w: 'majority'
    };

    await mongoose.connect(mongoUri, mongoOptions);
    console.log('✅ MongoDB connected successfully');

    // Confirm Atlas connection with railway-user
    if (mongoUri.includes('railway-user')) {
      console.log('✅ Connected to Atlas cluster as railway-user');
      console.log('🏢 Database:', mongoose.connection.name || 'default');
      console.log('🌐 Cluster:', mongoUri.includes('salix-production') ? 'salix-production' : 'unknown');
    }
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    console.log('⚠️  Server will continue running without database connection');
    // Don't exit - let server run without DB for now
  }
};

// Connect to database
connectDB();

// Import routes
const authRoutes = require('./src/routes/auth.routes');
const userRoutes = require('./src/routes/user.routes');
const sopTemplateRoutes = require('./src/routes/sopTemplate.routes');
const sopSubmissionRoutes = require('./src/routes/sopSubmission.routes');
const sopFormTemplateRoutes = require('./src/routes/sopFormTemplate.routes');
const sopFormImportRoutes = require('./src/routes/sopFormImport.routes');
const dashboardRoutes = require('./src/routes/dashboard.routes');
const reportsRoutes = require('./src/routes/reports.routes');
const notificationRoutes = require('./src/routes/notification.routes');
const pdfRoutes = require('./src/routes/pdf.routes');
const searchRoutes = require('./src/routes/search.routes');
const locationRoutes = require('./src/routes/location.routes');
const digitalSignatureRoutes = require('./src/routes/digitalSignature.routes');
const aiAnalyticsRoutes = require('./src/routes/aiAnalytics.routes');
const analyticsRoutes = require('./src/routes/analytics.routes');
const adminRoutes = require('./src/routes/admin.routes');
const auditRoutes = require('./src/routes/audit.routes');
const tenantRoutes = require('./src/routes/tenant.routes');
const mfaRoutes = require('./src/routes/mfa.routes');
const rbacRoutes = require('./src/routes/rbac.routes');

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', protect, userRoutes);
app.use('/api/tenant', tenantRoutes);
app.use('/api/sop-templates', protect, sopTemplateRoutes);
app.use('/api/sop-submissions', protect, sopSubmissionRoutes);
app.use('/api/sop-form-templates', protect, sopFormTemplateRoutes);
app.use('/api/sop-form-imports', protect, sopFormImportRoutes);
app.use('/api/dashboard', protect, dashboardRoutes);
app.use('/api/reports', protect, reportsRoutes);
app.use('/api/notifications', protect, notificationRoutes);
app.use('/api/pdf', protect, pdfRoutes);
app.use('/api/search', protect, searchRoutes);
app.use('/api/locations', protect, locationRoutes);
app.use('/api/digital-signatures', protect, digitalSignatureRoutes);
app.use('/api/ai-analytics', protect, aiAnalyticsRoutes);
app.use('/api/analytics', protect, analyticsRoutes);
app.use('/api/admin', protect, adminRoutes);
app.use('/api/audit', auditRoutes);
// Security-sensitive routes with enhanced rate limiting
const { authRateLimit, mfaRateLimit } = require('./src/middleware/security.middleware');
app.use('/api/mfa', mfaRateLimit, mfaRoutes);
app.use('/api/rbac', authRateLimit, rbacRoutes);

// Health check endpoints (for deployment platforms)
const healthCheck = (req, res) => {
  const health = {
    status: 'OK',
    message: 'Salix SOP (SSOP) - Advanced SOP Documentation System API',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    memory: process.memoryUsage()
  };

  try {
    res.status(200).json(health);
  } catch (error) {
    health.status = 'ERROR';
    health.error = error.message;
    res.status(503).json(health);
  }
};

// Root route removed - let static files handle it
// The React app will be served from the static middleware above

app.get('/health', healthCheck);
app.get('/api/health', healthCheck);

// Mobile-specific endpoints that bypass CORS issues
app.get('/mobile/health', (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Content-Type', 'application/json');

  res.status(200).json({
    status: 'OK',
    message: 'Salix SOP Mobile API',
    timestamp: new Date().toISOString(),
    mobile: true,
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// Debug endpoint to check users in Railway database
app.get('/debug/users', async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json');

  try {
    const User = require('./src/models/User');
    const users = await User.find({}, 'email role name').limit(10);

    res.status(200).json({
      success: true,
      count: users.length,
      users: users,
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
    });
  }
});

// Create admin user endpoint for Railway database
app.post('/debug/create-admin', async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json');

  try {
    const User = require('./src/models/User');

    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: 'admin@salix.com' });
    if (existingAdmin) {
      return res.status(200).json({
        success: true,
        message: 'Admin user already exists',
        user: {
          email: existingAdmin.email,
          role: existingAdmin.role,
          name: existingAdmin.name
        }
      });
    }

    // Create admin user
    const adminUser = await User.create({
      name: 'Admin User',
      email: 'admin@salix.com',
      password: 'admin123456',
      role: 'admin'
    });

    res.status(201).json({
      success: true,
      message: 'Admin user created successfully',
      user: {
        email: adminUser.email,
        role: adminUser.role,
        name: adminUser.name
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
    });
  }
});

app.post('/mobile/auth/login', async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Content-Type', 'application/json');

  console.log('📱 Mobile login attempt:', req.body);

  try {
    // Import auth controller
    const { login } = require('./src/controllers/auth.controller');
    await login(req, res);
  } catch (error) {
    console.error('📱 Mobile login error:', error);
    res.status(500).json({
      success: false,
      message: 'Mobile login failed',
      error: error.message
    });
  }
});

app.options('/mobile/*', (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.status(200).end();
});

// Missing API endpoints - temporary mock responses
app.get('/api/conversations', (req, res) => {
  res.json({
    success: true,
    data: []
  });
});

app.get('/api/conversations/team-members', (req, res) => {
  res.json({
    success: true,
    data: []
  });
});

// Messages endpoint
app.get('/api/messages', (req, res) => {
  res.json({
    success: true,
    data: [],
    message: 'Messages endpoint available'
  });
});

// Tenant config endpoint with proper path
app.get('/api/tenants/:subdomain/config', (req, res) => {
  res.json({
    success: true,
    data: {
      _id: 'default-tenant-id',
      name: 'Salix SOP System',
      displayName: 'Salix SOP',
      subdomain: req.params.subdomain || 'default',
      isDefault: true,
      isActive: true,
      branding: {
        primaryColor: '#059669',
        secondaryColor: '#6b7280',
        logoUrl: '/assets/salix-logo.png'
      }
    },
    message: 'Tenant configuration retrieved'
  });
});

// Removed - now handled by notification routes

app.get('/api/sop-submissions/needs-correction/:userId', (req, res) => {
  res.json({
    success: true,
    data: []
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      errors: Object.values(err.errors).map(e => e.message)
    });
  }

  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expired'
    });
  }

  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error'
  });
});

// Handle frontend routes
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    if (process.env.NODE_ENV === 'production') {
      // In production, serve the React app for all non-API routes
      res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
    } else {
      // In development, frontend routes are handled by Vite dev server
      res.status(404).json({
        success: false,
        message: 'This is the API server. Frontend is served by Vite on http://localhost:5173',
        hint: 'Access the application at http://localhost:5173'
      });
    }
  } else {
    res.status(404).json({
      success: false,
      message: 'API route not found'
    });
  }
});

// Start server with graceful error handling
const server = app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  console.log(`📚 API Base URL: http://localhost:${PORT}/api`);
});

// Handle port-in-use errors gracefully
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PORT} is already in use!`);
    console.error(`💡 To fix this, run: lsof -ti:${PORT} | xargs kill -9`);
    console.error(`🔄 Or set a different PORT in your .env file`);
    process.exit(1);
  } else {
    console.error('❌ Server error:', err);
    process.exit(1);
  }
});

// Graceful shutdown handling (modern best practice since Node.js 8+)
process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM received, shutting down gracefully...');
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('🛑 SIGINT received, shutting down gracefully...');
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});

module.exports = app;
