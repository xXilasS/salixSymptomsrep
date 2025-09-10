const express = require('express');
const {
  getGuides,
  getGuide,
  createGuide,
  updateGuide,
  deleteGuide,
  startSession,
  getSession,
  submitAnswer,
  completeSession
} = require('../controllers/symptomScreening.controller');
const { protect, authorize } = require('../middleware/auth');
const { auditRequest } = require('../middleware/auditMiddleware');

const router = express.Router();

// Apply protection to all routes
router.use(protect);

// Resource finder functions for audit middleware
router.use((req, res, next) => {
  req.findResourceById = async (id) => {
    const SymptomGuide = require('../models/SymptomGuide');
    const ScreeningSession = require('../models/ScreeningSession');
    
    // Try to find as guide first, then as session
    let resource = await SymptomGuide.findOne({ id });
    if (!resource) {
      resource = await ScreeningSession.findOne({ sessionId: id });
    }
    return resource;
  };
  next();
});

// Apply audit middleware
router.use(auditRequest('symptom_screening'));

// ============================================================================
// SYMPTOM GUIDE ROUTES
// ============================================================================

/**
 * @route   GET /api/symptom-screening/guides
 * @desc    Get all symptom guides
 * @access  Private
 * @query   category, search, active
 */
router.get('/guides', getGuides);

/**
 * @route   GET /api/symptom-screening/guides/:id
 * @desc    Get single symptom guide by ID
 * @access  Private
 */
router.get('/guides/:id', getGuide);

/**
 * @route   POST /api/symptom-screening/guides
 * @desc    Create new symptom guide
 * @access  Private/Admin
 * @body    { id, title, description, category, questions, ... }
 */
router.post('/guides', authorize('admin'), createGuide);

/**
 * @route   PUT /api/symptom-screening/guides/:id
 * @desc    Update symptom guide
 * @access  Private/Admin
 * @body    { title, description, questions, ... }
 */
router.put('/guides/:id', authorize('admin'), updateGuide);

/**
 * @route   DELETE /api/symptom-screening/guides/:id
 * @desc    Delete symptom guide
 * @access  Private/Admin
 */
router.delete('/guides/:id', authorize('admin'), deleteGuide);

// ============================================================================
// SCREENING SESSION ROUTES
// ============================================================================

/**
 * @route   POST /api/symptom-screening/sessions
 * @desc    Start new screening session
 * @access  Private
 * @body    { guideId, patientInfo }
 */
router.post('/sessions', startSession);

/**
 * @route   GET /api/symptom-screening/sessions/:sessionId
 * @desc    Get screening session details
 * @access  Private
 */
router.get('/sessions/:sessionId', getSession);

/**
 * @route   POST /api/symptom-screening/sessions/:sessionId/answer
 * @desc    Submit answer to screening session
 * @access  Private
 * @body    { questionId, questionPrompt, selectedAnswer, textResponse?, numericResponse? }
 */
router.post('/sessions/:sessionId/answer', submitAnswer);

/**
 * @route   POST /api/symptom-screening/sessions/:sessionId/complete
 * @desc    Complete screening session
 * @access  Private
 * @body    { finalDisposition }
 */
router.post('/sessions/:sessionId/complete', completeSession);

/**
 * @route   PUT /api/symptom-screening/sessions/:sessionId/abandon
 * @desc    Abandon screening session
 * @access  Private
 * @body    { reason? }
 */
router.put('/sessions/:sessionId/abandon', async (req, res) => {
  try {
    const { reason } = req.body;
    
    const ScreeningSession = require('../models/ScreeningSession');
    const session = await ScreeningSession.findOne({
      sessionId: req.params.sessionId,
      tenant: req.user.tenant,
      status: { $in: ['started', 'in-progress'] }
    });
    
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Active screening session not found'
      });
    }
    
    await session.abandonSession(reason);
    
    res.status(200).json({
      success: true,
      data: session,
      message: 'Screening session abandoned'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error abandoning screening session',
      error: error.message
    });
  }
});

// ============================================================================
// SCREENING RESULTS ROUTES
// ============================================================================

/**
 * @route   GET /api/symptom-screening/results
 * @desc    Get screening results with filtering
 * @access  Private
 * @query   disposition, riskLevel, dateRange, limit, page
 */
router.get('/results', async (req, res) => {
  try {
    const {
      disposition,
      riskLevel,
      dateRange,
      limit = 50,
      page = 1,
      sortBy = 'completedAt',
      sortOrder = 'desc'
    } = req.query;
    
    const ScreeningResult = require('../models/ScreeningResult');
    
    let query = { tenant: req.user.tenant };
    
    // Apply filters
    if (disposition) {
      query['disposition.tag'] = disposition;
    }
    
    if (riskLevel) {
      query.riskLevel = riskLevel;
    }
    
    if (dateRange) {
      const [startDate, endDate] = dateRange.split(',');
      query.completedAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    // Execute query
    const results = await ScreeningResult.find(query)
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit))
      .populate('createdBy', 'name email')
      .populate('session', 'sessionId patientInfo');
    
    const total = await ScreeningResult.countDocuments(query);
    
    res.status(200).json({
      success: true,
      count: results.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching screening results',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/symptom-screening/results/:resultId
 * @desc    Get single screening result
 * @access  Private
 */
router.get('/results/:resultId', async (req, res) => {
  try {
    const ScreeningResult = require('../models/ScreeningResult');
    
    const result = await ScreeningResult.findOne({
      resultId: req.params.resultId,
      tenant: req.user.tenant
    })
      .populate('createdBy', 'name email')
      .populate('session', 'sessionId patientInfo responses')
      .populate('reviewedBy', 'name email')
      .populate('approvedBy', 'name email');
    
    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Screening result not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching screening result',
      error: error.message
    });
  }
});

// ============================================================================
// ANALYTICS AND REPORTING ROUTES
// ============================================================================

/**
 * @route   GET /api/symptom-screening/analytics/dashboard
 * @desc    Get screening analytics for dashboard
 * @access  Private
 */
router.get('/analytics/dashboard', async (req, res) => {
  try {
    const { dateRange = '30' } = req.query; // days
    const tenantId = req.user.tenant;
    
    const ScreeningSession = require('../models/ScreeningSession');
    const ScreeningResult = require('../models/ScreeningResult');
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(dateRange));
    
    // Get session statistics
    const sessionStats = await ScreeningSession.aggregate([
      {
        $match: {
          tenant: tenantId,
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Get disposition statistics
    const dispositionStats = await ScreeningResult.aggregate([
      {
        $match: {
          tenant: tenantId,
          completedAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$disposition.category',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Get risk level statistics
    const riskStats = await ScreeningResult.aggregate([
      {
        $match: {
          tenant: tenantId,
          completedAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$riskLevel',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Get total counts
    const totalSessions = await ScreeningSession.countDocuments({
      tenant: tenantId,
      createdAt: { $gte: startDate }
    });
    
    const totalResults = await ScreeningResult.countDocuments({
      tenant: tenantId,
      completedAt: { $gte: startDate }
    });
    
    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalSessions,
          totalResults,
          completionRate: totalSessions > 0 ? Math.round((totalResults / totalSessions) * 100) : 0
        },
        sessionStats,
        dispositionStats,
        riskStats,
        dateRange: parseInt(dateRange)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching screening analytics',
      error: error.message
    });
  }
});

module.exports = router;
