const express = require('express');
const {
  getRoles,
  createRole,
  updateRole,
  deleteRole,
  getRoleHierarchy,
  assignRole,
  getUserPermissions,
  checkPermission,
  getRolePermissions,
  initializeDefaultRoles,
  getAvailableResources
} = require('../controllers/rbac.controller');
const { protect } = require('../middleware/auth');
const { permissions } = require('../middleware/rbac.middleware');

const router = express.Router();

// All routes require authentication
router.use(protect);

// Role management routes
router.get('/roles', permissions.viewRoles, getRoles);
router.post('/roles', permissions.createRoles, createRole);
router.put('/roles/:roleId', permissions.manageRoles, updateRole);
router.delete('/roles/:roleId', permissions.deleteRoles, deleteRole);

// Role hierarchy and structure
router.get('/hierarchy', permissions.viewRoles, getRoleHierarchy);
router.get('/resources', permissions.viewRoles, getAvailableResources);

// Role assignment
router.post('/assign-role', permissions.manageUsers, assignRole);

// Permission checking
router.get('/user-permissions/:userId', getUserPermissions);
router.post('/check-permission', checkPermission);
router.get('/roles/:roleId/permissions', permissions.viewRoles, getRolePermissions);

// System administration
router.post('/initialize-defaults', permissions.superAdmin, initializeDefaultRoles);

module.exports = router;
