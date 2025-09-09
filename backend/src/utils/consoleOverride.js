/**
 * PRODUCTION CONSOLE OVERRIDE
 * Automatically redirects console.log to winston logger in production
 * Maintains development experience while securing production logs
 */

const { logger } = require('./logger');

/**
 * Override console methods to use winston in production
 * This allows existing console.log statements to work securely
 */
function setupConsoleOverride() {
  // Only override in production or when explicitly enabled
  if (process.env.NODE_ENV === 'production' || process.env.ENABLE_CONSOLE_OVERRIDE === 'true') {
    
    // Store original console methods
    const originalConsole = {
      log: console.log,
      error: console.error,
      warn: console.warn,
      info: console.info,
      debug: console.debug
    };

    // Override console.log to use winston info level
    console.log = (...args) => {
      const message = args.map(arg => 
        typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
      ).join(' ');
      
      logger.info(message, { source: 'console.log' });
    };

    // Override console.error to use winston error level
    console.error = (...args) => {
      const message = args.map(arg => 
        typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
      ).join(' ');
      
      logger.error(message, { source: 'console.error' });
    };

    // Override console.warn to use winston warn level
    console.warn = (...args) => {
      const message = args.map(arg => 
        typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
      ).join(' ');
      
      logger.warn(message, { source: 'console.warn' });
    };

    // Override console.info to use winston info level
    console.info = (...args) => {
      const message = args.map(arg => 
        typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
      ).join(' ');
      
      logger.info(message, { source: 'console.info' });
    };

    // Override console.debug to use winston debug level
    console.debug = (...args) => {
      const message = args.map(arg => 
        typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
      ).join(' ');
      
      logger.debug(message, { source: 'console.debug' });
    };

    // Log that console override is active
    logger.info('Console override activated - all console statements redirected to winston', {
      environment: process.env.NODE_ENV,
      timestamp: new Date().toISOString()
    });

    // Return function to restore original console (for testing)
    return () => {
      Object.assign(console, originalConsole);
      logger.info('Console override deactivated - original console restored');
    };
  }

  // In development, console works normally
  return null;
}

/**
 * Smart console wrapper that provides structured logging
 * Use this for new code instead of console.log
 */
const smartConsole = {
  /**
   * Log info message with context
   */
  info: (message, context = {}) => {
    if (process.env.NODE_ENV === 'production') {
      logger.info(message, context);
    } else {
      console.log(`ℹ️  ${message}`, context);
    }
  },

  /**
   * Log error message with context
   */
  error: (message, error = null, context = {}) => {
    const errorContext = {
      ...context,
      ...(error && {
        error: error.message,
        stack: error.stack
      })
    };

    if (process.env.NODE_ENV === 'production') {
      logger.error(message, errorContext);
    } else {
      console.error(`❌ ${message}`, errorContext);
    }
  },

  /**
   * Log warning message with context
   */
  warn: (message, context = {}) => {
    if (process.env.NODE_ENV === 'production') {
      logger.warn(message, context);
    } else {
      console.warn(`⚠️  ${message}`, context);
    }
  },

  /**
   * Log debug message with context
   */
  debug: (message, context = {}) => {
    if (process.env.NODE_ENV === 'production') {
      logger.debug(message, context);
    } else {
      console.log(`🐛 ${message}`, context);
    }
  },

  /**
   * Log success message with context
   */
  success: (message, context = {}) => {
    if (process.env.NODE_ENV === 'production') {
      logger.info(message, { ...context, level: 'success' });
    } else {
      console.log(`✅ ${message}`, context);
    }
  },

  /**
   * Log security event
   */
  security: (message, context = {}) => {
    const securityContext = {
      ...context,
      security: true,
      timestamp: new Date().toISOString()
    };

    if (process.env.NODE_ENV === 'production') {
      logger.warn(`SECURITY: ${message}`, securityContext);
    } else {
      console.warn(`🔒 SECURITY: ${message}`, securityContext);
    }
  },

  /**
   * Log business event
   */
  business: (message, context = {}) => {
    const businessContext = {
      ...context,
      business: true,
      timestamp: new Date().toISOString()
    };

    if (process.env.NODE_ENV === 'production') {
      logger.info(`BUSINESS: ${message}`, businessContext);
    } else {
      console.log(`💼 BUSINESS: ${message}`, businessContext);
    }
  },

  /**
   * Log performance metric
   */
  performance: (operation, duration, context = {}) => {
    const perfContext = {
      ...context,
      operation,
      duration: `${duration}ms`,
      performance: true
    };

    if (process.env.NODE_ENV === 'production') {
      logger.info(`PERFORMANCE: ${operation}`, perfContext);
    } else {
      console.log(`⚡ PERFORMANCE: ${operation} (${duration}ms)`, perfContext);
    }
  }
};

module.exports = {
  setupConsoleOverride,
  smartConsole
};