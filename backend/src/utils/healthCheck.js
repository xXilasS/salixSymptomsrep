const mongoose = require('mongoose');
const { logger, performanceLogger } = require('./logger');

// Health check status levels
const HealthStatus = {
  HEALTHY: 'healthy',
  DEGRADED: 'degraded',
  UNHEALTHY: 'unhealthy'
};

// Individual health checks
const healthChecks = {
  // Database connectivity check
  database: async() => {
    const timer = performanceLogger.startTimer('health_check_database');

    try {
      const state = mongoose.connection.readyState;
      const stateMap = {
        0: 'disconnected',
        1: 'connected',
        2: 'connecting',
        3: 'disconnecting'
      };

      if (state === 1) {
        // Test actual database operation
        await mongoose.connection.db.admin().ping();
        timer.end({ status: 'success' });

        return {
          status: HealthStatus.HEALTHY,
          message: 'Database connection is healthy',
          details: {
            state: stateMap[state],
            host: mongoose.connection.host,
            name: mongoose.connection.name
          }
        };
      } else {
        timer.end({ status: 'failed' });
        return {
          status: HealthStatus.UNHEALTHY,
          message: 'Database connection is not ready',
          details: {
            state: stateMap[state]
          }
        };
      }
    } catch (error) {
      timer.end({ status: 'error', error: error.message });
      return {
        status: HealthStatus.UNHEALTHY,
        message: 'Database health check failed',
        error: error.message
      };
    }
  },

  // Memory usage check
  memory: () => {
    const timer = performanceLogger.startTimer('health_check_memory');

    try {
      const memUsage = process.memoryUsage();
      const totalMemory = memUsage.heapTotal;
      const usedMemory = memUsage.heapUsed;
      const memoryUsagePercent = (usedMemory / totalMemory) * 100;

      let status = HealthStatus.HEALTHY;
      let message = 'Memory usage is normal';

      if (memoryUsagePercent > 90) {
        status = HealthStatus.UNHEALTHY;
        message = 'Memory usage is critically high';
      } else if (memoryUsagePercent > 75) {
        status = HealthStatus.DEGRADED;
        message = 'Memory usage is elevated';
      }

      timer.end({ status: 'success', memoryUsagePercent });

      return {
        status,
        message,
        details: {
          heapUsed: `${Math.round(usedMemory / 1024 / 1024)}MB`,
          heapTotal: `${Math.round(totalMemory / 1024 / 1024)}MB`,
          usagePercent: `${memoryUsagePercent.toFixed(2)}%`,
          external: `${Math.round(memUsage.external / 1024 / 1024)}MB`,
          rss: `${Math.round(memUsage.rss / 1024 / 1024)}MB`
        }
      };
    } catch (error) {
      timer.end({ status: 'error', error: error.message });
      return {
        status: HealthStatus.UNHEALTHY,
        message: 'Memory health check failed',
        error: error.message
      };
    }
  },

  // Disk space check (if applicable)
  diskSpace: async() => {
    const timer = performanceLogger.startTimer('health_check_disk');

    try {
      // For containerized environments, this might not be as relevant
      // but we can check if logs directory is writable
      const fs = require('fs').promises;
      const path = require('path');

      const logsDir = path.join(process.cwd(), 'logs');
      const testFile = path.join(logsDir, 'health-check-test.tmp');

      try {
        await fs.mkdir(logsDir, { recursive: true });
        await fs.writeFile(testFile, 'health check test');
        await fs.unlink(testFile);

        timer.end({ status: 'success' });
        return {
          status: HealthStatus.HEALTHY,
          message: 'Disk space is accessible',
          details: {
            logsDirectory: 'writable'
          }
        };
      } catch (diskError) {
        timer.end({ status: 'error', error: diskError.message });
        return {
          status: HealthStatus.DEGRADED,
          message: 'Disk space check failed',
          error: diskError.message
        };
      }
    } catch (error) {
      timer.end({ status: 'error', error: error.message });
      return {
        status: HealthStatus.UNHEALTHY,
        message: 'Disk space health check failed',
        error: error.message
      };
    }
  },

  // External dependencies check
  externalServices: async() => {
    const timer = performanceLogger.startTimer('health_check_external');

    try {
      const checks = [];

      // Check if we can resolve DNS
      const dns = require('dns').promises;
      try {
        await dns.lookup('google.com');
        checks.push({ service: 'DNS', status: 'healthy' });
      } catch (dnsError) {
        checks.push({ service: 'DNS', status: 'unhealthy', error: dnsError.message });
      }

      // Add more external service checks here as needed
      // For example: email service, payment gateway, etc.

      const unhealthyServices = checks.filter(check => check.status === 'unhealthy');

      let status = HealthStatus.HEALTHY;
      let message = 'All external services are healthy';

      if (unhealthyServices.length > 0) {
        status = HealthStatus.DEGRADED;
        message = `${unhealthyServices.length} external service(s) are unhealthy`;
      }

      timer.end({ status: 'success', unhealthyCount: unhealthyServices.length });

      return {
        status,
        message,
        details: {
          services: checks
        }
      };
    } catch (error) {
      timer.end({ status: 'error', error: error.message });
      return {
        status: HealthStatus.UNHEALTHY,
        message: 'External services health check failed',
        error: error.message
      };
    }
  }
};

// Comprehensive health check
const performHealthCheck = async() => {
  const startTime = Date.now();
  const results = {};

  logger.info('Starting health check');

  // Run all health checks in parallel
  const checkPromises = Object.entries(healthChecks).map(async([name, checkFn]) => {
    try {
      const result = await checkFn();
      results[name] = result;
    } catch (error) {
      results[name] = {
        status: HealthStatus.UNHEALTHY,
        message: `Health check failed: ${error.message}`,
        error: error.message
      };
    }
  });

  await Promise.all(checkPromises);

  // Determine overall health status
  const statuses = Object.values(results).map(result => result.status);
  let overallStatus = HealthStatus.HEALTHY;

  if (statuses.includes(HealthStatus.UNHEALTHY)) {
    overallStatus = HealthStatus.UNHEALTHY;
  } else if (statuses.includes(HealthStatus.DEGRADED)) {
    overallStatus = HealthStatus.DEGRADED;
  }

  const duration = Date.now() - startTime;

  const healthReport = {
    status: overallStatus,
    timestamp: new Date().toISOString(),
    duration: `${duration}ms`,
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    uptime: `${Math.floor(process.uptime())}s`,
    checks: results
  };

  logger.info('Health check completed', {
    status: overallStatus,
    duration: `${duration}ms`,
    checksCount: Object.keys(results).length
  });

  return healthReport;
};

// Express middleware for health check endpoint
const healthCheckMiddleware = async(req, res) => {
  try {
    const healthReport = await performHealthCheck();

    // Set appropriate HTTP status code
    let statusCode = 200;
    if (healthReport.status === HealthStatus.DEGRADED) {
      statusCode = 200; // Still operational
    } else if (healthReport.status === HealthStatus.UNHEALTHY) {
      statusCode = 503; // Service unavailable
    }

    res.status(statusCode).json({
      success: healthReport.status !== HealthStatus.UNHEALTHY,
      ...healthReport
    });
  } catch (error) {
    logger.error('Health check endpoint failed', { error: error.message });
    res.status(500).json({
      success: false,
      status: HealthStatus.UNHEALTHY,
      message: 'Health check failed',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
};

module.exports = {
  HealthStatus,
  healthChecks,
  performHealthCheck,
  healthCheckMiddleware
};
