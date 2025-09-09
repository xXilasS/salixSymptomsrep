/**
 * Compliance Trends Component
 * Displays AI-powered compliance trend analysis
 */
import React, { useEffect, useState } from 'react';
import aiAnalyticsService, { ComplianceTrend } from '../services/aiAnalytics.service';

interface ComplianceTrendsProps {
  filters?: Record<string, any>;
  refreshTrigger?: number; // Increment to trigger refresh
}

const ComplianceTrends: React.FC<ComplianceTrendsProps> = ({ 
  filters = {},
  refreshTrigger = 0
}) => {
  const [trends, setTrends] = useState<ComplianceTrend | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch trends when component mounts or filters/refreshTrigger changes
  useEffect(() => {
    const fetchTrends = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await aiAnalyticsService.getComplianceTrends(filters);
        setTrends(response.data);
      } catch (err) {
        console.error('Error fetching compliance trends:', err);
        setError('Unable to load compliance trends. Please try again later.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchTrends();
  }, [filters, refreshTrigger]);

  // Render loading state
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-4 mb-4 animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-3/4 mb-4"></div>
        <div className="h-20 bg-gray-200 rounded mb-4"></div>
        <div className="h-4 bg-gray-200 rounded w-1/2 mb-3"></div>
        <div className="h-4 bg-gray-200 rounded w-5/6 mb-3"></div>
      </div>
    );
  }

  // Render error state
  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-md p-4 mb-4 border-l-4 border-red-500">
        <h3 className="text-lg font-semibold text-gray-800 mb-2">Compliance Trends</h3>
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  // Render when no trends available
  if (!trends || trends.submissionsAnalyzed === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-4 mb-4">
        <h3 className="text-lg font-semibold text-gray-800 mb-2">Compliance Trends</h3>
        <p className="text-gray-600">No compliance data available for trend analysis.</p>
      </div>
    );
  }

  // Helper function to get color based on compliance score
  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  // Helper function to get icon and text for trend direction
  const getTrendInfo = (trend: string) => {
    switch (trend) {
      case 'improving':
        return {
          icon: (
            <svg className="h-5 w-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z" clipRule="evenodd" />
            </svg>
          ),
          text: 'Improving',
          color: 'text-green-600'
        };
      case 'declining':
        return {
          icon: (
            <svg className="h-5 w-5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M12 13a1 1 0 100 2h5a1 1 0 001-1v-5a1 1 0 10-2 0v2.586l-4.293-4.293a1 1 0 00-1.414 0L8 9.586l-4.293-4.293a1 1 0 00-1.414 1.414l5 5a1 1 0 001.414 0L11 9.414 14.586 13H12z" clipRule="evenodd" />
            </svg>
          ),
          text: 'Declining',
          color: 'text-red-600'
        };
      default:
        return {
          icon: (
            <svg className="h-5 w-5 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M7 9a1 1 0 011-1h4a1 1 0 110 2H8a1 1 0 01-1-1z" clipRule="evenodd" />
            </svg>
          ),
          text: 'Stable',
          color: 'text-gray-600'
        };
    }
  };

  const trendInfo = getTrendInfo(trends.complianceTrend);

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-4">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">Compliance Trends</h3>
      
      {/* Average Compliance Score */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className={`text-3xl font-bold ${getScoreColor(trends.averageComplianceScore)}`}>
            {trends.averageComplianceScore}%
          </div>
          <div className="text-sm text-gray-600">
            Average Compliance
          </div>
        </div>
        
        <div className="flex items-center">
          {trendInfo.icon}
          <span className={`ml-1 ${trendInfo.color}`}>{trendInfo.text}</span>
        </div>
      </div>
      
      {/* Common Risk Factors */}
      {trends.commonRiskFactors && trends.commonRiskFactors.length > 0 && (
        <div className="mb-4">
          <h4 className="font-medium text-gray-800 mb-2">Common Risk Factors</h4>
          <div className="space-y-2">
            {trends.commonRiskFactors.map((factor, index) => (
              <div key={index} className="flex items-center">
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  <div 
                    className="bg-blue-600 h-2.5 rounded-full" 
                    style={{ width: `${factor.percentage}%` }}
                  ></div>
                </div>
                <span className="ml-2 text-sm text-gray-700 min-w-[40px]">{factor.percentage}%</span>
                <span className="ml-2 text-sm text-gray-700 flex-1">{factor.factor}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* Anomaly Rate */}
      <div className="mb-4">
        <h4 className="font-medium text-gray-800 mb-2">Anomaly Rate</h4>
        <div className="flex items-center">
          <div className="w-full bg-gray-200 rounded-full h-2.5">
            <div 
              className={`h-2.5 rounded-full ${trends.anomalyRate > 20 ? 'bg-red-500' : 'bg-yellow-500'}`}
              style={{ width: `${trends.anomalyRate}%` }}
            ></div>
          </div>
          <span className="ml-2 text-sm text-gray-700">{trends.anomalyRate}%</span>
        </div>
      </div>
      
      {/* Submissions Analyzed */}
      <div className="text-xs text-gray-500 mt-4">
        Based on {trends.submissionsAnalyzed} analyzed submissions
      </div>
    </div>
  );
};

export default ComplianceTrends;