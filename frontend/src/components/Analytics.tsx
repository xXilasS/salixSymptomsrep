import React, { useState, useEffect } from 'react';
import mockSymptomScreeningApi from '../services/mockSymptomScreeningApi';

interface AnalyticsProps {
  user: any;
}

const Analytics: React.FC<AnalyticsProps> = ({ user }) => {
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, [user]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const data = await mockSymptomScreeningApi.getDashboardAnalytics();
      setAnalytics(data);
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Analytics Dashboard</h1>
            <p className="text-gray-600 mt-1">Comprehensive screening performance metrics</p>
          </div>
          <div className="flex items-center space-x-2">
            <i className="fas fa-chart-line text-teal-600 text-xl"></i>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm">Total Sessions</p>
                <p className="text-2xl font-bold">{analytics?.totalSessions || 0}</p>
              </div>
              <i className="fas fa-clipboard-check text-blue-200 text-2xl"></i>
            </div>
          </div>

          <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-lg p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm">Completed</p>
                <p className="text-2xl font-bold">{analytics?.completedSessions || 0}</p>
              </div>
              <i className="fas fa-check-circle text-green-200 text-2xl"></i>
            </div>
          </div>

          <div className="bg-gradient-to-r from-yellow-500 to-yellow-600 rounded-lg p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-yellow-100 text-sm">Success Rate</p>
                <p className="text-2xl font-bold">{analytics?.successRate || '0%'}</p>
              </div>
              <i className="fas fa-percentage text-yellow-200 text-2xl"></i>
            </div>
          </div>

          <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm">Avg Duration</p>
                <p className="text-2xl font-bold">{analytics?.avgDuration || '0m'}</p>
              </div>
              <i className="fas fa-clock text-purple-200 text-2xl"></i>
            </div>
          </div>
        </div>

        {/* Risk Distribution */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-gray-50 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Risk Level Distribution</h3>
            <div className="space-y-3">
              {analytics?.riskDistribution && Object.entries(analytics.riskDistribution).map(([risk, count]: [string, any]) => (
                <div key={risk} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className={`w-3 h-3 rounded-full ${
                      risk === 'critical' ? 'bg-red-500' :
                      risk === 'high' ? 'bg-orange-500' :
                      risk === 'moderate' ? 'bg-yellow-500' :
                      risk === 'low' ? 'bg-blue-500' : 'bg-green-500'
                    }`}></div>
                    <span className="text-sm font-medium text-gray-700 capitalize">{risk}</span>
                  </div>
                  <span className="text-sm text-gray-600">{count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Disposition Breakdown</h3>
            <div className="space-y-3">
              {analytics?.dispositionBreakdown && Object.entries(analytics.dispositionBreakdown).map(([disposition, count]: [string, any]) => (
                <div key={disposition} className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">{disposition.replace(/_/g, ' ')}</span>
                  <span className="text-sm text-gray-600">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-gray-50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Screening Activity</h3>
          <div className="space-y-3">
            {analytics?.recentSessions?.slice(0, 5).map((session: any, index: number) => (
              <div key={index} className="flex items-center justify-between py-2 border-b border-gray-200 last:border-b-0">
                <div className="flex items-center space-x-3">
                  <div className={`w-2 h-2 rounded-full ${
                    session.status === 'completed' ? 'bg-green-500' : 
                    session.status === 'active' ? 'bg-blue-500' : 'bg-gray-400'
                  }`}></div>
                  <span className="text-sm text-gray-700">Session #{session.id.slice(-8)}</span>
                </div>
                <div className="flex items-center space-x-4 text-xs text-gray-500">
                  <span>{session.guideId}</span>
                  <span>{new Date(session.startedAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
