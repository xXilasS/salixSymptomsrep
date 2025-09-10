import React, { useState, useEffect } from 'react';
import mockSymptomScreeningApi from '../services/mockSymptomScreeningApi';

interface SymptomDashboardProps {
  user: any;
  onViewSubmission?: (submissionId: string) => void;
  onViewAllSubmissions?: () => void;
}

const SymptomDashboard: React.FC<SymptomDashboardProps> = ({ user }) => {
  const [analytics, setAnalytics] = useState<any>(null);
  const [recentSessions, setRecentSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [user]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [analyticsData, sessionsData] = await Promise.all([
        mockSymptomScreeningApi.getDashboardAnalytics(),
        mockSymptomScreeningApi.getSessions(user._id)
      ]);
      
      setAnalytics(analyticsData);
      setRecentSessions(sessionsData.slice(0, 5)); // Get 5 most recent
    } catch (error) {
      console.error('Error loading dashboard data:', error);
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
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-teal-600 to-teal-700 rounded-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Welcome back, {user?.name || 'User'}!</h1>
            <p className="text-teal-100 mt-1">Ready to conduct symptom screenings and ensure compliance</p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold">{analytics?.totalSessions || 0}</div>
            <div className="text-teal-100 text-sm">Total Screenings</div>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Active Sessions</p>
              <p className="text-2xl font-bold text-gray-900">{analytics?.activeSessions || 0}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <i className="fas fa-play-circle text-blue-600 text-xl"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Completed Today</p>
              <p className="text-2xl font-bold text-gray-900">{analytics?.completedToday || 0}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <i className="fas fa-check-circle text-green-600 text-xl"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Success Rate</p>
              <p className="text-2xl font-bold text-gray-900">{analytics?.successRate || '0%'}</p>
            </div>
            <div className="p-3 bg-yellow-100 rounded-lg">
              <i className="fas fa-percentage text-yellow-600 text-xl"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">High Risk Cases</p>
              <p className="text-2xl font-bold text-gray-900">{analytics?.highRiskCases || 0}</p>
            </div>
            <div className="p-3 bg-red-100 rounded-lg">
              <i className="fas fa-exclamation-triangle text-red-600 text-xl"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <div className="p-2 bg-teal-100 rounded-lg">
              <i className="fas fa-plus text-teal-600"></i>
            </div>
            <div className="text-left">
              <div className="font-medium text-gray-900">Start New Screening</div>
              <div className="text-sm text-gray-600">Begin a new symptom assessment</div>
            </div>
          </button>

          <button className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <div className="p-2 bg-blue-100 rounded-lg">
              <i className="fas fa-list-check text-blue-600"></i>
            </div>
            <div className="text-left">
              <div className="font-medium text-gray-900">View Guides</div>
              <div className="text-sm text-gray-600">Browse screening protocols</div>
            </div>
          </button>

          <button className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <div className="p-2 bg-purple-100 rounded-lg">
              <i className="fas fa-chart-line text-purple-600"></i>
            </div>
            <div className="text-left">
              <div className="font-medium text-gray-900">View Analytics</div>
              <div className="text-sm text-gray-600">Check performance metrics</div>
            </div>
          </button>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Screenings</h2>
          <div className="space-y-3">
            {recentSessions.length === 0 ? (
              <div className="text-center py-8">
                <i className="fas fa-clipboard-check text-gray-400 text-3xl mb-2"></i>
                <p className="text-gray-600">No recent screenings</p>
              </div>
            ) : (
              recentSessions.map((session, index) => (
                <div key={index} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-b-0">
                  <div className="flex items-center space-x-3">
                    <div className={`w-2 h-2 rounded-full ${
                      session.status === 'completed' ? 'bg-green-500' : 
                      session.status === 'active' ? 'bg-blue-500' : 'bg-gray-400'
                    }`}></div>
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        Session #{session.id.slice(-8)}
                      </div>
                      <div className="text-xs text-gray-500">
                        {session.guideId} • {new Date(session.startedAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    session.status === 'completed' ? 'bg-green-100 text-green-800' :
                    session.status === 'active' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {session.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Risk Distribution</h2>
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
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">{count}</span>
                  <div className="w-16 bg-gray-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full ${
                        risk === 'critical' ? 'bg-red-500' :
                        risk === 'high' ? 'bg-orange-500' :
                        risk === 'moderate' ? 'bg-yellow-500' :
                        risk === 'low' ? 'bg-blue-500' : 'bg-green-500'
                      }`}
                      style={{ width: `${Math.min((count / analytics.totalSessions) * 100, 100)}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SymptomDashboard;
