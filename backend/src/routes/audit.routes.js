const express = require('express');
const router = express.Router();
const auditController = require('../controllers/audit.controller');
const authMiddleware = require('../middleware/auth');

// Only admins, QA managers and USDA inspectors can access audit logs
router.use(authMiddleware.protect);
router.use(authMiddleware.authorize(['admin', 'qa_manager', 'usda_inspector']));

// Get audit logs with filtering
router.get('/', auditController.getAuditLogs);

// Get specific audit log
router.get('/:id', auditController.getAuditLog);

module.exports = router;
