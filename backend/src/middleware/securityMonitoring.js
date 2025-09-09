/**
 * ADVANCED SECURITY MONITORING
 * Real-time threat detection and response system
 */

const { logSecurityEvent } = require('../utils/logger');

/**
 * Suspicious activity patterns - DEVELOPMENT MODE (Less aggressive)
 */
const suspiciousPatterns = {
  // SQL injection attempts - More specific patterns
  sqlInjection: [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b).*(\b(FROM|WHERE|INTO|VALUES)\b)/i,
    /(\'.*\bOR\b.*\'|\".*\bOR\b.*\")/i,
    /(;.*--)|(\/\*.*\*\/.*\bUNION\b)/i
  ],

  // XSS attempts - Only obvious XSS patterns
  xss: [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /javascript:\s*[^;]+/i,
    /on(load|error|click|mouseover)\s*=\s*[^>]+/i,
    /<iframe[^>]*src\s*=\s*[^>]*>/i
  ],

  // Path traversal attempts - Only clear traversal patterns
  pathTraversal: [
    /\.\.\/.*\.\.\/.*\.\.\//,
    /%2e%2e%2f.*%2e%2e%2f/i,
    /\.\.\\.*\.\.\\.*\.\.\\/
  ],

  // Command injection attempts - Only obvious injection patterns
  commandInjection: [
    /;\s*(rm|cat|ls|ps|kill|chmod|chown|wget|curl)\s+/i,
    /\|\s*(nc|netcat|ping|nslookup|dig)\s+/i,
    /`[^`]*\b(rm|cat|ls|ps|kill)\b[^`]*`/i
  ],

  // LDAP injection attempts - Only clear LDAP injection patterns
  ldapInjection: [
    /\(\|\([^)]*\)\)/,
    /\(\&\([^)]*\)\)/,
    /\x00|\x0A|\x0D/
  ]
};

/**
 * Rate limiting tracking
 */
const requestTracking = new Map();
const suspiciousIPs = new Set();

/**
 * Advanced threat detection middleware - DEVELOPMENT MODE
 */
const threatDetection = (req, res, next) => {
  const clientIP = req.ip || req.connection.remoteAddress;
  const userAgent = req.get('User-Agent') || '';

  // Skip threat detection for safe paths in development
  const safePaths = ['/api/health', '/api/auth/me', '/api/notifications', '/api/dashboard'];
  if (safePaths.some(path => req.path.startsWith(path))) {
    return next();
  }

  // Only check body and query for threats (exclude headers to reduce false positives)
  const requestData = JSON.stringify({
    body: req.body,
    query: req.query,
    params: req.params
  });

  // Check for suspicious patterns
  const threats = [];

  for (const [threatType, patterns] of Object.entries(suspiciousPatterns)) {
    for (const pattern of patterns) {
      if (pattern.test(requestData)) {
        threats.push(threatType);
        break;
      }
    }
  }

  // Log threats if found (but be less aggressive)
  if (threats.length > 0) {
    logSecurityEvent('Threat detected', {
      threats,
      ip: clientIP,
      userAgent,
      path: req.path,
      method: req.method,
      query: req.query,
      severity: threats.length >= 3 ? 'high' : 'medium'
    });

    // Add IP to suspicious list only for high severity
    if (threats.length >= 3) {
      suspiciousIPs.add(clientIP);
    }

    // Only block request if 3+ threat types detected (very suspicious)
    if (threats.length >= 3) {
      return res.status(403).json({
        error: 'Request blocked due to security policy',
        code: 'SECURITY_VIOLATION'
      });
    }
  }

  // Track request frequency per IP
  const now = Date.now();
  const ipKey = clientIP;
  
  if (!requestTracking.has(ipKey)) {
    requestTracking.set(ipKey, []);
  }
  
  const requests = requestTracking.get(ipKey);
  requests.push(now);
  
  // Keep only requests from last 5 minutes
  const fiveMinutesAgo = now - (5 * 60 * 1000);
  const recentRequests = requests.filter(time => time > fiveMinutesAgo);
  requestTracking.set(ipKey, recentRequests);
  
  // Check for suspicious request patterns
  if (recentRequests.length > 50) {
    logSecurityEvent('Suspicious request frequency', {
      ip: clientIP,
      requestCount: recentRequests.length,
      timeWindow: '5 minutes',
      userAgent,
      severity: 'medium'
    });
    
    suspiciousIPs.add(clientIP);
  }

  // Check for bot-like behavior
  if (isBotLike(userAgent, req)) {
    logSecurityEvent('Bot-like behavior detected', {
      ip: clientIP,
      userAgent,
      path: req.path,
      method: req.method,
      severity: 'low'
    });
  }

  next();
};

/**
 * Detect bot-like behavior
 */
const isBotLike = (userAgent, req) => {
  const botPatterns = [
    /bot/i,
    /crawler/i,
    /spider/i,
    /scraper/i,
    /curl/i,
    /wget/i,
    /python/i,
    /java/i,
    /go-http-client/i
  ];

  // Check user agent
  const isBot = botPatterns.some(pattern => pattern.test(userAgent));
  
  // Check for missing common headers
  const hasCommonHeaders = req.headers.accept && req.headers['accept-language'];
  
  // Check for suspicious request patterns
  const isSuspiciousPath = /\.(php|asp|jsp|cgi)$/i.test(req.path);
  
  return isBot || !hasCommonHeaders || isSuspiciousPath;
};

/**
 * Honeypot middleware - creates fake endpoints to catch attackers
 */
const honeypot = (req, res, next) => {
  const honeypotPaths = [
    '/admin',
    '/wp-admin',
    '/phpmyadmin',
    '/administrator',
    '/.env',
    '/config.php',
    '/wp-config.php',
    '/database.php'
  ];

  if (honeypotPaths.includes(req.path)) {
    logSecurityEvent('Honeypot triggered', {
      ip: req.ip,
      path: req.path,
      method: req.method,
      userAgent: req.get('User-Agent'),
      severity: 'high'
    });

    // Add to suspicious IPs
    suspiciousIPs.add(req.ip);

    // Return fake response to waste attacker's time
    return res.status(404).json({
      error: 'Not found'
    });
  }

  next();
};

/**
 * Geolocation-based security
 */
const geolocationSecurity = (req, res, next) => {
  const blockedCountries = process.env.BLOCKED_COUNTRIES?.split(',') || [];
  const country = req.headers['cf-ipcountry'] || req.headers['x-country-code'];

  if (country && blockedCountries.includes(country.toUpperCase())) {
    logSecurityEvent('Request from blocked country', {
      ip: req.ip,
      country,
      path: req.path,
      method: req.method,
      severity: 'medium'
    });

    return res.status(403).json({
      error: 'Access denied from your location',
      code: 'GEO_BLOCKED'
    });
  }

  next();
};

/**
 * Advanced authentication monitoring
 */
const authenticationMonitoring = (req, res, next) => {
  // Monitor failed login attempts
  const originalSend = res.send;
  
  res.send = function(data) {
    if (req.path.includes('/auth/login') && res.statusCode === 401) {
      logSecurityEvent('Failed login attempt', {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        email: req.body?.email,
        timestamp: new Date().toISOString(),
        severity: 'medium'
      });
    }

    // Check for multiple failed attempts
    if (req.path.includes('/auth/login') && res.statusCode === 401) {
      const ipKey = `failed_login_${req.ip}`;
      const attempts = requestTracking.get(ipKey) || [];
      attempts.push(Date.now());
      
      // Keep only attempts from last hour
      const oneHourAgo = Date.now() - (60 * 60 * 1000);
      const recentAttempts = attempts.filter(time => time > oneHourAgo);
      requestTracking.set(ipKey, recentAttempts);
      
      if (recentAttempts.length >= 5) {
        logSecurityEvent('Multiple failed login attempts', {
          ip: req.ip,
          attempts: recentAttempts.length,
          timeWindow: '1 hour',
          severity: 'high'
        });
        
        suspiciousIPs.add(req.ip);
      }
    }

    originalSend.call(this, data);
  };

  next();
};

/**
 * Security metrics collection
 */
const collectSecurityMetrics = () => {
  return {
    suspiciousIPs: Array.from(suspiciousIPs),
    activeConnections: requestTracking.size,
    timestamp: new Date().toISOString()
  };
};

/**
 * Clean up old tracking data
 */
const cleanupTracking = () => {
  const oneHourAgo = Date.now() - (60 * 60 * 1000);
  
  for (const [key, requests] of requestTracking.entries()) {
    const recentRequests = requests.filter(time => time > oneHourAgo);
    
    if (recentRequests.length === 0) {
      requestTracking.delete(key);
    } else {
      requestTracking.set(key, recentRequests);
    }
  }
};

// Clean up tracking data every 10 minutes
setInterval(cleanupTracking, 10 * 60 * 1000);

/**
 * Main security monitoring middleware
 * Combines all security checks
 */
const securityMonitoring = (req, res, next) => {
  // Skip security monitoring in test environment
  if (process.env.NODE_ENV === 'test' || process.env.DISABLE_SECURITY_MONITORING === 'true') {
    return next();
  }

  // Run threat detection
  threatDetection(req, res, (err) => {
    if (err) return next(err);

    // Run honeypot check
    honeypot(req, res, (err) => {
      if (err) return next(err);

      // Continue to next middleware
      next();
    });
  });
};

module.exports = {
  securityMonitoring,
  threatDetection,
  honeypot,
  geolocationSecurity,
  authenticationMonitoring,
  collectSecurityMetrics,
  suspiciousIPs
};