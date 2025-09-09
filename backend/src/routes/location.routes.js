const express = require('express');
const {
  getLocations,
  getLocation,
  createLocation,
  updateLocation,
  deleteLocation,
  getLocationStats,
  getLocationSOPs,
  getLocationCompliance,
  getLocationTypes
} = require('../controllers/location.controller');
const { protect, authorize } = require('../middleware/auth');
const { validateObjectIdParam } = require('../middleware/validation');

const router = express.Router();

// Apply protection to all routes
router.use(protect);

// Public routes (all authenticated users)
router.get('/types', getLocationTypes);
router.get('/', getLocations);
router.get('/:id', validateObjectIdParam(), getLocation);
router.get('/:id/stats', validateObjectIdParam(), getLocationStats);
router.get('/:id/sops', validateObjectIdParam(), getLocationSOPs);

// Admin only routes
router.post('/', authorize('admin'), createLocation);
router.put('/:id', authorize('admin'), validateObjectIdParam(), updateLocation);
router.delete('/:id', authorize('admin'), validateObjectIdParam(), deleteLocation);

// Compliance routes (Admin/USDA only)
router.get('/:id/compliance', authorize('admin', 'usda'), validateObjectIdParam(), getLocationCompliance);

module.exports = router;
