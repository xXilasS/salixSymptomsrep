const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getDashboardAnalytics,
  getPredictiveInsights,
  getPerformanceScoring
} = require('../controllers/analytics.controller');

// Real analytics data now comes from database via controllers





// GET /api/analytics/dashboard - Real analytics dashboard data from database
router.get('/dashboard', getDashboardAnalytics);

// GET /api/analytics/insights - Real predictive insights from database
router.get('/insights', getPredictiveInsights);

// GET /api/analytics/performance - Real performance scoring from database
router.get('/performance', getPerformanceScoring);

module.exports = router;
