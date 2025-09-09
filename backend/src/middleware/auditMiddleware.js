const auditService = require('../services/auditService');

/**
 * Middleware to audit requests
 */
const auditRequest = (resourceType) => {
  return async(req, res, next) => {
    // Store the original methods
    const originalJson = res.json;
    const originalSend = res.send;

    // Only track certain operations
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      return next();
    }

    // Determine action based on HTTP method
    let action;
    switch (req.method) {
    case 'POST':
      action = 'create';
      break;
    case 'PUT':
    case 'PATCH':
      action = 'update';
      break;
    case 'DELETE':
      action = 'delete';
      break;
    }

    // Skip if no matching action
    if (!action) {
      return next();
    }

    // Get resource ID from params or body
    const resourceId = req.params.id || (req.body && req.body._id);

    // For updates, get previous state
    let previousState = null;
    if (action === 'update' && resourceId && req.findResourceById) {
      try {
        previousState = await req.findResourceById(resourceId);
      } catch (err) {
        console.error('Error fetching previous state:', err);
      }
    }

    // Override response json method to capture result
    res.json = function(body) {
      // Log the action
      const userId = req.user ? req.user._id : null;

      if (userId) {
        auditService.logAction({
          userId,
          action,
          resourceType,
          resourceId: resourceId || (body.data && body.data._id),
          previousState,
          newState: body.data,
          ipAddress: req.ip,
          userAgent: req.get('user-agent'),
          tenant: req.user?.tenant || null,
          description: `${action} ${resourceType}`,
          status: 'success',
          complianceLevel: 'informational',
          usdaRelevant: resourceType === 'sop_submission'
        }).catch(err => {
          // Error handled silently to not disrupt main flow
        });
      }

      // Call the original method
      return originalJson.call(this, body);
    };

    // Also override send for cases where json isn't used
    res.send = function(body) {
      // Only handle JSON responses
      if (typeof body === 'string' && body.startsWith('{')) {
        try {
          const data = JSON.parse(body);
          const userId = req.user ? req.user._id : null;

          if (userId) {
            auditService.logAction({
              userId,
              action,
              resourceType,
              resourceId: resourceId || (data.data && data.data._id),
              previousState,
              newState: data.data,
              ipAddress: req.ip,
              userAgent: req.get('user-agent'),
              tenant: req.user?.tenant || null,
              description: `${action} ${resourceType}`,
              status: 'success',
              complianceLevel: 'informational',
              usdaRelevant: resourceType === 'sop_submission'
            }).catch(err => {
              // Error handled silently to not disrupt main flow
            });
          }
        } catch (e) {
          // Not JSON, ignore
        }
      }

      // Call the original method
      return originalSend.call(this, body);
    };

    next();
  };
};

/**
 * Middleware to audit login/logout events
 */
const auditAuth = (action) => {
  return (req, res, next) => {
    // Store the original methods
    const originalJson = res.json;
    const originalSend = res.send;

    // Override response json method
    res.json = function(body) {
      // Only audit successful auth operations
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const userId = req.user ? req.user._id : (body.data && body.data.user && body.data.user._id);

        if (userId) {
          auditService.logAction({
            userId,
            action,
            resourceType: 'user',
            resourceId: userId,
            ipAddress: req.ip,
            userAgent: req.get('user-agent'),
            tenant: req.user?.tenant || null,
            description: `User ${action}`,
            status: 'success',
            complianceLevel: 'medium',
            usdaRelevant: false
          }).catch(err => {
            // Error handled silently to not disrupt main flow
          });
        }
      }

      // Call the original method
      return originalJson.call(this, body);
    };

    // Also override send
    res.send = function(body) {
      // Only handle JSON responses
      if (typeof body === 'string' && body.startsWith('{')) {
        try {
          const data = JSON.parse(body);
          // Only audit successful auth operations
          if (res.statusCode >= 200 && res.statusCode < 300) {
            const userId = req.user ? req.user._id : (data.data && data.data.user && data.data.user._id);

            if (userId) {
              auditService.logAction({
                userId,
                action,
                resourceType: 'user',
                resourceId: userId,
                ipAddress: req.ip,
                userAgent: req.get('user-agent'),
                tenant: req.user?.tenant || null,
                description: `User ${action}`,
                status: 'success',
                complianceLevel: 'medium',
                usdaRelevant: false
              }).catch(err => {
                // Error handled silently to not disrupt main flow
              });
            }
          }
        } catch (e) {
          // Not JSON, ignore
        }
      }

      // Call the original method
      return originalSend.call(this, body);
    };

    next();
  };
};

module.exports = {
  auditRequest,
  auditAuth
};
