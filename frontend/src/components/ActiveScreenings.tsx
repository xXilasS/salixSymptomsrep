import React, { useState, useEffect } from 'react';
import mockSymptomScreeningApi, { ScreeningSession } from '../services/mockSymptomScreeningApi';

interface ActiveScreeningsProps {
  user: any;
}

const ActiveScreenings: React.FC<ActiveScreeningsProps> = ({ user }) => {
  const [activeSessions, setActiveSessions] = useState<ScreeningSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadActiveSessions();
  }, [user]);

  const loadActiveSessions = async () => {
    try {
      setLoading(true);
      // Get all sessions and filter for active ones
      const allSessions = await mockSymptomScreeningApi.getSessions(user._id);
      const active = allSessions.filter(session => session.status === 'active');
      setActiveSessions(active);
    } catch (error) {
      console.error('Error loading active sessions:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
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
            <h1 className="text-2xl font-bold text-gray-900">Active Screenings</h1>
            <p className="text-gray-600 mt-1">Continue or manage ongoing screening sessions</p>
          </div>
          <div className="flex items-center space-x-2">
            <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
              {activeSessions.length} Active
            </span>
            <i className="fas fa-play-circle text-teal-600 text-xl"></i>
          </div>
        </div>

        {activeSessions.length === 0 ? (
          <div className="text-center py-12">
            <i className="fas fa-clipboard-check text-gray-400 text-4xl mb-4"></i>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Active Screenings</h3>
            <p className="text-gray-600 mb-4">Start a new screening to see it here</p>
            <button className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition-colors">
              Start New Screening
            </button>
          </div>
        ) : (
          <div className="grid gap-4">
            {activeSessions.map((session) => (
              <div key={session.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                      <h3 className="font-medium text-gray-900">Session #{session.id.slice(-8)}</h3>
                      <span className="text-sm text-gray-500">•</span>
                      <span className="text-sm text-gray-600">Started {formatTimeAgo(session.startedAt)}</span>
                    </div>
                    <div className="mt-2 flex items-center space-x-4 text-sm text-gray-600">
                      <span>Guide: {session.guideId}</span>
                      <span>•</span>
                      <span>Progress: {session.answers.length} questions answered</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button className="bg-teal-600 text-white px-3 py-1 rounded text-sm hover:bg-teal-700 transition-colors">
                      Continue
                    </button>
                    <button className="text-gray-400 hover:text-red-600 transition-colors">
                      <i className="fas fa-times"></i>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ActiveScreenings;
