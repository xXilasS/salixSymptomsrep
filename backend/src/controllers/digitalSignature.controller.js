/**
 * DIGITAL SIGNATURE CONTROLLER - Enterprise Digital Signatures
 * Handles: Electronic signatures, signature verification, compliance tracking
 */

const digitalSignatureService = require('../services/digitalSignatureService');
const SOPSubmission = require('../models/SOPSubmission');
const { sendSuccess, sendError, asyncHandler } = require('../utils/responseHandler');
const { logger } = require('../utils/logger');

/**
 * @desc    Create digital signature for SOP
 * @route   POST /api/digital-signatures/sop/:sopId/sign
 * @access  Private
 */
exports.signSOP = asyncHandler(async(req, res) => {
  const { sopId } = req.params;
  const signatureData = {
    ...req.body,
    ipAddress: req.ip,
    userAgent: req.get('User-Agent')
  };

  try {
    const signature = await digitalSignatureService.createSignature(
      sopId,
      signatureData,
      req.user
    );

    sendSuccess(res, signature, 'SOP signed successfully', 201);
  } catch (error) {
    logger.error('Signature creation error:', { error: error.message, stack: error.stack });
    return sendError(res, error.message, 400);
  }
});

/**
 * @desc    Verify digital signature
 * @route   GET /api/digital-signatures/sop/:sopId/verify/:signatureId
 * @access  Private
 */
exports.verifySignature = asyncHandler(async(req, res) => {
  const { sopId, signatureId } = req.params;

  try {
    const verification = await digitalSignatureService.verifySignature(sopId, signatureId);

    sendSuccess(res, verification, 'Signature verification completed');
  } catch (error) {
    logger.error('Signature verification error:', { error: error.message, stack: error.stack });
    return sendError(res, error.message, 400);
  }
});

/**
 * @desc    Get SOP signatures
 * @route   GET /api/digital-signatures/sop/:sopId
 * @access  Private
 */
exports.getSOPSignatures = asyncHandler(async(req, res) => {
  const { sopId } = req.params;

  const sopSubmission = await SOPSubmission.findById(sopId)
    .populate('digitalSignatures.signedBy', 'name email role')
    .select('digitalSignatures signatureStatus signatureCompletedAt');

  if (!sopSubmission) {
    return sendError(res, 'SOP submission not found', 404);
  }

  // Check access permissions
  if (req.user.role !== 'admin' &&
      req.user.role !== 'usda' &&
      sopSubmission.submittedBy?.toString() !== req.user._id.toString()) {
    return sendError(res, 'Not authorized to view signatures', 403);
  }

  const signatures = sopSubmission.digitalSignatures || [];
  const requirements = digitalSignatureService.getSignatureRequirements(sopSubmission);

  sendSuccess(res, {
    signatures,
    requirements,
    signatureStatus: sopSubmission.signatureStatus,
    signatureCompletedAt: sopSubmission.signatureCompletedAt
  }, 'SOP signatures retrieved successfully');
});

/**
 * @desc    Get signature requirements for SOP
 * @route   GET /api/digital-signatures/sop/:sopId/requirements
 * @access  Private
 */
exports.getSignatureRequirements = asyncHandler(async(req, res) => {
  const { sopId } = req.params;

  const sopSubmission = await SOPSubmission.findById(sopId)
    .populate('digitalSignatures.signedBy', 'name email role');

  if (!sopSubmission) {
    return sendError(res, 'SOP submission not found', 404);
  }

  const requirements = digitalSignatureService.getSignatureRequirements(sopSubmission);

  sendSuccess(res, requirements, 'Signature requirements retrieved successfully');
});

/**
 * @desc    Get user's signature history
 * @route   GET /api/digital-signatures/user/history
 * @access  Private
 */
exports.getUserSignatureHistory = asyncHandler(async(req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;
  const startIndex = (page - 1) * limit;

  // Build aggregation pipeline to find SOPs signed by user
  const pipeline = [
    { $unwind: '$digitalSignatures' },
    { $match: { 'digitalSignatures.signedBy': req.user._id } },
    {
      $lookup: {
        from: 'soptemplates',
        localField: 'template',
        foreignField: '_id',
        as: 'template'
      }
    },
    {
      $lookup: {
        from: 'users',
        localField: 'submittedBy',
        foreignField: '_id',
        as: 'submittedBy'
      }
    },
    { $unwind: { path: '$template', preserveNullAndEmptyArrays: true } },
    { $unwind: { path: '$submittedBy', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 1,
        documentNumber: 1,
        status: 1,
        'template.title': 1,
        'submittedBy.name': 1,
        signature: '$digitalSignatures',
        submissionDate: 1
      }
    },
    { $sort: { 'signature.signedAt': -1 } },
    { $skip: startIndex },
    { $limit: limit }
  ];

  const signatures = await SOPSubmission.aggregate(pipeline);

  // Get total count
  const countPipeline = pipeline.slice(0, -2); // Remove skip and limit
  countPipeline.push({ $count: 'total' });
  const countResult = await SOPSubmission.aggregate(countPipeline);
  const total = countResult[0]?.total || 0;

  sendSuccess(res, signatures, 'User signature history retrieved successfully', 200, {
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

/**
 * @desc    Get signature statistics
 * @route   GET /api/digital-signatures/stats
 * @access  Private (Admin only)
 */
exports.getSignatureStats = asyncHandler(async(req, res) => {
  if (req.user.role !== 'admin') {
    return sendError(res, 'Not authorized to view signature statistics', 403);
  }

  const { dateFrom, dateTo } = req.query;

  const filters = {};
  if (dateFrom) {
    filters.dateFrom = dateFrom;
  }
  if (dateTo) {
    filters.dateTo = dateTo;
  }

  try {
    const stats = await digitalSignatureService.getSignatureStats(filters);

    // Process statistics
    const processedStats = {
      total: stats.totalSignatures,
      byType: this.groupByCount(stats.byType),
      byUser: this.groupByCount(stats.byUser),
      period: {
        from: dateFrom || 'All time',
        to: dateTo || 'Present'
      }
    };

    sendSuccess(res, processedStats, 'Signature statistics retrieved successfully');
  } catch (error) {
    logger.error('Signature stats error:', { error: error.message, stack: error.stack });
    return sendError(res, error.message, 500);
  }
});

/**
 * @desc    Bulk verify signatures
 * @route   POST /api/digital-signatures/bulk-verify
 * @access  Private (Admin/USDA only)
 */
exports.bulkVerifySignatures = asyncHandler(async(req, res) => {
  if (req.user.role !== 'admin' && req.user.role !== 'usda') {
    return sendError(res, 'Not authorized to perform bulk verification', 403);
  }

  const { sopIds } = req.body;

  if (!sopIds || !Array.isArray(sopIds) || sopIds.length === 0) {
    return sendError(res, 'SOP IDs array is required', 400);
  }

  if (sopIds.length > 50) {
    return sendError(res, 'Maximum 50 SOPs can be verified at once', 400);
  }

  try {
    const verificationResults = [];

    for (const sopId of sopIds) {
      const sopSubmission = await SOPSubmission.findById(sopId);
      if (!sopSubmission || !sopSubmission.digitalSignatures) {
        verificationResults.push({
          sopId,
          status: 'error',
          message: 'SOP not found or no signatures'
        });
        continue;
      }

      const sopResults = {
        sopId,
        signatures: []
      };

      for (const signature of sopSubmission.digitalSignatures) {
        try {
          const verification = await digitalSignatureService.verifySignature(
            sopId,
            signature._id
          );
          sopResults.signatures.push({
            signatureId: signature._id,
            isValid: verification.isValid,
            signedBy: signature.signedBy,
            signedAt: signature.signedAt
          });
        } catch (error) {
          sopResults.signatures.push({
            signatureId: signature._id,
            isValid: false,
            error: error.message
          });
        }
      }

      verificationResults.push(sopResults);
    }

    const summary = {
      totalSOPs: verificationResults.length,
      totalSignatures: verificationResults.reduce((sum, sop) => sum + sop.signatures?.length || 0, 0),
      validSignatures: verificationResults.reduce((sum, sop) =>
        sum + (sop.signatures?.filter(sig => sig.isValid).length || 0), 0
      ),
      invalidSignatures: verificationResults.reduce((sum, sop) =>
        sum + (sop.signatures?.filter(sig => !sig.isValid).length || 0), 0
      )
    };

    sendSuccess(res, {
      results: verificationResults,
      summary
    }, 'Bulk signature verification completed');

  } catch (error) {
    logger.error('Bulk verification error:', { error: error.message, stack: error.stack });
    return sendError(res, error.message, 500);
  }
});

/**
 * @desc    Get signature certificate
 * @route   GET /api/digital-signatures/certificate/:sopId/:signatureId
 * @access  Private
 */
exports.getSignatureCertificate = asyncHandler(async(req, res) => {
  const { sopId, signatureId } = req.params;

  const sopSubmission = await SOPSubmission.findById(sopId)
    .populate('digitalSignatures.signedBy', 'name email')
    .populate('template', 'title documentNumber')
    .populate('submittedBy', 'name email');

  if (!sopSubmission) {
    return sendError(res, 'SOP submission not found', 404);
  }

  const signature = sopSubmission.digitalSignatures.find(
    sig => sig._id.toString() === signatureId
  );

  if (!signature) {
    return sendError(res, 'Signature not found', 404);
  }

  // Generate certificate data
  const certificate = {
    certificateId: `CERT-${sopId}-${signatureId}`,
    sopDetails: {
      id: sopSubmission._id,
      documentNumber: sopSubmission.documentNumber,
      title: sopSubmission.template?.title,
      submittedBy: sopSubmission.submittedBy?.name
    },
    signature: {
      signedBy: signature.signedBy?.name,
      signedAt: signature.signedAt,
      signatureType: signature.signatureType,
      reason: signature.reason,
      intent: signature.intent,
      isVerified: signature.verification?.isVerified
    },
    verification: signature.verification,
    issuedAt: new Date(),
    issuedBy: 'Salix SOP System'
  };

  sendSuccess(res, certificate, 'Signature certificate generated successfully');
});

/**
 * Helper method to group array items by count
 */
exports.groupByCount = (array) => {
  return array.reduce((acc, item) => {
    acc[item] = (acc[item] || 0) + 1;
    return acc;
  }, {});
};
