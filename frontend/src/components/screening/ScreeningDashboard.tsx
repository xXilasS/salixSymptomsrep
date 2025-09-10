import React, { useState, useEffect } from 'react';
import mockSymptomScreeningApi from '../../services/mockSymptomScreeningApi';

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  tenant: string;
}

interface ScreeningDashboardProps {
  user: User;
  onStartScreening: () => void;
  onViewResults: () => void;
  onViewAnalytics: () => void;
}

interface DashboardStats {
  summary: {
    totalSessions: number;
    totalResults: number;
    completionRate: number;
  };
  sessionStats: Array<{ _id: string; count: number }>;
  dispositionStats: Array<{ _id: string; count: number }>;
  riskStats: Array<{ _id: string; count: number }>;
}

const ScreeningDashboard: React.FC<ScreeningDashboardProps> = ({
  user,
  onStartScreening,
  onViewResults,
  onViewAnalytics
}) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      const data = await mockSymptomScreeningApi.getDashboardAnalytics();
      setStats({
        summary: {
          totalSessions: data.totalSessions,
          totalResults: data.completedSessions,
          completionRate: data.completionRate
        },
        sessionStats: [
          { _id: 'completed', count: data.completedSessions },
          { _id: 'active', count: data.activeSessions }
        ],
        dispositionStats: Object.entries(data.riskDistribution).map(([key, value]) => ({
          _id: key,
          count: value as number
        })),
        riskStats: Object.entries(data.riskDistribution).map(([key, value]) => ({
          _id: key,
          count: value as number
        }))
      });
      setError(null);
    } catch (err: any) {
      console.error('Error fetching dashboard stats:', err);
      setError('Failed to load dashboard statistics');
      // Set mock data for development
      setStats({
        summary: {
          totalSessions: 45,
          totalResults: 42,
          completionRate: 93
        },
        sessionStats: [
          { _id: 'completed', count: 42 },
          { _id: 'abandoned', count: 3 }
        ],
        dispositionStats: [
          { _id: 'routine', count: 25 },
          { _id: 'urgent', count: 12 },
          { _id: 'emergency', count: 3 },
          { _id: 'compliance-pass', count: 2 }
        ],
        riskStats: [
          { _id: 'low', count: 20 },
          { _id: 'moderate', count: 15 },
          { _id: 'high', count: 5 },
          { _id: 'critical', count: 2 }
        ]
      });
    } finally {
      setLoading(false);
    }
  };

  const getDispositionColor = (disposition: string) => {
    switch (disposition) {
      case 'emergency': return 'text-red-600 bg-red-100';
      case 'urgent': return 'text-orange-600 bg-orange-100';
      case 'routine': return 'text-blue-600 bg-blue-100';
      case 'compliance-pass': return 'text-green-600 bg-green-100';
      case 'compliance-fail': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'critical': return 'text-red-600 bg-red-100';
      case 'high': return 'text-orange-600 bg-orange-100';
      case 'moderate': return 'text-yellow-600 bg-yellow-100';
      case 'low': return 'text-blue-600 bg-blue-100';
      case 'minimal': return 'text-green-600 bg-green-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
        <span className="ml-3 text-gray-600">Loading dashboard...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-teal-500 to-blue-600 rounded-lg shadow-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2">Welcome, {user.name}</h2>
            <p className="text-teal-100">
              Ready to conduct symptom screenings and ensure compliance
            </p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold">
              {stats?.summary.completionRate || 0}%
            </div>
            <div className="text-sm text-teal-100">Completion Rate</div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <button
          onClick={onStartScreening}
          className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow text-left group"
        >
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-teal-100 rounded-lg flex items-center justify-center group-hover:bg-teal-200 transition-colors">
                <i className="fas fa-plus text-teal-600 text-xl"></i>
              </div>
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900">New Screening</h3>
              <p className="text-sm text-gray-600">Start a new symptom screening</p>
            </div>
          </div>
        </button>

        <button
          onClick={onViewResults}
          className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow text-left group"
        >
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                <i className="fas fa-clipboard-list text-blue-600 text-xl"></i>
              </div>
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900">View Results</h3>
              <p className="text-sm text-gray-600">Review screening history</p>
            </div>
          </div>
        </button>

        <button
          onClick={onViewAnalytics}
          className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow text-left group"
        >
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center group-hover:bg-purple-200 transition-colors">
                <i className="fas fa-chart-bar text-purple-600 text-xl"></i>
              </div>
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900">Analytics</h3>
              <p className="text-sm text-gray-600">View reports and trends</p>
            </div>
          </div>
        </button>
      </div>

      {/* Statistics Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Summary Stats */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Summary Statistics</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-teal-600">
                {stats?.summary.totalSessions || 0}
              </div>
              <div className="text-sm text-gray-600">Total Sessions</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {stats?.summary.totalResults || 0}
              </div>
              <div className="text-sm text-gray-600">Completed</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {stats?.summary.completionRate || 0}%
              </div>
              <div className="text-sm text-gray-600">Success Rate</div>
            </div>
          </div>
        </div>

        {/* Session Status */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Session Status</h3>
          <div className="space-y-3">
            {stats?.sessionStats.map((stat) => (
              <div key={stat._id} className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className={`w-3 h-3 rounded-full mr-3 ${
                    stat._id === 'completed' ? 'bg-green-500' :
                    stat._id === 'in-progress' ? 'bg-blue-500' :
                    stat._id === 'abandoned' ? 'bg-red-500' : 'bg-gray-500'
                  }`}></div>
                  <span className="text-sm text-gray-700 capitalize">
                    {stat._id.replace('-', ' ')}
                  </span>
                </div>
                <span className="text-sm font-semibold text-gray-900">{stat.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Disposition and Risk Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Disposition Stats */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Disposition Breakdown</h3>
          <div className="space-y-3">
            {stats?.dispositionStats.map((stat) => (
              <div key={stat._id} className="flex items-center justify-between">
                <div className="flex items-center">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDispositionColor(stat._id)}`}>
                    {stat._id.replace('-', ' ').toUpperCase()}
                  </span>
                </div>
                <span className="text-sm font-semibold text-gray-900">{stat.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Risk Level Stats */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Risk Level Distribution</h3>
          <div className="space-y-3">
            {stats?.riskStats.map((stat) => (
              <div key={stat._id} className="flex items-center justify-between">
                <div className="flex items-center">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRiskColor(stat._id)}`}>
                    {stat._id.toUpperCase()}
                  </span>
                </div>
                <span className="text-sm font-semibold text-gray-900">{stat.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex">
            <i className="fas fa-exclamation-triangle text-yellow-400 mr-3 mt-0.5"></i>
            <div>
              <h3 className="text-sm font-medium text-yellow-800">Notice</h3>
              <p className="text-sm text-yellow-700 mt-1">{error}</p>
              <p className="text-xs text-yellow-600 mt-1">Showing sample data for demonstration.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScreeningDashboard;
