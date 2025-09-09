/**
 * AI Analytics Routes
 * Endpoints for AI-powered analytics and compliance analysis
 */
const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const aiComplianceService = require('../services/aiComplianceService');

/**
 * @route   GET /api/ai-analytics/submissions/:id/analysis
 * @desc    Get AI analysis for a specific submission
 * @access  Private
 */
router.get('/submissions/:id/analysis', async(req, res) => {
  try {
    // Check if analysis exists or needs to be generated
    const analysis = await aiComplianceService.analyzeSubmission(req.params.id);

    res.json({
      success: true,
      data: analysis
    });
  } catch (error) {
    console.error('Error in AI analysis endpoint:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error performing AI analysis'
    });
  }
});

/**
 * @route   POST /api/ai-analytics/submissions/:id/analyze
 * @desc    Trigger analysis for a specific submission
 * @access  Private
 */
router.post('/submissions/:id/analyze', async(req, res) => {
  try {
    const analysis = await aiComplianceService.analyzeSubmission(req.params.id);

    res.json({
      success: true,
      data: analysis,
      message: 'Analysis completed successfully'
    });
  } catch (error) {
    console.error('Error triggering AI analysis:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error triggering AI analysis'
    });
  }
});

/**
 * @route   GET /api/ai-analytics/submissions/batch-analysis
 * @desc    Analyze multiple submissions based on filters
 * @access  Private (Admin/QA only)
 */
router.get('/submissions/batch-analysis',
  authorize(['admin', 'qa']),
  async(req, res) => {
    try {
      // Parse filters from query parameters
      const filters = {};

      if (req.query.status) {
        filters.status = req.query.status;
      }

      if (req.query.template) {
        filters.template = req.query.template;
      }

      if (req.query.startDate && req.query.endDate) {
        filters.createdAt = {
          $gte: new Date(req.query.startDate),
          $lte: new Date(req.query.endDate)
        };
      }

      const results = await aiComplianceService.analyzeMultipleSubmissions(filters);

      res.json({
        success: true,
        data: results,
        message: `Analyzed ${results.length} submissions`
      });
    } catch (error) {
      console.error('Error in batch analysis endpoint:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Error performing batch analysis'
      });
    }
  }
);

/**
 * @route   GET /api/ai-analytics/compliance-trends
 * @desc    Get compliance trends across submissions
 * @access  Private
 */
router.get('/compliance-trends', async(req, res) => {
  try {
    // Parse filters from query parameters
    const filters = {};

    if (req.query.status) {
      filters.status = req.query.status;
    }

    if (req.query.template) {
      filters.template = req.query.template;
    }

    if (req.query.startDate && req.query.endDate) {
      filters.createdAt = {
        $gte: new Date(req.query.startDate),
        $lte: new Date(req.query.endDate)
      };
    }

    // For non-admin users, limit to their own submissions or their department
    if (!['admin', 'qa'].includes(req.user.role)) {
      if (req.user.role === 'manager') {
        // Managers can see their department's submissions
        filters.department = req.user.profile.department;
      } else {
        // Regular users can only see their own submissions
        filters.submittedBy = req.user._id;
      }
    }

    const trends = await aiComplianceService.getComplianceTrends(filters);

    res.json({
      success: true,
      data: trends
    });
  } catch (error) {
    console.error('Error getting compliance trends:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error retrieving compliance trends'
    });
  }
});

module.exports = router;
