const SOPSubmission = require('../models/SOPSubmission');
const { logger } = require('../utils/logger');

/**
 * @desc    Generate daily SOP report
 * @route   GET /api/reports/daily
 * @access  Private/Admin/USDA
 */
exports.getDailyReport = async(req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date ? new Date(date) : new Date();

    // Set date range for the day
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    // Get daily metrics
    const [
      totalSubmissions,
      newSubmissions,
      approvedSubmissions,
      rejectedSubmissions,
      correctedSubmissions,
      pendingSubmissions,
      criticalViolations,
      userActivity
    ] = await Promise.all([
      // Total submissions in the system
      SOPSubmission.countDocuments(),

      // New submissions today
      SOPSubmission.countDocuments({
        createdAt: { $gte: startOfDay, $lte: endOfDay }
      }),

      // Approved today
      SOPSubmission.countDocuments({
        status: 'approved',
        reviewDate: { $gte: startOfDay, $lte: endOfDay }
      }),

      // Rejected today
      SOPSubmission.countDocuments({
        status: 'rejected',
        reviewDate: { $gte: startOfDay, $lte: endOfDay }
      }),

      // Corrected/resubmitted today
      SOPSubmission.countDocuments({
        resubmissionDate: { $gte: startOfDay, $lte: endOfDay }
      }),

      // Currently pending review
      SOPSubmission.countDocuments({
        status: { $in: ['submitted', 'in-review'] }
      }),

      // Critical violations (failed CCP validations)
      SOPSubmission.countDocuments({
        'ccpValidations.status': 'fail',
        updatedAt: { $gte: startOfDay, $lte: endOfDay }
      }),

      // User activity today
      SOPSubmission.aggregate([
        {
          $match: {
            updatedAt: { $gte: startOfDay, $lte: endOfDay }
          }
        },
        {
          $group: {
            _id: '$submittedBy',
            activityCount: { $sum: 1 }
          }
        },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'user'
          }
        },
        {
          $unwind: '$user'
        },
        {
          $project: {
            userName: '$user.name',
            userEmail: '$user.email',
            activityCount: 1
          }
        },
        { $sort: { activityCount: -1 } },
        { $limit: 10 }
      ])
    ]);

    // Get overdue corrections
    const overdueCorrections = await SOPSubmission.find({
      status: 'rejected',
      correctionDeadline: { $lt: new Date() }
    }).populate('submittedBy', 'name email')
      .populate('template', 'title documentNumber')
      .select('documentNumber correctionDeadline reviewComments submittedBy template');

    // Get urgent items (due within 24 hours)
    const urgentItems = await SOPSubmission.find({
      status: 'rejected',
      correctionDeadline: {
        $gte: new Date(),
        $lte: new Date(Date.now() + 24 * 60 * 60 * 1000)
      }
    }).populate('submittedBy', 'name email')
      .populate('template', 'title documentNumber')
      .select('documentNumber correctionDeadline reviewComments submittedBy template');

    const report = {
      reportInfo: {
        type: 'daily',
        date: targetDate.toISOString().split('T')[0],
        generatedAt: new Date().toISOString(),
        generatedBy: req.user.name
      },
      summary: {
        totalSubmissions,
        newSubmissions,
        approvedSubmissions,
        rejectedSubmissions,
        correctedSubmissions,
        pendingSubmissions,
        criticalViolations
      },
      alerts: {
        overdueCorrections: overdueCorrections.length,
        urgentItems: urgentItems.length,
        overdueDetails: overdueCorrections,
        urgentDetails: urgentItems
      },
      activity: {
        topUsers: userActivity
      },
      compliance: {
        approvalRate: totalSubmissions > 0 ? ((approvedSubmissions / totalSubmissions) * 100).toFixed(2) : 0,
        rejectionRate: totalSubmissions > 0 ? ((rejectedSubmissions / totalSubmissions) * 100).toFixed(2) : 0,
        correctionTurnaround: 'TBD' // Could calculate average correction time
      }
    };

    res.status(200).json({
      success: true,
      data: report
    });
  } catch (error) {
    logger.error('Error generating daily report:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to generate daily report',
      error: error.message
    });
  }
};

/**
 * @desc    Generate weekly SOP report
 * @route   GET /api/reports/weekly
 * @access  Private/Admin/USDA
 */
exports.getWeeklyReport = async(req, res) => {
  try {
    const { week, year } = req.query;
    const currentDate = new Date();
    const targetYear = year ? parseInt(year) : currentDate.getFullYear();
    const targetWeek = week ? parseInt(week) : getWeekNumber(currentDate);

    // Calculate week start and end dates
    const weekStart = getDateOfWeek(targetWeek, targetYear);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    // Get weekly trends (daily breakdown)
    const dailyTrends = await SOPSubmission.aggregate([
      {
        $match: {
          createdAt: { $gte: weekStart, $lte: weekEnd }
        }
      },
      {
        $group: {
          _id: {
            day: { $dayOfWeek: '$createdAt' },
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }
          },
          submissions: { $sum: 1 },
          approved: {
            $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
          },
          rejected: {
            $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
          }
        }
      },
      { $sort: { '_id.day': 1 } }
    ]);

    // Get department performance
    const departmentPerformance = await SOPSubmission.aggregate([
      {
        $match: {
          createdAt: { $gte: weekStart, $lte: weekEnd }
        }
      },
      {
        $group: {
          _id: '$department',
          totalSubmissions: { $sum: 1 },
          approved: {
            $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
          },
          rejected: {
            $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
          },
          avgVersion: { $avg: '$version' }
        }
      },
      {
        $project: {
          department: '$_id',
          totalSubmissions: 1,
          approved: 1,
          rejected: 1,
          approvalRate: {
            $cond: [
              { $gt: ['$totalSubmissions', 0] },
              { $multiply: [{ $divide: ['$approved', '$totalSubmissions'] }, 100] },
              0
            ]
          },
          avgVersion: { $round: ['$avgVersion', 2] }
        }
      },
      { $sort: { totalSubmissions: -1 } }
    ]);

    const report = {
      reportInfo: {
        type: 'weekly',
        week: targetWeek,
        year: targetYear,
        weekStart: weekStart.toISOString().split('T')[0],
        weekEnd: weekEnd.toISOString().split('T')[0],
        generatedAt: new Date().toISOString(),
        generatedBy: req.user.name
      },
      trends: {
        dailyBreakdown: dailyTrends
      },
      performance: {
        byDepartment: departmentPerformance
      }
    };

    res.status(200).json({
      success: true,
      data: report
    });
  } catch (error) {
    logger.error('Error generating weekly report:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to generate weekly report',
      error: error.message
    });
  }
};

// Helper functions
function getWeekNumber(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

function getDateOfWeek(week, year) {
  const simple = new Date(year, 0, 1 + (week - 1) * 7);
  const dow = simple.getDay();
  const ISOweekStart = simple;
  if (dow <= 4) {
    ISOweekStart.setDate(simple.getDate() - simple.getDay() + 1);
  } else {
    ISOweekStart.setDate(simple.getDate() + 8 - simple.getDay());
  }
  return ISOweekStart;
}

/**
 * @desc    Generate monthly SOP report
 * @route   GET /api/reports/monthly
 * @access  Private/Admin/USDA
 */
exports.getMonthlyReport = async(req, res) => {
  try {
    const { month, year } = req.query;
    const currentDate = new Date();
    const targetYear = year ? parseInt(year) : currentDate.getFullYear();
    const targetMonth = month ? parseInt(month) - 1 : currentDate.getMonth(); // 0-based month

    // Calculate month start and end dates
    const monthStart = new Date(targetYear, targetMonth, 1);
    const monthEnd = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59, 999);

    // Get comprehensive monthly metrics
    const [
      totalSubmissions,
      monthlySubmissions,
      complianceMetrics,
      correctionAnalysis,
      templateUsage,
      userPerformance
    ] = await Promise.all([
      // Total submissions in month
      SOPSubmission.countDocuments({
        createdAt: { $gte: monthStart, $lte: monthEnd }
      }),

      // Monthly submission breakdown
      SOPSubmission.aggregate([
        {
          $match: {
            createdAt: { $gte: monthStart, $lte: monthEnd }
          }
        },
        {
          $group: {
            _id: {
              week: { $week: '$createdAt' },
              status: '$status'
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.week': 1 } }
      ]),

      // Compliance metrics
      SOPSubmission.aggregate([
        {
          $match: {
            createdAt: { $gte: monthStart, $lte: monthEnd }
          }
        },
        {
          $group: {
            _id: null,
            totalSubmissions: { $sum: 1 },
            approved: {
              $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
            },
            rejected: {
              $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
            },
            avgCorrectionTime: {
              $avg: {
                $cond: [
                  { $and: [{ $ne: ['$resubmissionDate', null] }, { $ne: ['$reviewDate', null] }] },
                  { $divide: [{ $subtract: ['$resubmissionDate', '$reviewDate'] }, 86400000] }, // days
                  null
                ]
              }
            },
            criticalViolations: {
              $sum: { $size: { $ifNull: [{ $filter: { input: '$ccpValidations', cond: { $eq: ['$$this.status', 'fail'] } } }, []] } }
            }
          }
        }
      ]),

      // Correction analysis
      SOPSubmission.aggregate([
        {
          $match: {
            resubmissionDate: { $gte: monthStart, $lte: monthEnd }
          }
        },
        {
          $group: {
            _id: null,
            totalCorrections: { $sum: 1 },
            avgVersions: { $avg: '$version' },
            correctionReasons: { $push: '$reviewComments' }
          }
        }
      ]),

      // Template usage
      SOPSubmission.aggregate([
        {
          $match: {
            createdAt: { $gte: monthStart, $lte: monthEnd }
          }
        },
        {
          $lookup: {
            from: 'soptemplates',
            localField: 'template',
            foreignField: '_id',
            as: 'templateInfo'
          }
        },
        {
          $unwind: '$templateInfo'
        },
        {
          $group: {
            _id: '$template',
            templateTitle: { $first: '$templateInfo.title' },
            documentNumber: { $first: '$templateInfo.documentNumber' },
            usageCount: { $sum: 1 },
            approvalRate: {
              $avg: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
            }
          }
        },
        { $sort: { usageCount: -1 } }
      ]),

      // User performance
      SOPSubmission.aggregate([
        {
          $match: {
            createdAt: { $gte: monthStart, $lte: monthEnd }
          }
        },
        {
          $lookup: {
            from: 'users',
            localField: 'submittedBy',
            foreignField: '_id',
            as: 'userInfo'
          }
        },
        {
          $unwind: '$userInfo'
        },
        {
          $group: {
            _id: '$submittedBy',
            userName: { $first: '$userInfo.name' },
            userEmail: { $first: '$userInfo.email' },
            department: { $first: '$userInfo.department' },
            totalSubmissions: { $sum: 1 },
            approved: {
              $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
            },
            rejected: {
              $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
            },
            avgVersion: { $avg: '$version' }
          }
        },
        {
          $project: {
            userName: 1,
            userEmail: 1,
            department: 1,
            totalSubmissions: 1,
            approved: 1,
            rejected: 1,
            approvalRate: {
              $cond: [
                { $gt: ['$totalSubmissions', 0] },
                { $multiply: [{ $divide: ['$approved', '$totalSubmissions'] }, 100] },
                0
              ]
            },
            avgVersion: { $round: ['$avgVersion', 2] }
          }
        },
        { $sort: { totalSubmissions: -1 } }
      ])
    ]);

    const report = {
      reportInfo: {
        type: 'monthly',
        month: targetMonth + 1,
        year: targetYear,
        monthName: monthStart.toLocaleString('default', { month: 'long' }),
        monthStart: monthStart.toISOString().split('T')[0],
        monthEnd: monthEnd.toISOString().split('T')[0],
        generatedAt: new Date().toISOString(),
        generatedBy: req.user.name
      },
      summary: {
        totalSubmissions,
        weeklyBreakdown: monthlySubmissions
      },
      compliance: complianceMetrics[0] || {
        totalSubmissions: 0,
        approved: 0,
        rejected: 0,
        avgCorrectionTime: 0,
        criticalViolations: 0
      },
      corrections: correctionAnalysis[0] || {
        totalCorrections: 0,
        avgVersions: 0,
        correctionReasons: []
      },
      templateAnalysis: templateUsage,
      userPerformance
    };

    res.status(200).json({
      success: true,
      data: report
    });
  } catch (error) {
    logger.error('Error generating monthly report:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to generate monthly report',
      error: error.message
    });
  }
};

/**
 * @desc    Generate quarterly SOP report
 * @route   GET /api/reports/quarterly
 * @access  Private/Admin/USDA
 */
exports.getQuarterlyReport = async(req, res) => {
  try {
    const { quarter, year } = req.query;
    const currentDate = new Date();
    const targetYear = year ? parseInt(year) : currentDate.getFullYear();
    const targetQuarter = quarter ? parseInt(quarter) : Math.ceil((currentDate.getMonth() + 1) / 3);

    // Calculate quarter start and end dates
    const quarterStart = new Date(targetYear, (targetQuarter - 1) * 3, 1);
    const quarterEnd = new Date(targetYear, targetQuarter * 3, 0, 23, 59, 59, 999);

    // Get comprehensive quarterly metrics
    const [
      executiveSummary,
      complianceCertification,
      riskAnalysis,
      trendAnalysis,
      auditReadiness,
      recommendations
    ] = await Promise.all([
      // Executive summary
      SOPSubmission.aggregate([
        {
          $match: {
            createdAt: { $gte: quarterStart, $lte: quarterEnd }
          }
        },
        {
          $group: {
            _id: null,
            totalSubmissions: { $sum: 1 },
            approved: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
            rejected: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
            pending: { $sum: { $cond: [{ $in: ['$status', ['submitted', 'in-review']] }, 1, 0] } },
            avgProcessingTime: {
              $avg: {
                $cond: [
                  { $ne: ['$reviewDate', null] },
                  { $divide: [{ $subtract: ['$reviewDate', '$submissionDate'] }, 86400000] },
                  null
                ]
              }
            },
            totalCorrections: { $sum: { $cond: [{ $gt: ['$version', 1] }, 1, 0] } },
            criticalViolations: {
              $sum: { $size: { $ifNull: [{ $filter: { input: '$ccpValidations', cond: { $eq: ['$$this.status', 'fail'] } } }, []] } }
            }
          }
        }
      ]),

      // Compliance certification metrics
      SOPSubmission.aggregate([
        {
          $match: {
            createdAt: { $gte: quarterStart, $lte: quarterEnd }
          }
        },
        {
          $lookup: {
            from: 'soptemplates',
            localField: 'template',
            foreignField: '_id',
            as: 'templateInfo'
          }
        },
        {
          $unwind: '$templateInfo'
        },
        {
          $group: {
            _id: '$templateInfo.category',
            totalSubmissions: { $sum: 1 },
            approved: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
            complianceRate: {
              $avg: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
            },
            avgCorrectionCycles: { $avg: '$version' }
          }
        },
        {
          $project: {
            category: '$_id',
            totalSubmissions: 1,
            approved: 1,
            complianceRate: { $multiply: ['$complianceRate', 100] },
            avgCorrectionCycles: { $round: ['$avgCorrectionCycles', 2] }
          }
        }
      ]),

      // Risk analysis
      SOPSubmission.aggregate([
        {
          $match: {
            $or: [
              { 'ccpValidations.status': 'fail' },
              { version: { $gt: 2 } },
              { status: 'rejected' }
            ],
            createdAt: { $gte: quarterStart, $lte: quarterEnd }
          }
        },
        {
          $lookup: {
            from: 'soptemplates',
            localField: 'template',
            foreignField: '_id',
            as: 'templateInfo'
          }
        },
        {
          $unwind: '$templateInfo'
        },
        {
          $group: {
            _id: '$templateInfo.title',
            documentNumber: { $first: '$templateInfo.documentNumber' },
            riskCount: { $sum: 1 },
            avgVersion: { $avg: '$version' },
            criticalFailures: {
              $sum: { $size: { $ifNull: [{ $filter: { input: '$ccpValidations', cond: { $eq: ['$$this.status', 'fail'] } } }, []] } }
            }
          }
        },
        { $sort: { riskCount: -1 } },
        { $limit: 10 }
      ]),

      // Trend analysis (monthly breakdown)
      SOPSubmission.aggregate([
        {
          $match: {
            createdAt: { $gte: quarterStart, $lte: quarterEnd }
          }
        },
        {
          $group: {
            _id: {
              month: { $month: '$createdAt' },
              year: { $year: '$createdAt' }
            },
            submissions: { $sum: 1 },
            approved: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
            rejected: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
            avgVersion: { $avg: '$version' }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ]),

      // Audit readiness
      SOPSubmission.aggregate([
        {
          $match: {
            status: 'approved',
            createdAt: { $gte: quarterStart, $lte: quarterEnd }
          }
        },
        {
          $lookup: {
            from: 'soptemplates',
            localField: 'template',
            foreignField: '_id',
            as: 'templateInfo'
          }
        },
        {
          $unwind: '$templateInfo'
        },
        {
          $group: {
            _id: '$templateInfo.category',
            approvedCount: { $sum: 1 },
            avgCompletionTime: {
              $avg: {
                $divide: [{ $subtract: ['$reviewDate', '$submissionDate'] }, 86400000]
              }
            },
            documentsReady: { $sum: 1 }
          }
        }
      ]),

      // Generate recommendations based on data
      SOPSubmission.aggregate([
        {
          $match: {
            createdAt: { $gte: quarterStart, $lte: quarterEnd }
          }
        },
        {
          $group: {
            _id: null,
            highRejectionRate: {
              $avg: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
            },
            highCorrectionRate: {
              $avg: { $cond: [{ $gt: ['$version', 1] }, 1, 0] }
            },
            slowProcessing: {
              $avg: {
                $cond: [
                  { $ne: ['$reviewDate', null] },
                  { $divide: [{ $subtract: ['$reviewDate', '$submissionDate'] }, 86400000] },
                  0
                ]
              }
            }
          }
        }
      ])
    ]);

    // Generate recommendations based on metrics
    const generateRecommendations = (metrics) => {
      const recommendations = [];

      if (metrics.highRejectionRate > 0.3) {
        recommendations.push({
          priority: 'high',
          category: 'training',
          recommendation: 'Implement additional SOP training for staff - rejection rate exceeds 30%',
          impact: 'Reduce rejection rate and improve compliance'
        });
      }

      if (metrics.highCorrectionRate > 0.4) {
        recommendations.push({
          priority: 'medium',
          category: 'process',
          recommendation: 'Review SOP templates and provide clearer guidance - high correction rate detected',
          impact: 'Reduce correction cycles and improve efficiency'
        });
      }

      if (metrics.slowProcessing > 5) {
        recommendations.push({
          priority: 'medium',
          category: 'workflow',
          recommendation: 'Optimize review process - average processing time exceeds 5 days',
          impact: 'Improve turnaround time and operational efficiency'
        });
      }

      return recommendations;
    };

    const report = {
      reportInfo: {
        type: 'quarterly',
        quarter: targetQuarter,
        year: targetYear,
        quarterStart: quarterStart.toISOString().split('T')[0],
        quarterEnd: quarterEnd.toISOString().split('T')[0],
        generatedAt: new Date().toISOString(),
        generatedBy: req.user.name
      },
      executiveSummary: executiveSummary[0] || {},
      complianceCertification,
      riskAnalysis: {
        highRiskSOPs: riskAnalysis
      },
      trends: {
        monthlyBreakdown: trendAnalysis
      },
      auditReadiness,
      recommendations: generateRecommendations(recommendations[0] || {})
    };

    res.status(200).json({
      success: true,
      data: report
    });
  } catch (error) {
    logger.error('Error generating quarterly report:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to generate quarterly report',
      error: error.message
    });
  }
};

/**
 * @desc    Generate yearly SOP report
 * @route   GET /api/reports/yearly
 * @access  Private/Admin/USDA
 */
exports.getYearlyReport = async(req, res) => {
  try {
    const { year } = req.query;
    const currentDate = new Date();
    const targetYear = year ? parseInt(year) : currentDate.getFullYear();

    // Calculate year start and end dates
    const yearStart = new Date(targetYear, 0, 1);
    const yearEnd = new Date(targetYear, 11, 31, 23, 59, 59, 999);

    // Get comprehensive yearly metrics
    const [
      annualSummary,
      quarterlyTrends,
      complianceCertification,
      departmentAnalysis,
      templateEffectiveness,
      userProductivity,
      riskAssessment,
      auditPreparation,
      strategicMetrics
    ] = await Promise.all([
      // Annual summary
      SOPSubmission.aggregate([
        {
          $match: {
            createdAt: { $gte: yearStart, $lte: yearEnd }
          }
        },
        {
          $group: {
            _id: null,
            totalSubmissions: { $sum: 1 },
            approved: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
            rejected: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
            pending: { $sum: { $cond: [{ $in: ['$status', ['submitted', 'in-review']] }, 1, 0] } },
            totalCorrections: { $sum: { $cond: [{ $gt: ['$version', 1] }, 1, 0] } },
            avgProcessingTime: {
              $avg: {
                $cond: [
                  { $ne: ['$reviewDate', null] },
                  { $divide: [{ $subtract: ['$reviewDate', '$submissionDate'] }, 86400000] },
                  null
                ]
              }
            },
            avgCorrectionTime: {
              $avg: {
                $cond: [
                  { $and: [{ $ne: ['$resubmissionDate', null] }, { $ne: ['$reviewDate', null] }] },
                  { $divide: [{ $subtract: ['$resubmissionDate', '$reviewDate'] }, 86400000] },
                  null
                ]
              }
            },
            criticalViolations: {
              $sum: { $size: { $ifNull: [{ $filter: { input: '$ccpValidations', cond: { $eq: ['$$this.status', 'fail'] } } }, []] } }
            },
            complianceRate: {
              $avg: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
            }
          }
        }
      ]),

      // Quarterly trends
      SOPSubmission.aggregate([
        {
          $match: {
            createdAt: { $gte: yearStart, $lte: yearEnd }
          }
        },
        {
          $group: {
            _id: {
              quarter: {
                $ceil: { $divide: [{ $month: '$createdAt' }, 3] }
              },
              year: { $year: '$createdAt' }
            },
            submissions: { $sum: 1 },
            approved: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
            rejected: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
            corrections: { $sum: { $cond: [{ $gt: ['$version', 1] }, 1, 0] } },
            avgVersion: { $avg: '$version' },
            criticalViolations: {
              $sum: { $size: { $ifNull: [{ $filter: { input: '$ccpValidations', cond: { $eq: ['$$this.status', 'fail'] } } }, []] } }
            }
          }
        },
        {
          $project: {
            quarter: '$_id.quarter',
            year: '$_id.year',
            submissions: 1,
            approved: 1,
            rejected: 1,
            corrections: 1,
            avgVersion: { $round: ['$avgVersion', 2] },
            criticalViolations: 1,
            approvalRate: {
              $cond: [
                { $gt: ['$submissions', 0] },
                { $multiply: [{ $divide: ['$approved', '$submissions'] }, 100] },
                0
              ]
            },
            correctionRate: {
              $cond: [
                { $gt: ['$submissions', 0] },
                { $multiply: [{ $divide: ['$corrections', '$submissions'] }, 100] },
                0
              ]
            }
          }
        },
        { $sort: { year: 1, quarter: 1 } }
      ]),

      // Compliance certification by category
      SOPSubmission.aggregate([
        {
          $match: {
            createdAt: { $gte: yearStart, $lte: yearEnd }
          }
        },
        {
          $lookup: {
            from: 'soptemplates',
            localField: 'template',
            foreignField: '_id',
            as: 'templateInfo'
          }
        },
        {
          $unwind: '$templateInfo'
        },
        {
          $group: {
            _id: '$templateInfo.category',
            totalSubmissions: { $sum: 1 },
            approved: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
            rejected: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
            avgCorrectionCycles: { $avg: '$version' },
            criticalViolations: {
              $sum: { $size: { $ifNull: [{ $filter: { input: '$ccpValidations', cond: { $eq: ['$$this.status', 'fail'] } } }, []] } }
            },
            avgProcessingTime: {
              $avg: {
                $cond: [
                  { $ne: ['$reviewDate', null] },
                  { $divide: [{ $subtract: ['$reviewDate', '$submissionDate'] }, 86400000] },
                  null
                ]
              }
            }
          }
        },
        {
          $project: {
            category: '$_id',
            totalSubmissions: 1,
            approved: 1,
            rejected: 1,
            avgCorrectionCycles: { $round: ['$avgCorrectionCycles', 2] },
            criticalViolations: 1,
            avgProcessingTime: { $round: ['$avgProcessingTime', 2] },
            complianceRate: {
              $cond: [
                { $gt: ['$totalSubmissions', 0] },
                { $multiply: [{ $divide: ['$approved', '$totalSubmissions'] }, 100] },
                0
              ]
            },
            riskScore: {
              $add: [
                { $multiply: [{ $divide: ['$rejected', '$totalSubmissions'] }, 40] },
                { $multiply: [{ $divide: ['$criticalViolations', '$totalSubmissions'] }, 60] }
              ]
            }
          }
        },
        { $sort: { complianceRate: -1 } }
      ]),

      // Department analysis
      SOPSubmission.aggregate([
        {
          $match: {
            createdAt: { $gte: yearStart, $lte: yearEnd }
          }
        },
        {
          $group: {
            _id: '$department',
            totalSubmissions: { $sum: 1 },
            approved: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
            rejected: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
            avgVersion: { $avg: '$version' },
            criticalViolations: {
              $sum: { $size: { $ifNull: [{ $filter: { input: '$ccpValidations', cond: { $eq: ['$$this.status', 'fail'] } } }, []] } }
            }
          }
        },
        {
          $project: {
            department: { $ifNull: ['$_id', 'Unassigned'] },
            totalSubmissions: 1,
            approved: 1,
            rejected: 1,
            avgVersion: { $round: ['$avgVersion', 2] },
            criticalViolations: 1,
            approvalRate: {
              $cond: [
                { $gt: ['$totalSubmissions', 0] },
                { $multiply: [{ $divide: ['$approved', '$totalSubmissions'] }, 100] },
                0
              ]
            },
            performanceScore: {
              $subtract: [
                100,
                {
                  $add: [
                    { $multiply: [{ $divide: ['$rejected', '$totalSubmissions'] }, 30] },
                    { $multiply: [{ $divide: ['$criticalViolations', '$totalSubmissions'] }, 50] },
                    { $multiply: [{ $subtract: ['$avgVersion', 1] }, 20] }
                  ]
                }
              ]
            }
          }
        },
        { $sort: { performanceScore: -1 } }
      ]),

      // Template effectiveness analysis
      SOPSubmission.aggregate([
        {
          $match: {
            createdAt: { $gte: yearStart, $lte: yearEnd }
          }
        },
        {
          $lookup: {
            from: 'soptemplates',
            localField: 'template',
            foreignField: '_id',
            as: 'templateInfo'
          }
        },
        {
          $unwind: '$templateInfo'
        },
        {
          $group: {
            _id: '$template',
            templateTitle: { $first: '$templateInfo.title' },
            documentNumber: { $first: '$templateInfo.documentNumber' },
            category: { $first: '$templateInfo.category' },
            usageCount: { $sum: 1 },
            approvalRate: { $avg: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
            avgCorrectionCycles: { $avg: '$version' },
            criticalFailures: {
              $sum: { $size: { $ifNull: [{ $filter: { input: '$ccpValidations', cond: { $eq: ['$$this.status', 'fail'] } } }, []] } }
            },
            avgProcessingTime: {
              $avg: {
                $cond: [
                  { $ne: ['$reviewDate', null] },
                  { $divide: [{ $subtract: ['$reviewDate', '$submissionDate'] }, 86400000] },
                  null
                ]
              }
            }
          }
        },
        {
          $project: {
            templateTitle: 1,
            documentNumber: 1,
            category: 1,
            usageCount: 1,
            approvalRate: { $multiply: ['$approvalRate', 100] },
            avgCorrectionCycles: { $round: ['$avgCorrectionCycles', 2] },
            criticalFailures: 1,
            avgProcessingTime: { $round: ['$avgProcessingTime', 2] },
            effectivenessScore: {
              $subtract: [
                100,
                {
                  $add: [
                    { $multiply: [{ $subtract: [1, '$approvalRate'] }, 40] },
                    { $multiply: [{ $subtract: ['$avgCorrectionCycles', 1] }, 30] },
                    { $multiply: [{ $divide: ['$criticalFailures', '$usageCount'] }, 30] }
                  ]
                }
              ]
            }
          }
        },
        { $sort: { effectivenessScore: -1 } }
      ]),

      // User productivity analysis
      SOPSubmission.aggregate([
        {
          $match: {
            createdAt: { $gte: yearStart, $lte: yearEnd }
          }
        },
        {
          $lookup: {
            from: 'users',
            localField: 'submittedBy',
            foreignField: '_id',
            as: 'userInfo'
          }
        },
        {
          $unwind: '$userInfo'
        },
        {
          $group: {
            _id: '$submittedBy',
            userName: { $first: '$userInfo.name' },
            userEmail: { $first: '$userInfo.email' },
            userRole: { $first: '$userInfo.role' },
            totalSubmissions: { $sum: 1 },
            approved: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
            rejected: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
            avgVersion: { $avg: '$version' },
            criticalViolations: {
              $sum: { $size: { $ifNull: [{ $filter: { input: '$ccpValidations', cond: { $eq: ['$$this.status', 'fail'] } } }, []] } }
            }
          }
        },
        {
          $project: {
            userName: 1,
            userEmail: 1,
            userRole: 1,
            totalSubmissions: 1,
            approved: 1,
            rejected: 1,
            avgVersion: { $round: ['$avgVersion', 2] },
            criticalViolations: 1,
            approvalRate: {
              $cond: [
                { $gt: ['$totalSubmissions', 0] },
                { $multiply: [{ $divide: ['$approved', '$totalSubmissions'] }, 100] },
                0
              ]
            },
            productivityScore: {
              $add: [
                { $multiply: ['$totalSubmissions', 10] },
                { $multiply: ['$approved', 15] },
                { $multiply: [{ $subtract: [2, '$avgVersion'] }, 10] }
              ]
            }
          }
        },
        { $sort: { productivityScore: -1 } },
        { $limit: 20 }
      ]),

      // Risk assessment
      SOPSubmission.aggregate([
        {
          $match: {
            createdAt: { $gte: yearStart, $lte: yearEnd },
            $or: [
              { 'ccpValidations.status': 'fail' },
              { version: { $gt: 2 } },
              { status: 'rejected' }
            ]
          }
        },
        {
          $lookup: {
            from: 'soptemplates',
            localField: 'template',
            foreignField: '_id',
            as: 'templateInfo'
          }
        },
        {
          $unwind: '$templateInfo'
        },
        {
          $group: {
            _id: {
              category: '$templateInfo.category',
              month: { $month: '$createdAt' }
            },
            riskEvents: { $sum: 1 },
            criticalFailures: {
              $sum: { $size: { $ifNull: [{ $filter: { input: '$ccpValidations', cond: { $eq: ['$$this.status', 'fail'] } } }, []] } }
            }
          }
        },
        {
          $group: {
            _id: '$_id.category',
            totalRiskEvents: { $sum: '$riskEvents' },
            totalCriticalFailures: { $sum: '$criticalFailures' },
            monthlyRiskTrend: {
              $push: {
                month: '$_id.month',
                riskEvents: '$riskEvents'
              }
            }
          }
        },
        { $sort: { totalRiskEvents: -1 } }
      ]),

      // Audit preparation data
      SOPSubmission.aggregate([
        {
          $match: {
            status: 'approved',
            createdAt: { $gte: yearStart, $lte: yearEnd }
          }
        },
        {
          $lookup: {
            from: 'soptemplates',
            localField: 'template',
            foreignField: '_id',
            as: 'templateInfo'
          }
        },
        {
          $unwind: '$templateInfo'
        },
        {
          $group: {
            _id: '$templateInfo.category',
            approvedDocuments: { $sum: 1 },
            avgCompletionTime: {
              $avg: {
                $divide: [{ $subtract: ['$reviewDate', '$submissionDate'] }, 86400000]
              }
            },
            documentsWithSignatures: {
              $sum: { $cond: [{ $gt: [{ $size: '$signatures' }, 0] }, 1, 0] }
            },
            documentsWithAttachments: {
              $sum: { $cond: [{ $gt: [{ $size: '$attachments' }, 0] }, 1, 0] }
            }
          }
        },
        {
          $project: {
            category: '$_id',
            approvedDocuments: 1,
            avgCompletionTime: { $round: ['$avgCompletionTime', 2] },
            documentsWithSignatures: 1,
            documentsWithAttachments: 1,
            auditReadinessScore: {
              $multiply: [
                {
                  $add: [
                    { $divide: ['$documentsWithSignatures', '$approvedDocuments'] },
                    { $divide: ['$documentsWithAttachments', '$approvedDocuments'] }
                  ]
                },
                50
              ]
            }
          }
        },
        { $sort: { auditReadinessScore: -1 } }
      ]),

      // Strategic metrics for planning
      SOPSubmission.aggregate([
        {
          $match: {
            createdAt: { $gte: yearStart, $lte: yearEnd }
          }
        },
        {
          $group: {
            _id: {
              month: { $month: '$createdAt' },
              year: { $year: '$createdAt' }
            },
            submissions: { $sum: 1 },
            approved: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
            rejected: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
            avgProcessingTime: {
              $avg: {
                $cond: [
                  { $ne: ['$reviewDate', null] },
                  { $divide: [{ $subtract: ['$reviewDate', '$submissionDate'] }, 86400000] },
                  null
                ]
              }
            }
          }
        },
        {
          $project: {
            month: '$_id.month',
            year: '$_id.year',
            submissions: 1,
            approved: 1,
            rejected: 1,
            avgProcessingTime: { $round: ['$avgProcessingTime', 2] },
            efficiency: {
              $cond: [
                { $gt: ['$submissions', 0] },
                { $divide: ['$approved', '$submissions'] },
                0
              ]
            }
          }
        },
        { $sort: { year: 1, month: 1 } }
      ])
    ]);

    // Generate strategic recommendations
    const generateStrategicRecommendations = (summary, trends) => {
      const recommendations = [];

      if (summary.complianceRate < 0.85) {
        recommendations.push({
          priority: 'critical',
          category: 'compliance',
          recommendation: 'Implement comprehensive compliance improvement program - annual compliance rate below 85%',
          impact: 'Ensure USDA compliance and avoid regulatory issues',
          timeline: 'Immediate - 30 days',
          resources: 'Training team, process improvement specialists'
        });
      }

      if (summary.avgCorrectionTime > 7) {
        recommendations.push({
          priority: 'high',
          category: 'efficiency',
          recommendation: 'Streamline correction process - average correction time exceeds 7 days',
          impact: 'Improve operational efficiency and reduce delays',
          timeline: '60 days',
          resources: 'Process automation tools, workflow optimization'
        });
      }

      if (summary.criticalViolations > 10) {
        recommendations.push({
          priority: 'high',
          category: 'safety',
          recommendation: 'Enhance critical control point monitoring - high violation count detected',
          impact: 'Improve food safety and reduce compliance risks',
          timeline: '45 days',
          resources: 'Additional monitoring equipment, staff training'
        });
      }

      // Add growth recommendations based on trends
      const lastQuarter = trends[trends.length - 1];
      if (lastQuarter && lastQuarter.submissions > 50) {
        recommendations.push({
          priority: 'medium',
          category: 'capacity',
          recommendation: 'Consider expanding review team capacity - high submission volume detected',
          impact: 'Maintain processing times as volume grows',
          timeline: '90 days',
          resources: 'Additional review staff, process automation'
        });
      }

      return recommendations;
    };

    const report = {
      reportInfo: {
        type: 'yearly',
        year: targetYear,
        yearStart: yearStart.toISOString().split('T')[0],
        yearEnd: yearEnd.toISOString().split('T')[0],
        generatedAt: new Date().toISOString(),
        generatedBy: req.user.name
      },
      executiveSummary: annualSummary[0] || {},
      quarterlyTrends,
      complianceCertification,
      departmentAnalysis,
      templateEffectiveness,
      userProductivity,
      riskAssessment,
      auditPreparation,
      strategicMetrics,
      strategicRecommendations: generateStrategicRecommendations(
        annualSummary[0] || {},
        quarterlyTrends,
        complianceCertification
      )
    };

    res.status(200).json({
      success: true,
      data: report
    });
  } catch (error) {
    logger.error('Error generating yearly report:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to generate yearly report',
      error: error.message
    });
  }
};
