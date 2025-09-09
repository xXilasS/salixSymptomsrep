/**
 * 🛡️ Enterprise Security Configuration
 * Graduated security levels based on deployment readiness
 */

const securityLevels = {
  // Level 1: Basic Security (Initial Deployment)
  basic: {
    helmet: {
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: false,
      crossOriginResourcePolicy: false,
      referrerPolicy: { policy: "no-referrer-when-downgrade" }
    },
    threatDetection: false,
    honeypot: false,
    geolocation: false,
    rateLimit: {
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 1000 // Very permissive initially
    }
  },

  // Level 2: Intermediate Security (After Initial Testing)
  intermediate: {
    helmet: {
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", "data:", "https:"],
          connectSrc: ["'self'"]
        }
      },
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
      crossOriginResourcePolicy: { policy: "cross-origin" },
      referrerPolicy: { policy: "strict-origin-when-cross-origin" }
    },
    threatDetection: true,
    honeypot: false,
    geolocation: false,
    rateLimit: {
      windowMs: 15 * 60 * 1000,
      max: 500
    }
  },

  // Level 3: Maximum Security (Full Production)
  maximum: {
    helmet: {
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", "data:"],
          connectSrc: ["'self'"],
          fontSrc: ["'self'"],
          objectSrc: ["'none'"],
          mediaSrc: ["'self'"],
          frameSrc: ["'none'"]
        }
      },
      crossOriginEmbedderPolicy: { policy: "require-corp" },
      crossOriginOpenerPolicy: { policy: "same-origin" },
      crossOriginResourcePolicy: { policy: "same-origin" },
      referrerPolicy: { policy: "strict-origin-when-cross-origin" }
    },
    threatDetection: true,
    honeypot: true,
    geolocation: true,
    rateLimit: {
      windowMs: 15 * 60 * 1000,
      max: 100
    }
  }
};

/**
 * Get security configuration based on environment
 */
function getSecurityConfig() {
  const level = process.env.SECURITY_LEVEL || 'basic';
  
  console.log(`🛡️ Security Level: ${level.toUpperCase()}`);
  
  return securityLevels[level] || securityLevels.basic;
}

/**
 * CORS configuration with domain whitelist
 */
function getCorsConfig() {
  const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:5174', 
    'http://localhost:3000',
    process.env.FRONTEND_URL,
    process.env.RAILWAY_STATIC_URL,
    // Add your Railway domain here
    'https://salix-sop-system-production-c0b2.up.railway.app'
  ].filter(Boolean);

  return {
    origin: function(origin, callback) {
      // Allow requests with no origin (mobile apps, Postman, etc.)
      if (!origin) return callback(null, true);
      
      // Check if origin is in whitelist
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      
      // In development, allow all origins
      if (process.env.NODE_ENV !== 'production') {
        return callback(null, true);
      }
      
      // Block unauthorized origins in production
      callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    optionsSuccessStatus: 200
  };
}

module.exports = {
  getSecurityConfig,
  getCorsConfig,
  securityLevels
};
