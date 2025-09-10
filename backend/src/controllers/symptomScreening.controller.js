const SymptomGuide = require('../models/SymptomGuide');
const ScreeningSession = require('../models/ScreeningSession');
const ScreeningResult = require('../models/ScreeningResult');
const { v4: uuidv4 } = require('uuid');

/**
 * @desc    Get all symptom guides
 * @route   GET /api/symptom-screening/guides
 * @access  Private
 */
exports.getGuides = async (req, res) => {
  try {
    const { category, search, active = 'true' } = req.query;
    const tenantId = req.user.tenant;
    
    let query = { tenant: tenantId };
    
    // Filter by active status
    if (active === 'true') {
      query.isActive = true;
    }
    
    // Filter by category
    if (category && category !== 'all') {
      query.category = category;
    }
    
    let guides;
    
    // Search functionality
    if (search) {
      guides = await SymptomGuide.searchGuides(search, tenantId);
    } else {
      guides = await SymptomGuide.find(query)
        .sort({ priority: -1, usageCount: -1, title: 1 })
        .populate('createdBy', 'name email')
        .populate('updatedBy', 'name email');
    }
    
    res.status(200).json({
      success: true,
      count: guides.length,
      data: guides
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching symptom guides',
      error: error.message
    });
  }
};

/**
 * @desc    Get single symptom guide
 * @route   GET /api/symptom-screening/guides/:id
 * @access  Private
 */
exports.getGuide = async (req, res) => {
  try {
    const guide = await SymptomGuide.findOne({
      id: req.params.id,
      tenant: req.user.tenant
    }).populate('createdBy', 'name email');
    
    if (!guide) {
      return res.status(404).json({
        success: false,
        message: 'Symptom guide not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: guide
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching symptom guide',
      error: error.message
    });
  }
};

/**
 * @desc    Create new symptom guide
 * @route   POST /api/symptom-screening/guides
 * @access  Private/Admin
 */
exports.createGuide = async (req, res) => {
  try {
    // Add user and tenant to the guide data
    req.body.createdBy = req.user._id;
    req.body.tenant = req.user.tenant;
    
    // Generate unique ID if not provided
    if (!req.body.id) {
      req.body.id = req.body.title
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_|_$/g, '');
    }
    
    const guide = await SymptomGuide.create(req.body);
    
    res.status(201).json({
      success: true,
      data: guide
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      });
    }
    
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Guide with this ID already exists'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Error creating symptom guide',
      error: error.message
    });
  }
};

/**
 * @desc    Update symptom guide
 * @route   PUT /api/symptom-screening/guides/:id
 * @access  Private/Admin
 */
exports.updateGuide = async (req, res) => {
  try {
    req.body.updatedBy = req.user._id;
    
    const guide = await SymptomGuide.findOneAndUpdate(
      { id: req.params.id, tenant: req.user.tenant },
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!guide) {
      return res.status(404).json({
        success: false,
        message: 'Symptom guide not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: guide
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Error updating symptom guide',
      error: error.message
    });
  }
};

/**
 * @desc    Delete symptom guide
 * @route   DELETE /api/symptom-screening/guides/:id
 * @access  Private/Admin
 */
exports.deleteGuide = async (req, res) => {
  try {
    const guide = await SymptomGuide.findOneAndDelete({
      id: req.params.id,
      tenant: req.user.tenant
    });
    
    if (!guide) {
      return res.status(404).json({
        success: false,
        message: 'Symptom guide not found'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Symptom guide deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting symptom guide',
      error: error.message
    });
  }
};

/**
 * @desc    Start new screening session
 * @route   POST /api/symptom-screening/sessions
 * @access  Private
 */
exports.startSession = async (req, res) => {
  try {
    const { guideId, patientInfo } = req.body;
    
    // Verify guide exists and is active
    const guide = await SymptomGuide.findOne({
      id: guideId,
      tenant: req.user.tenant,
      isActive: true
    });
    
    if (!guide) {
      return res.status(404).json({
        success: false,
        message: 'Symptom guide not found or inactive'
      });
    }
    
    // Create new session
    const sessionData = {
      sessionId: uuidv4(),
      guideId: guide.id,
      guideTitle: guide.title,
      guideVersion: guide.version,
      patientInfo: patientInfo || {},
      conductedBy: req.user._id,
      tenant: req.user.tenant,
      location: req.user.location || null,
      status: 'started'
    };
    
    const session = await ScreeningSession.create(sessionData);
    
    // Increment guide usage
    await guide.incrementUsage();
    
    res.status(201).json({
      success: true,
      data: {
        session,
        firstQuestion: guide.getFirstQuestion()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error starting screening session',
      error: error.message
    });
  }
};

/**
 * @desc    Get screening session
 * @route   GET /api/symptom-screening/sessions/:sessionId
 * @access  Private
 */
exports.getSession = async (req, res) => {
  try {
    const session = await ScreeningSession.findOne({
      sessionId: req.params.sessionId,
      tenant: req.user.tenant
    }).populate('conductedBy', 'name email');
    
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Screening session not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: session
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching screening session',
      error: error.message
    });
  }
};

/**
 * @desc    Submit answer to screening session
 * @route   POST /api/symptom-screening/sessions/:sessionId/answer
 * @access  Private
 */
exports.submitAnswer = async (req, res) => {
  try {
    const { questionId, questionPrompt, selectedAnswer, textResponse, numericResponse } = req.body;
    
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
    
    // Add response to session
    await session.addResponse(questionId, questionPrompt, selectedAnswer, textResponse, numericResponse);
    
    // Update session status
    if (session.status === 'started') {
      session.status = 'in-progress';
      await session.save();
    }
    
    // Get the guide to determine next question
    const guide = await SymptomGuide.findOne({ id: session.guideId });
    let nextQuestion = null;
    
    if (guide && selectedAnswer && selectedAnswer.next) {
      nextQuestion = guide.getQuestionById(selectedAnswer.next);
    }
    
    res.status(200).json({
      success: true,
      data: {
        session,
        nextQuestion,
        hasDisposition: !!selectedAnswer?.dispositionTag
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error submitting answer',
      error: error.message
    });
  }
};

/**
 * @desc    Complete screening session
 * @route   POST /api/symptom-screening/sessions/:sessionId/complete
 * @access  Private
 */
exports.completeSession = async (req, res) => {
  try {
    const { finalDisposition } = req.body;
    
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
    
    // Complete the session
    await session.completeSession(finalDisposition);
    
    // Create screening result
    const resultData = {
      resultId: uuidv4(),
      sessionId: session.sessionId,
      session: session._id,
      guideId: session.guideId,
      guideTitle: session.guideTitle,
      disposition: {
        tag: finalDisposition.tag,
        category: this.getDispositionCategory(finalDisposition.tag),
        description: finalDisposition.description || 'Screening completed',
        severity: finalDisposition.severity || 'medium'
      },
      riskLevel: this.calculateRiskLevel(finalDisposition.tag),
      createdBy: req.user._id,
      tenant: req.user.tenant,
      location: session.location,
      status: 'completed'
    };
    
    const result = await ScreeningResult.create(resultData);
    
    res.status(200).json({
      success: true,
      data: {
        session,
        result
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error completing screening session',
      error: error.message
    });
  }
};

/**
 * Helper function to determine disposition category
 */
exports.getDispositionCategory = (dispositionTag) => {
  const emergencyTags = ['ER_NOW', 'CALL_911', 'CRITICAL_TEMP_VIOLATION', 'CRITICAL_MISLABELING'];
  const urgentTags = ['URGENT_CARE_NOW', 'NURSE_TRIAGE_IMMEDIATE', 'IMMEDIATE_CORRECTIVE_ACTION'];
  const routineTags = ['APPT_WITHIN_24_48H_PCP', 'APPT_WITHIN_1_WEEK_PCP'];
  const complianceTags = ['COMPLIANCE_APPROVED', 'CCP_COMPLIANT', 'VERIFICATION_COMPLETE'];
  const violationTags = ['COMPLIANCE_VIOLATION', 'DOCUMENTATION_REQUIRED'];
  
  if (emergencyTags.includes(dispositionTag)) return 'emergency';
  if (urgentTags.includes(dispositionTag)) return 'urgent';
  if (routineTags.includes(dispositionTag)) return 'routine';
  if (complianceTags.includes(dispositionTag)) return 'compliance-pass';
  if (violationTags.includes(dispositionTag)) return 'compliance-fail';
  
  return 'routine';
};

/**
 * Helper function to calculate risk level
 */
exports.calculateRiskLevel = (dispositionTag) => {
  const criticalTags = ['ER_NOW', 'CALL_911', 'CRITICAL_TEMP_VIOLATION', 'CRITICAL_MISLABELING'];
  const highTags = ['URGENT_CARE_NOW', 'NURSE_TRIAGE_IMMEDIATE', 'IMMEDIATE_CORRECTIVE_ACTION'];
  const moderateTags = ['NURSE_TRIAGE_WITHIN_1HR', 'TEMP_ALERT_REQUIRED', 'COMPLIANCE_VIOLATION'];
  const lowTags = ['APPT_WITHIN_24_48H_PCP', 'DOCUMENTATION_REQUIRED'];
  
  if (criticalTags.includes(dispositionTag)) return 'critical';
  if (highTags.includes(dispositionTag)) return 'high';
  if (moderateTags.includes(dispositionTag)) return 'moderate';
  if (lowTags.includes(dispositionTag)) return 'low';
  
  return 'minimal';
};
