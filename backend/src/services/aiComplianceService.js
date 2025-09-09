/**
 * AI Compliance Service
 * Provides AI-powered compliance analysis for SOP submissions
 */
const ComplianceAnalyzer = require('../utils/complianceAnalyzer');
const SOPSubmission = require('../models/SOPSubmission');

class AIComplianceService {
  constructor() {
    this.analyzer = new ComplianceAnalyzer();
  }

  /**
   * Analyzes a specific SOP submission
   * @param {string} submissionId - The ID of the submission to analyze
   * @returns {Object} Analysis results
   */
  async analyzeSubmission(submissionId) {
    try {
      // Get the submission from the database
      const submission = await SOPSubmission.findById(submissionId)
        .populate('template')
        .populate('submittedBy', 'name email');

      if (!submission) {
        throw new Error('Submission not found');
      }

      // Run the analysis
      const analysisResults = await this.analyzer.analyzeSubmission(submission);

      // Update the submission with the analysis results
      submission.aiAnalysis = analysisResults;
      submission.aiAnalysis._analyzed = true;

      // Save the updated submission
      await submission.save();

      return analysisResults;
    } catch (error) {
      console.error('Error in AI compliance service:', error);
      throw new Error(`AI compliance analysis failed: ${error.message}`);
    }
  }

  /**
   * Analyzes multiple SOP submissions
   * @param {Object} filters - Filters to select submissions
   * @returns {Array} Analysis results for each submission
   */
  async analyzeMultipleSubmissions(filters = {}) {
    try {
      // Get submissions matching the filters
      const submissions = await SOPSubmission.find(filters)
        .populate('template')
        .populate('submittedBy', 'name email');

      const results = [];

      // Analyze each submission
      for (const submission of submissions) {
        const analysisResults = await this.analyzer.analyzeSubmission(submission);

        // Update the submission with the analysis results
        submission.aiAnalysis = analysisResults;
        submission.aiAnalysis._analyzed = true;
        await submission.save();

        results.push({
          submissionId: submission._id,
          templateName: submission.template ? submission.template.name : 'Unknown',
          submittedBy: submission.submittedBy ? submission.submittedBy.name : 'Unknown',
          status: submission.status,
          complianceScore: analysisResults.complianceScore,
          riskFactors: analysisResults.riskFactors,
          isAnomaly: analysisResults.anomalyDetection.isAnomaly
        });
      }

      return results;
    } catch (error) {
      console.error('Error in batch AI compliance analysis:', error);
      throw new Error(`Batch AI compliance analysis failed: ${error.message}`);
    }
  }

  /**
   * Gets compliance trends across submissions
   * @param {Object} filters - Filters to select submissions
   * @returns {Object} Compliance trend analysis
   */
  async getComplianceTrends(filters = {}) {
    try {
      // Get submissions with AI analysis
      const submissions = await SOPSubmission.find({
        ...filters,
        'aiAnalysis._analyzed': true
      }).sort({ createdAt: 1 });

      if (submissions.length === 0) {
        return {
          averageComplianceScore: 0,
          complianceTrend: 'neutral',
          commonRiskFactors: [],
          anomalyRate: 0,
          submissionsAnalyzed: 0
        };
      }

      // Calculate average compliance score
      const totalScore = submissions.reduce((sum, sub) =>
        sum + (sub.aiAnalysis ? sub.aiAnalysis.complianceScore : 0), 0);
      const averageComplianceScore = Math.round(totalScore / submissions.length);

      // Determine compliance trend
      let complianceTrend = 'neutral';
      if (submissions.length >= 3) {
        const firstHalf = submissions.slice(0, Math.floor(submissions.length / 2));
        const secondHalf = submissions.slice(Math.floor(submissions.length / 2));

        const firstHalfAvg = firstHalf.reduce((sum, sub) =>
          sum + (sub.aiAnalysis ? sub.aiAnalysis.complianceScore : 0), 0) / firstHalf.length;
        const secondHalfAvg = secondHalf.reduce((sum, sub) =>
          sum + (sub.aiAnalysis ? sub.aiAnalysis.complianceScore : 0), 0) / secondHalf.length;

        if (secondHalfAvg > firstHalfAvg + 5) {
          complianceTrend = 'improving';
        } else if (secondHalfAvg < firstHalfAvg - 5) {
          complianceTrend = 'declining';
        }
      }

      // Find common risk factors
      const riskFactorCounts = {};
      submissions.forEach(sub => {
        if (sub.aiAnalysis && sub.aiAnalysis.riskFactors) {
          sub.aiAnalysis.riskFactors.forEach(factor => {
            riskFactorCounts[factor] = (riskFactorCounts[factor] || 0) + 1;
          });
        }
      });

      const commonRiskFactors = Object.entries(riskFactorCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([factor, count]) => ({
          factor,
          count,
          percentage: Math.round((count / submissions.length) * 100)
        }));

      // Calculate anomaly rate
      const anomalyCount = submissions.filter(sub =>
        sub.aiAnalysis &&
        sub.aiAnalysis.anomalyDetection &&
        sub.aiAnalysis.anomalyDetection.isAnomaly
      ).length;
      const anomalyRate = Math.round((anomalyCount / submissions.length) * 100);

      return {
        averageComplianceScore,
        complianceTrend,
        commonRiskFactors,
        anomalyRate,
        submissionsAnalyzed: submissions.length
      };
    } catch (error) {
      console.error('Error getting compliance trends:', error);
      throw new Error(`Compliance trend analysis failed: ${error.message}`);
    }
  }
}

module.exports = new AIComplianceService();
