/**
 * AI Compliance Insights Component
 * Displays AI-powered compliance analysis for SOP submissions
 * Can analyze either a saved submission by ID or directly analyze form data
 */
import React, { useEffect, useState } from 'react';
import aiAnalyticsService, { AIAnalysis } from '../services/aiAnalytics.service';

interface AIComplianceInsightsProps {
  submissionId?: string;
  formData?: any;
  templateType?: string;
  onReanalyze?: () => void;
}

const AIComplianceInsights: React.FC<AIComplianceInsightsProps> = ({ 
  submissionId,
  formData,
  templateType = 'standard',
  onReanalyze
}) => {
  const [insights, setInsights] = useState<AIAnalysis | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);

  // Fetch insights when component mounts or submissionId/formData changes
  useEffect(() => {
    const fetchInsights = async () => {
      try {
        setLoading(true);
        setError(null);
        
        let response;
        
        if (submissionId) {
          // Get analysis for existing submission
          response = await aiAnalyticsService.getSubmissionAnalysis(submissionId);
        } else if (formData) {
          // Analyze form data directly
          response = await aiAnalyticsService.analyzeFormData(formData, templateType);
        } else {
          // No data to analyze
          setLoading(false);
          return;
        }
        
        setInsights(response.data);
      } catch (err) {
        console.error('Error fetching AI insights:', err);
        setError('Unable to load compliance insights. Please try again later.');
      } finally {
        setLoading(false);
      }
    };
    
    if (submissionId || formData) {
      fetchInsights();
    } else {
      setLoading(false);
    }
  }, [submissionId, formData, templateType]);

  // Trigger reanalysis
  const handleReanalyze = async () => {
    try {
      setAnalyzing(true);
      setError(null);
      
      let response;
      
      if (submissionId) {
        // Reanalyze existing submission
        response = await aiAnalyticsService.analyzeSubmission(submissionId);
      } else if (formData) {
        // Analyze form data directly
        response = await aiAnalyticsService.analyzeFormData(formData, templateType);
      } else {
        throw new Error('No data to analyze');
      }
      
      setInsights(response.data);
      
      if (onReanalyze) {
        onReanalyze();
      }
    } catch (err) {
      console.error('Error analyzing data:', err);
      setError('Unable to analyze data. Please try again later.');
    } finally {
      setAnalyzing(false);
    }
  };

  // Render loading state
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-4 mb-4 animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-3/4 mb-4"></div>
        <div className="h-4 bg-gray-200 rounded w-1/2 mb-3"></div>
        <div className="h-4 bg-gray-200 rounded w-5/6 mb-3"></div>
        <div className="h-4 bg-gray-200 rounded w-4/6 mb-3"></div>
      </div>
    );
  }

  // Render error state
  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-md p-4 mb-4 border-l-4 border-red-500">
        <h3 className="text-lg font-semibold text-gray-800 mb-2">AI Compliance Insights</h3>
        <p className="text-red-600">{error}</p>
        <button 
          onClick={handleReanalyze}
          disabled={analyzing}
          className="mt-3 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors disabled:bg-blue-300"
        >
          {analyzing ? 'Analyzing...' : 'Try Again'}
        </button>
      </div>
    );
  }

  // Render when no insights available
  if (!insights) {
    return (
      <div className="bg-white rounded-lg shadow-md p-4 mb-4">
        <h3 className="text-lg font-semibold text-gray-800 mb-2">AI Compliance Insights</h3>
        <p className="text-gray-600">No compliance analysis available for this submission.</p>
        <button 
          onClick={handleReanalyze}
          disabled={analyzing}
          className="mt-3 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors disabled:bg-blue-300"
        >
          {analyzing ? 'Analyzing...' : 'Analyze Now'}
        </button>
      </div>
    );
  }

  // Helper function to get color based on compliance score
  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  // Helper function to get background color based on compliance score
  const getScoreBgColor = (score: number) => {
    if (score >= 90) return 'bg-green-100';
    if (score >= 70) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  // Render insights
  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-800">AI Compliance Insights</h3>
        <button 
          onClick={handleReanalyze}
          disabled={analyzing}
          className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors disabled:bg-blue-300"
        >
          {analyzing ? 'Analyzing...' : 'Reanalyze'}
        </button>
      </div>
      
      {/* Compliance Score */}
      <div className="flex items-center mb-4">
        <div className={`text-3xl font-bold ${getScoreColor(insights.complianceScore)} mr-3`}>
          {insights.complianceScore}%
        </div>
        <div className="flex-1">
          <div className="h-4 w-full bg-gray-200 rounded-full">
            <div 
              className={`h-4 rounded-full ${getScoreBgColor(insights.complianceScore)}`} 
              style={{ width: `${insights.complianceScore}%` }}
            ></div>
          </div>
          <div className="text-sm text-gray-600 mt-1">
            Compliance Score
          </div>
        </div>
      </div>
      
      {/* Anomaly Detection */}
      {insights.anomalyDetection && insights.anomalyDetection.isAnomaly && (
        <div className="bg-red-50 border-l-4 border-red-500 p-3 mb-4">
          <div className="flex items-center">
            <svg className="h-5 w-5 text-red-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <span className="font-medium text-red-700">Anomaly Detected</span>
          </div>
          <p className="text-sm text-red-700 mt-1">
            This submission contains unusual patterns that may require additional verification.
            <span className="block mt-1">
              Confidence: {insights.anomalyDetection.confidenceScore}%
            </span>
          </p>
        </div>
      )}
      
      {/* Risk Factors */}
      {insights.riskFactors && insights.riskFactors.length > 0 && (
        <div className="mb-4">
          <h4 className="font-medium text-gray-800 mb-2">Risk Factors</h4>
          <ul className="list-disc list-inside text-gray-700">
            {insights.riskFactors.map((factor, index) => (
              <li key={index} className="mb-1">{factor}</li>
            ))}
          </ul>
        </div>
      )}
      
      {/* Recommendations */}
      {insights.recommendations && insights.recommendations.length > 0 && (
        <div className="mb-4">
          <h4 className="font-medium text-gray-800 mb-2">Recommendations</h4>
          <ul className="list-disc list-inside text-gray-700">
            {insights.recommendations.map((recommendation, index) => (
              <li key={index} className="mb-1">{recommendation}</li>
            ))}
          </ul>
        </div>
      )}
      
      {/* Analysis Timestamp */}
      <div className="text-xs text-gray-500 mt-4">
        Analysis performed: {new Date(insights.analyzedAt).toLocaleString()}
        {insights.version && ` • Version ${insights.version}`}
      </div>
    </div>
  );
};

export default AIComplianceInsights;