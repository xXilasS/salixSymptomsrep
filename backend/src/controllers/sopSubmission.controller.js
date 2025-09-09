const SOPSubmission = require('../models/SOPSubmission');
const SOPTemplate = require('../models/SOPTemplate');
const User = require('../models/User');
const { sendSuccess, asyncHandler, createPaginationMeta } = require('../utils/responseHandler');
const emailService = require('../services/emailService');
const { logger } = require('../utils/logger');

/**
 * @desc    Get all SOP submissions
 * @route   GET /api/sop-submissions
 * @access  Private
 */
exports.getSubmissions = async (req, res) => {
  try {
    // Build query
    const query = {};

    // Filter by status if specified
    if (req.query.status) {
      query.status = req.query.status;
    }

    // Filter by template if specified
    if (req.query.template) {
      query.template = req.query.template;
    }

    // Filter by user role - simplified for now
    if (req.user && req.user.role === 'qa') {
      // QA users can only see their own submissions
      query.submittedBy = req.user._id;
    } else if (req.user && req.user.role === 'usda') {
      // USDA inspectors can only see submitted, approved, or rejected submissions
      query.status = { $in: ['submitted', 'approved', 'rejected'] };
    }
    // Admin can see all submissions

    // Execute query with pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 50; // Increased limit
    const startIndex = (page - 1) * limit;

    // Use aggregation pipeline to eliminate N+1 queries and get count efficiently
    const pipeline = [
      { $match: query },
      {
        $lookup: {
          from: 'soptemplates',
          localField: 'template',
          foreignField: '_id',
          as: 'template',
          pipeline: [
            { $project: { title: 1, documentNumber: 1, version: 1, category: 1 } }
          ]
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: 'submittedBy',
          foreignField: '_id',
          as: 'submittedBy',
          pipeline: [
            { $project: { name: 1, email: 1 } }
          ]
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: 'reviewedBy',
          foreignField: '_id',
          as: 'reviewedBy',
          pipeline: [
            { $project: { name: 1, email: 1 } }
          ]
        }
      },
      {
        $addFields: {
          template: { $arrayElemAt: ['$template', 0] },
          submittedBy: { $arrayElemAt: ['$submittedBy', 0] },
          reviewedBy: { $arrayElemAt: ['$reviewedBy', 0] }
        }
      },
      {
        $facet: {
          data: [
            { $sort: { createdAt: -1 } },
            { $skip: startIndex },
            { $limit: limit }
          ],
          count: [
            { $count: 'total' }
          ]
        }
      }
    ];

    const [result] = await SOPSubmission.aggregate(pipeline);
    const submissions = result.data || [];
    const total = result.count[0]?.total || 0;

    // Create pagination metadata
    const paginationMeta = createPaginationMeta(page, limit, total);

    sendSuccess(res, submissions, 'Submissions retrieved successfully', 200, {
      count: submissions.length,
      ...paginationMeta
    });
  } catch (error) {
    logger.error('Error in getSubmissions:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch submissions',
      error: error.message
    });
  }
};

/**
 * @desc    Get single SOP submission
 * @route   GET /api/sop-submissions/:id
 * @access  Private
 */
exports.getSubmission = async(req, res) => {
  try {
    const submission = await SOPSubmission.findById(req.params.id)
      .populate('template', 'title documentNumber version sections')
      .populate('submittedBy', 'name email')
      .populate('reviewedBy', 'name email');

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: `Submission not found with id of ${req.params.id}`
      });
    }

    // Check if user has permission to view this submission
    if (req.user.role === 'qa' && submission.submittedBy._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this submission'
      });
    }

    res.status(200).json({
      success: true,
      data: submission
    });
  } catch (error) {
    // Check if error is a valid ObjectId
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: `Invalid submission ID format: ${req.params.id}`
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

/**
 * @desc    Create new SOP submission
 * @route   POST /api/sop-submissions
 * @access  Private/QA
 */
exports.createSubmission = async (req, res) => {
  try {
  // Add user and tenant to req.body
  req.body.submittedBy = req.user._id;

  // Handle tenant - create default if user doesn't have one
  if (!req.user.tenant) {
    try {
      const Tenant = require('../models/Tenant');
      let defaultTenant = await Tenant.findOne({ companyName: 'Salix SOP System' });

      if (!defaultTenant) {
        defaultTenant = await Tenant.create({
          companyName: 'Salix SOP System',
          subdomain: 'salix-sop-system',
          contact: {
            primaryEmail: 'admin@salix.com'
          },
          details: {
            industry: 'meat_processing',
            size: 'small'
          },
          subscription: {
            plan: 'trial',
            status: 'active'
          },
          features: {
            sopManagement: true,
            userManagement: true,
            basicReporting: true,
            multiLocation: true
          },
          status: {
            isActive: true,
            isSetupComplete: true
          }
        });
        console.log(`✅ Created default tenant: ${defaultTenant._id}`);
      }

      req.body.tenant = defaultTenant._id;

      // Update user with tenant if they don't have one
      await require('../models/User').findByIdAndUpdate(req.user._id, {
        tenant: defaultTenant._id
      });

    } catch (tenantError) {
      logger.error('Tenant handling error:', { error: tenantError.message, stack: tenantError.stack });
      return res.status(500).json({
        success: false,
        message: 'Failed to handle tenant setup'
      });
    }
  } else {
    req.body.tenant = req.user.tenant;
  }

  // Validate required form data
  if (!req.body.formData || Object.keys(req.body.formData).length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Form data is required'
    });
  }

  // Handle location field - if it's a string, find or create the location
  if (req.body.location && typeof req.body.location === 'string') {
    try {
      const Location = require('../models/Location');
      let location = await Location.findOne({
        name: req.body.location,
        tenant: req.body.tenant
      });

      if (!location) {
        // Create default location if it doesn't exist
        location = await Location.create({
          name: req.body.location,
          code: req.body.location.replace(/\s+/g, '-').toUpperCase(),
          type: 'meat_processing', // Required field - default to meat processing
          address: {
            street: 'Default Address',
            city: 'Default City',
            state: 'Default State',
            zipCode: '00000',
            country: 'USA'
          },
          tenant: req.body.tenant,
          operations: {
            isActive: true
          }
        });
        console.log(`✅ Created default location: ${location._id}`);
      }

      req.body.location = location._id;
    } catch (locationError) {
      logger.error('Location handling error:', { error: locationError.message, stack: locationError.stack });
      // If location handling fails, create a basic default location
      try {
        const Location = require('../models/Location');
        const defaultLocation = await Location.create({
          name: 'Default Location',
          code: 'DEFAULT',
          type: 'meat_processing', // Required field - default to meat processing
          address: {
            street: 'Default Address',
            city: 'Default City',
            state: 'Default State',
            zipCode: '00000',
            country: 'USA'
          },
          tenant: req.body.tenant,
          operations: {
            isActive: true
          }
        });
        req.body.location = defaultLocation._id;
        console.log(`✅ Created fallback location: ${defaultLocation._id}`);
      } catch (fallbackError) {
        logger.error('Fallback location creation failed:', { error: fallbackError.message, stack: fallbackError.stack });
        // As last resort, remove location requirement
        delete req.body.location;
      }
    }
  }

  // Set default location if not provided
  if (!req.body.location && req.user.locations && req.user.locations.length > 0) {
    req.body.location = req.user.locations.find(l => l.isDefault)?.location || req.user.locations[0].location;
  }

  // Check if template exists, create default if missing
  let template = await SOPTemplate.findById(req.body.template);

  if (!template) {
    return res.status(404).json({
      success: false,
      message: 'Template not found'
    });
  }

  // Check if template is active
  if (!template.isActive) {
    return res.status(400).json({
      success: false,
      message: 'Template is not active'
    });
  }

  // Add template version and document number
  req.body.version = template.version;
  req.body.documentNumber = template.documentNumber;

  // Log the final request body for debugging
  console.log('🔧 Final submission data:', {
    template: req.body.template,
    submittedBy: req.body.submittedBy,
    tenant: req.body.tenant,
    location: req.body.location,
    status: req.body.status,
    formDataKeys: req.body.formData ? Object.keys(req.body.formData) : 'No formData',
    version: req.body.version,
    documentNumber: req.body.documentNumber
  });

  // Create submission
  const submission = await SOPSubmission.create(req.body);

  // Send email notification if status is 'submitted'
  if (submission.status === 'submitted') {
    try {
      // Get reviewers (admin and usda users)
      const reviewers = await User.find({
        tenant: req.user.tenant,
        role: { $in: ['admin', 'usda'] },
        isActive: true,
        'notifications.email.sopSubmitted': true
      }).select('name email');

      if (reviewers.length > 0) {
        // Populate submission data for email
        const populatedSubmission = await SOPSubmission.findById(submission._id)
          .populate('template', 'title')
          .populate('submittedBy', 'name email')
          .populate('location', 'name');

        await emailService.sendSOPSubmittedNotification(populatedSubmission, reviewers);
        console.log('📧 Email notifications sent to reviewers');
      }
    } catch (emailError) {
      logger.error('Failed to send email notifications:', { error: emailError.message, stack: emailError.stack });
      // Don't fail the submission if email fails
    }
  }

  sendSuccess(res, submission, 'SOP submission created successfully', 201);

  } catch (error) {
    console.error('❌ CREATE SUBMISSION ERROR:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating submission',
      error: error.message
    });
  }
};

/**
 * @desc    Update SOP submission
 * @route   PUT /api/sop-submissions/:id
 * @access  Private
 */
exports.updateSubmission = async(req, res) => {
  try {
    let submission = await SOPSubmission.findById(req.params.id);

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: `Submission not found with id of ${req.params.id}`
      });
    }

    // Check permissions based on role and submission status
    if (req.user.role === 'qa') {
      // QA can only update their own submissions that are in draft status
      if (submission.submittedBy.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to update this submission'
        });
      }

      if (submission.status !== 'draft') {
        return res.status(400).json({
          success: false,
          message: 'Cannot update a submission that has already been submitted'
        });
      }

      // QA users can only update formData
      const allowedUpdates = ['formData'];
      const requestedUpdates = Object.keys(req.body);

      const isValidOperation = requestedUpdates.every(update => allowedUpdates.includes(update));

      if (!isValidOperation) {
        return res.status(400).json({
          success: false,
          message: 'Invalid updates for QA role'
        });
      }
    } else if (req.user.role === 'usda') {
      // USDA can only update submissions that are in submitted status
      if (submission.status !== 'submitted') {
        return res.status(400).json({
          success: false,
          message: 'Can only review submissions that are in submitted status'
        });
      }

      // USDA users can only update status, reviewComments, and reviewedBy
      const allowedUpdates = ['status', 'reviewComments'];
      const requestedUpdates = Object.keys(req.body);

      const isValidOperation = requestedUpdates.every(update => allowedUpdates.includes(update));

      if (!isValidOperation) {
        return res.status(400).json({
          success: false,
          message: 'Invalid updates for USDA role'
        });
      }

      // Add reviewer info
      req.body.reviewedBy = req.user._id;
      req.body.reviewDate = Date.now();

      // Validate status
      if (req.body.status && !['approved', 'rejected'].includes(req.body.status)) {
        return res.status(400).json({
          success: false,
          message: 'Status must be either approved or rejected'
        });
      }
    }
    // Admin can update any field

    // Update submission
    submission = await SOPSubmission.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    );

    res.status(200).json({
      success: true,
      data: submission
    });
  } catch (error) {
    // Check if error is a valid ObjectId
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: `Invalid submission ID format: ${req.params.id}`
      });
    }

    // Validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

/**
 * @desc    Submit SOP submission (change status from draft to submitted)
 * @route   PUT /api/sop-submissions/:id/submit
 * @access  Private/QA
 */
exports.submitSubmission = async(req, res) => {
  try {
    let submission = await SOPSubmission.findById(req.params.id);

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: `Submission not found with id of ${req.params.id}`
      });
    }

    // Check if user is the owner
    if (submission.submittedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to submit this submission'
      });
    }

    // Check if submission is in draft status
    if (submission.status !== 'draft') {
      return res.status(400).json({
        success: false,
        message: 'Only draft submissions can be submitted'
      });
    }

    // Update status to submitted
    submission = await SOPSubmission.findByIdAndUpdate(
      req.params.id,
      { status: 'submitted' },
      {
        new: true,
        runValidators: true
      }
    );

    res.status(200).json({
      success: true,
      data: submission
    });
  } catch (error) {
    // Check if error is a valid ObjectId
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: `Invalid submission ID format: ${req.params.id}`
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

/**
 * @desc    Resubmit corrected SOP submission
 * @route   POST /api/sop-submissions/:id/resubmit
 * @access  Private
 */
exports.resubmitSubmission = async(req, res) => {
  try {
    const { formData, correctionNotes, status } = req.body;

    console.log(`Resubmitting corrected SOP ${req.params.id}`);
    console.log('Request body:', req.body);
    console.log('Form data received:', formData);
    console.log('Correction notes:', correctionNotes);

    // Validate required fields
    if (!formData) {
      return res.status(400).json({
        success: false,
        message: 'Form data is required'
      });
    }

    if (!correctionNotes || !correctionNotes.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Correction notes are required'
      });
    }

    let submission = await SOPSubmission.findById(req.params.id);

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: `Submission not found with id of ${req.params.id}`
      });
    }

    // Check if user is the owner
    if (submission.submittedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to resubmit this submission'
      });
    }

    // Check if submission can be corrected
    if (!['rejected', 'needs-correction'].includes(submission.status)) {
      return res.status(400).json({
        success: false,
        message: 'Only rejected or needs-correction submissions can be resubmitted'
      });
    }

    // Create detailed audit trail for the correction
    const changeLogEntries = [];
    const originalFormData = submission.formData;

    // Compare original vs corrected data and log specific changes
    if (JSON.stringify(originalFormData) !== JSON.stringify(formData)) {
      // For now, log the overall change - could be enhanced to track field-by-field
      changeLogEntries.push({
        field: 'formData',
        oldValue: originalFormData,
        newValue: formData,
        changedBy: req.user._id,
        changeDate: new Date(),
        reason: `Correction resubmission: ${correctionNotes}`
      });
    }

    // Log status change
    changeLogEntries.push({
      field: 'status',
      oldValue: submission.status,
      newValue: 'submitted',
      changedBy: req.user._id,
      changeDate: new Date(),
      reason: 'Resubmitted after corrections'
    });

    // Log version increment
    changeLogEntries.push({
      field: 'version',
      oldValue: submission.version,
      newValue: (submission.version || 1) + 1,
      changedBy: req.user._id,
      changeDate: new Date(),
      reason: 'Version incremented for correction resubmission'
    });

    // Update submission with corrected data and audit trail
    const updateData = {
      formData,
      status: status || 'submitted', // Resubmit as 'submitted' for review
      correctionNotes,
      resubmissionDate: new Date(),
      version: (submission.version || 1) + 1,
      $push: { changeLog: { $each: changeLogEntries } }
    };

    submission = await SOPSubmission.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        new: true,
        runValidators: true
      }
    ).populate('template', 'title documentNumber version')
      .populate('submittedBy', 'name email')
      .populate('reviewedBy', 'name email');

    console.log('Updated submission:', submission);

    res.status(200).json({
      success: true,
      message: 'Corrected SOP resubmitted successfully',
      data: submission
    });
  } catch (error) {
    logger.error('Error resubmitting SOP:', { error: error.message, stack: error.stack });

    // Check if error is a valid ObjectId
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: `Invalid submission ID format: ${req.params.id}`
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to resubmit SOP',
      error: error.message
    });
  }
};

/**
 * @desc    Approve SOP submission
 * @route   POST /api/sop-submissions/:id/approve
 * @access  Private/Admin/USDA
 */
exports.approveSubmission = async(req, res) => {
  try {
    const { comments } = req.body;

    let submission = await SOPSubmission.findById(req.params.id);

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: `Submission not found with id of ${req.params.id}`
      });
    }

    // Check if submission can be approved
    if (!['submitted', 'in-review'].includes(submission.status)) {
      return res.status(400).json({
        success: false,
        message: 'Only submitted or in-review submissions can be approved'
      });
    }

    // Create audit trail for approval
    const changeLogEntries = [];

    changeLogEntries.push({
      field: 'status',
      oldValue: submission.status,
      newValue: 'approved',
      changedBy: req.user._id,
      changeDate: new Date(),
      reason: `Approved by ${req.user.name}${comments ? `: ${comments}` : ''}`
    });

    // Update submission with approval
    const updateData = {
      status: 'approved',
      reviewedBy: req.user._id,
      reviewDate: new Date(),
      reviewComments: comments,
      $push: { changeLog: { $each: changeLogEntries } }
    };

    submission = await SOPSubmission.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        new: true,
        runValidators: true
      }
    ).populate('template', 'title documentNumber version')
      .populate('submittedBy', 'name email')
      .populate('reviewedBy', 'name email');

    // Send approval email notification
    try {
      if (submission.submittedBy.email && submission.submittedBy.notifications?.email?.sopApproved !== false) {
        await emailService.sendSOPApprovedNotification(submission);
        console.log('📧 Approval email sent to submitter');
      }
    } catch (emailError) {
      logger.error('Failed to send approval email:', { error: emailError.message, stack: emailError.stack });
      // Don't fail the approval if email fails
    }

    res.status(200).json({
      success: true,
      message: 'SOP submission approved successfully',
      data: submission
    });
  } catch (error) {
    logger.error('Error approving submission:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to approve submission',
      error: error.message
    });
  }
};

/**
 * @desc    Reject SOP submission
 * @route   POST /api/sop-submissions/:id/reject
 * @access  Private/Admin/USDA
 */
exports.rejectSubmission = async(req, res) => {
  try {
    const { rejectionReason, correctionDeadline } = req.body;

    if (!rejectionReason || !rejectionReason.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Rejection reason is required'
      });
    }

    let submission = await SOPSubmission.findById(req.params.id);

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: `Submission not found with id of ${req.params.id}`
      });
    }

    // Check if submission can be rejected
    if (!['submitted', 'in-review'].includes(submission.status)) {
      return res.status(400).json({
        success: false,
        message: 'Only submitted or in-review submissions can be rejected'
      });
    }

    // Create audit trail for rejection
    const changeLogEntries = [];

    changeLogEntries.push({
      field: 'status',
      oldValue: submission.status,
      newValue: 'requires-correction',
      changedBy: req.user._id,
      changeDate: new Date(),
      reason: `Rejected and requires correction by ${req.user.name}: ${rejectionReason}`
    });

    // Set default correction deadline if not provided (7 days)
    const deadline = correctionDeadline || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    // Update submission with rejection - set to requires-correction for dynamic corrections
    const updateData = {
      status: 'requires-correction',
      reviewedBy: req.user._id,
      reviewDate: new Date(),
      reviewComments: rejectionReason,
      correctionDeadline: deadline,
      $push: { changeLog: { $each: changeLogEntries } }
    };

    submission = await SOPSubmission.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        new: true,
        runValidators: true
      }
    ).populate('template', 'title documentNumber version')
      .populate('submittedBy', 'name email')
      .populate('reviewedBy', 'name email');

    // Send rejection email notification
    try {
      if (submission.submittedBy.email && submission.submittedBy.notifications?.email?.sopRejected !== false) {
        await emailService.sendSOPRejectedNotification(submission);
        console.log('📧 Rejection email sent to submitter');
      }
    } catch (emailError) {
      logger.error('Failed to send rejection email:', { error: emailError.message, stack: emailError.stack });
      // Don't fail the rejection if email fails
    }

    res.status(200).json({
      success: true,
      message: 'SOP submission rejected and sent for correction',
      data: submission
    });
  } catch (error) {
    logger.error('Error rejecting submission:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to reject submission',
      error: error.message
    });
  }
};

/**
 * @desc    Get audit trail for SOP submission
 * @route   GET /api/sop-submissions/:id/audit-trail
 * @access  Private/Admin/USDA
 */
exports.getAuditTrail = async(req, res) => {
  try {
    const submission = await SOPSubmission.findById(req.params.id)
      .populate('changeLog.changedBy', 'name email role')
      .populate('submittedBy', 'name email role')
      .populate('reviewedBy', 'name email role')
      .populate('template', 'title documentNumber');

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: `Submission not found with id of ${req.params.id}`
      });
    }

    // Build comprehensive audit trail
    const auditTrail = {
      submissionInfo: {
        id: submission._id,
        documentNumber: submission.documentNumber,
        title: submission.template.title,
        currentStatus: submission.status,
        version: submission.version,
        createdAt: submission.createdAt,
        updatedAt: submission.updatedAt
      },
      timeline: [
        {
          action: 'Created',
          timestamp: submission.createdAt,
          user: submission.submittedBy,
          details: 'Initial submission created',
          status: 'draft'
        }
      ],
      changeLog: submission.changeLog.map(change => ({
        field: change.field,
        oldValue: change.oldValue,
        newValue: change.newValue,
        changedBy: change.changedBy,
        changeDate: change.changeDate,
        reason: change.reason
      })),
      statusHistory: [],
      corrections: [],
      reviews: []
    };

    // Add submission event if exists
    if (submission.submissionDate) {
      auditTrail.timeline.push({
        action: 'Submitted',
        timestamp: submission.submissionDate,
        user: submission.submittedBy,
        details: 'Submission sent for review',
        status: 'submitted'
      });
    }

    // Add review event if exists
    if (submission.reviewDate && submission.reviewedBy) {
      auditTrail.timeline.push({
        action: submission.status === 'approved' ? 'Approved' : 'Rejected',
        timestamp: submission.reviewDate,
        user: submission.reviewedBy,
        details: submission.reviewComments || 'No comments provided',
        status: submission.status
      });
    }

    // Add resubmission event if exists
    if (submission.resubmissionDate) {
      auditTrail.timeline.push({
        action: 'Resubmitted',
        timestamp: submission.resubmissionDate,
        user: submission.submittedBy,
        details: submission.correctionNotes || 'Corrections made and resubmitted',
        status: 'submitted'
      });
    }

    // Sort timeline by timestamp
    auditTrail.timeline.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    res.status(200).json({
      success: true,
      data: auditTrail
    });
  } catch (error) {
    logger.error('Error getting audit trail:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to get audit trail',
      error: error.message
    });
  }
};

/**
 * @desc    Delete SOP submission
 * @route   DELETE /api/sop-submissions/:id
 * @access  Private
 */
exports.deleteSubmission = async(req, res) => {
  try {
    const submission = await SOPSubmission.findById(req.params.id);

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: `Submission not found with id of ${req.params.id}`
      });
    }

    // Check permissions
    if (req.user.role === 'qa') {
      // QA can only delete their own submissions that are in draft status
      if (submission.submittedBy.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to delete this submission'
        });
      }

      if (submission.status !== 'draft') {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete a submission that has already been submitted'
        });
      }
    } else if (req.user.role === 'usda') {
      // USDA cannot delete submissions
      return res.status(403).json({
        success: false,
        message: 'USDA inspectors cannot delete submissions'
      });
    }
    // Admin can delete any submission

    await submission.deleteOne();

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (error) {
    // Check if error is a valid ObjectId
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: `Invalid submission ID format: ${req.params.id}`
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

/**
 * @desc    Approve SOP submission
 * @route   PUT /api/sop-submissions/:id/approve
 * @access  Private/Admin/USDA
 */
exports.approveSubmission = async (req, res) => {
  try {
  const { comments } = req.body;

  // Check if user has permission to approve submissions
  // Support both legacy role (string) and new RBAC role (ObjectId)
  const userRole = req.user.role?.name || req.user.legacyRole || req.user.role;

  if (!['admin', 'usda'].includes(userRole)) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to approve submissions'
    });
  }

  const submission = await SOPSubmission.findById(req.params.id);

  if (!submission) {
    return res.status(404).json({
      success: false,
      message: 'Submission not found'
    });
  }

  // Check if submission can be approved
  if (!['submitted', 'in-review'].includes(submission.status)) {
    return res.status(400).json({
      success: false,
      message: 'Only submitted or in-review submissions can be approved'
    });
  }

  // Update submission
  submission.status = 'approved';
  submission.reviewedBy = req.user._id;
  submission.reviewedAt = new Date();
  submission.reviewComments = comments || 'Approved';
  submission.approvedAt = new Date();

  await submission.save();

  // Populate for response
  await submission.populate('template', 'title documentNumber');
  await submission.populate('submittedBy', 'name email');
  await submission.populate('reviewedBy', 'name email');

  sendSuccess(res, submission, 'Submission approved successfully');

  } catch (error) {
    console.error('❌ APPROVE SUBMISSION ERROR:', error);
    res.status(500).json({
      success: false,
      message: 'Server error approving submission',
      error: error.message
    });
  }
};

/**
 * @desc    Reject SOP submission
 * @route   PUT /api/sop-submissions/:id/reject
 * @access  Private/Admin/USDA
 */
exports.rejectSubmission = async (req, res) => {
  try {
  const { comments } = req.body;

  if (!comments) {
    return res.status(400).json({
      success: false,
      message: 'Rejection comments are required'
    });
  }

  const submission = await SOPSubmission.findById(req.params.id);

  if (!submission) {
    return res.status(404).json({
      success: false,
      message: 'Submission not found'
    });
  }

  // Check if submission can be rejected
  if (!['submitted', 'in-review'].includes(submission.status)) {
    return res.status(400).json({
      success: false,
      message: 'Only submitted or in-review submissions can be rejected'
    });
  }

  // Update submission - set to requires-correction so it appears in "My Corrections"
  submission.status = 'requires-correction';
  submission.reviewedBy = req.user._id;
  submission.reviewedAt = new Date();
  submission.reviewComments = comments;
  submission.correctionDeadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days from now

  await submission.save();

  // Populate for response
  await submission.populate('template', 'title documentNumber');
  await submission.populate('submittedBy', 'name email');
  await submission.populate('reviewedBy', 'name email');

  sendSuccess(res, submission, 'Submission rejected and sent for correction');

  } catch (error) {
    console.error('❌ REJECT SUBMISSION ERROR:', error);
    res.status(500).json({
      success: false,
      message: 'Server error rejecting submission',
      error: error.message
    });
  }
};

/**
 * @desc    Request revision for SOP submission
 * @route   PUT /api/sop-submissions/:id/request-revision
 * @access  Private/Admin/USDA
 */
exports.requestRevision = asyncHandler(async (req, res) => {
  const { comments } = req.body;

  if (!comments) {
    return res.status(400).json({
      success: false,
      message: 'Revision comments are required'
    });
  }

  const submission = await SOPSubmission.findById(req.params.id);

  if (!submission) {
    return res.status(404).json({
      success: false,
      message: 'Submission not found'
    });
  }

  // Check if submission can have revision requested
  if (!['submitted', 'in-review'].includes(submission.status)) {
    return res.status(400).json({
      success: false,
      message: 'Only submitted or in-review submissions can have revisions requested'
    });
  }

  // Update submission
  submission.status = 'requires-correction';
  submission.reviewedBy = req.user._id;
  submission.reviewedAt = new Date();
  submission.reviewComments = comments;

  await submission.save();

  // Populate for response
  await submission.populate('template', 'title documentNumber');
  await submission.populate('submittedBy', 'name email');
  await submission.populate('reviewedBy', 'name email');

  sendSuccess(res, submission, 'Revision requested successfully');
});

/**
 * @desc    Resubmit SOP submission after revision
 * @route   PUT /api/sop-submissions/:id/resubmit
 * @access  Private/QA (owner only)
 */
exports.resubmitSubmission = asyncHandler(async (req, res) => {
  const { formData, revisionNotes } = req.body;

  const submission = await SOPSubmission.findById(req.params.id);

  if (!submission) {
    return res.status(404).json({
      success: false,
      message: 'Submission not found'
    });
  }

  // Check if user is the owner
  if (submission.submittedBy.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to resubmit this submission'
    });
  }

  // Check if submission requires correction
  if (submission.status !== 'requires-correction') {
    return res.status(400).json({
      success: false,
      message: 'Only submissions requiring correction can be resubmitted'
    });
  }

  // Update submission
  submission.status = 'submitted';
  submission.formData = formData || submission.formData;
  submission.revisionNotes = revisionNotes;
  submission.resubmittedAt = new Date();
  submission.reviewedBy = null;
  submission.reviewedAt = null;
  submission.reviewComments = null;

  await submission.save();

  // Populate for response
  await submission.populate('template', 'title documentNumber');
  await submission.populate('submittedBy', 'name email');

  sendSuccess(res, submission, 'Submission resubmitted successfully');
});
