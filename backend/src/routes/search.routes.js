const express = require('express');
const {
  searchSOPs,
  quickSearch,
  getSearchFacets,
  saveSearch,
  getSearchSuggestions,
  searchAnalytics,
  exportSearchResults
} = require('../controllers/search.controller');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Apply protection to all routes
router.use(protect);

// Add request timing middleware
router.use((req, res, next) => {
  req.startTime = Date.now();
  next();
});

// Basic search routes
router.post('/sops', searchSOPs);
router.get('/quick', quickSearch);
router.get('/facets', getSearchFacets);
router.get('/suggestions', getSearchSuggestions);

// Saved searches
router.post('/save', saveSearch);

// Export functionality
router.post('/export', exportSearchResults);

// Analytics search (Admin only)
router.post('/analytics', authorize('admin'), searchAnalytics);

module.exports = router;
