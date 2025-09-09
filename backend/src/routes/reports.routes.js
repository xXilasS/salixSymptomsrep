const express = require('express');
const {
  getDailyReport,
  getWeeklyReport,
  getMonthlyReport,
  getQuarterlyReport,
  getYearlyReport
} = require('../controllers/reports.controller');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Apply protection to all routes
router.use(protect);

// All reporting routes require admin or USDA access
router.use(authorize('admin', 'usda'));

/**
 * @route   GET /api/reports/daily
 * @desc    Get daily SOP report
 * @access  Private/Admin/USDA
 * @params  ?date=YYYY-MM-DD (optional, defaults to today)
 */
router.get('/daily', getDailyReport);

/**
 * @route   GET /api/reports/weekly
 * @desc    Get weekly SOP report
 * @access  Private/Admin/USDA
 * @params  ?week=1-53&year=YYYY (optional, defaults to current week)
 */
router.get('/weekly', getWeeklyReport);

/**
 * @route   GET /api/reports/monthly
 * @desc    Get monthly SOP report
 * @access  Private/Admin/USDA
 * @params  ?month=1-12&year=YYYY (optional, defaults to current month)
 */
router.get('/monthly', getMonthlyReport);

/**
 * @route   GET /api/reports/quarterly
 * @desc    Get quarterly SOP report
 * @access  Private/Admin/USDA
 * @params  ?quarter=1-4&year=YYYY (optional, defaults to current quarter)
 */
router.get('/quarterly', getQuarterlyReport);

/**
 * @route   GET /api/reports/yearly
 * @desc    Get yearly SOP report
 * @access  Private/Admin/USDA
 * @params  ?year=YYYY (optional, defaults to current year)
 */
router.get('/yearly', getYearlyReport);

module.exports = router;
