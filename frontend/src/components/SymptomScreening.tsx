import React, { useState, useEffect } from 'react';
import { showSuccessAlert, showErrorAlert, showWarningAlert } from './AlertManager';
import ScreeningGuideList from './screening/ScreeningGuideList';
import ScreeningSession from './screening/ScreeningSession';
import ScreeningResults from './screening/ScreeningResults';
import ScreeningDashboard from './screening/ScreeningDashboard';
import mockSymptomScreeningApi from '../services/mockSymptomScreeningApi';

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  tenant: string;
}

interface SymptomScreeningProps {
  user: User;
}

type ScreeningView = 'dashboard' | 'guides' | 'active-session' | 'results' | 'analytics';

interface ActiveSession {
  sessionId: string;
  guideId: string;
  guideTitle: string;
  status: string;
  currentQuestionId?: string;
}

const SymptomScreening: React.FC<SymptomScreeningProps> = ({ user }) => {
  const [currentView, setCurrentView] = useState<ScreeningView>('dashboard');
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [loading, setLoading] = useState(false);

  // Check for any active sessions on component mount
  useEffect(() => {
    checkForActiveSessions();
  }, []);

  const checkForActiveSessions = async () => {
    try {
      // This would check for any incomplete sessions for the current user
      // For now, we'll skip this check
    } catch (error) {
      console.error('Error checking for active sessions:', error);
    }
  };

  const handleStartScreening = (guideId: string, guideTitle: string) => {
    setActiveSession({
      sessionId: '', // Will be set when session is created
      guideId,
      guideTitle,
      status: 'starting'
    });
    setCurrentView('active-session');
  };

  const handleSessionCreated = (sessionId: string) => {
    if (activeSession) {
      setActiveSession({
        ...activeSession,
        sessionId,
        status: 'in-progress'
      });
    }
  };

  const handleSessionCompleted = () => {
    setActiveSession(null);
    setCurrentView('results');
    showSuccessAlert('Screening completed successfully');
  };

  const handleSessionAbandoned = () => {
    setActiveSession(null);
    setCurrentView('dashboard');
    showWarningAlert('Screening session was abandoned');
  };

  const renderCurrentView = () => {
    switch (currentView) {
      case 'dashboard':
        return (
          <ScreeningDashboard
            user={user}
            onStartScreening={() => setCurrentView('guides')}
            onViewResults={() => setCurrentView('results')}
            onViewAnalytics={() => setCurrentView('analytics')}
          />
        );

      case 'guides':
        return (
          <ScreeningGuideList
            user={user}
            onSelectGuide={handleStartScreening}
            onBack={() => setCurrentView('dashboard')}
          />
        );

      case 'active-session':
        return activeSession ? (
          <ScreeningSession
            user={user}
            guideId={activeSession.guideId}
            guideTitle={activeSession.guideTitle}
            sessionId={activeSession.sessionId}
            onSessionCreated={handleSessionCreated}
            onSessionCompleted={handleSessionCompleted}
            onSessionAbandoned={handleSessionAbandoned}
          />
        ) : (
          <div className="p-8 text-center">
            <p className="text-gray-600">No active session found</p>
            <button
              onClick={() => setCurrentView('dashboard')}
              className="mt-4 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700"
            >
              Return to Dashboard
            </button>
          </div>
        );

      case 'results':
        return (
          <ScreeningResults
            user={user}
            onBack={() => setCurrentView('dashboard')}
          />
        );

      case 'analytics':
        return (
          <div className="p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Screening Analytics</h2>
              <button
                onClick={() => setCurrentView('dashboard')}
                className="px-4 py-2 text-gray-600 hover:text-gray-800"
              >
                <i className="fas fa-arrow-left mr-2"></i>
                Back to Dashboard
              </button>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <p className="text-gray-600">Analytics dashboard coming soon...</p>
            </div>
          </div>
        );

      default:
        return (
          <div className="p-8 text-center">
            <p className="text-gray-600">Unknown view</p>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <i className="fas fa-stethoscope text-2xl text-teal-600 mr-3"></i>
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">
                  Symptom Screening
                </h1>
                <p className="text-sm text-gray-500">
                  {currentView === 'dashboard' && 'Overview and quick actions'}
                  {currentView === 'guides' && 'Select a screening guide'}
                  {currentView === 'active-session' && 'Active screening session'}
                  {currentView === 'results' && 'Screening results and history'}
                  {currentView === 'analytics' && 'Analytics and reporting'}
                </p>
              </div>
            </div>

            {/* Navigation breadcrumbs */}
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <button
                onClick={() => setCurrentView('dashboard')}
                className={`hover:text-teal-600 ${currentView === 'dashboard' ? 'text-teal-600 font-medium' : ''}`}
              >
                Dashboard
              </button>
              {currentView !== 'dashboard' && (
                <>
                  <i className="fas fa-chevron-right text-xs"></i>
                  <span className="text-gray-900 font-medium capitalize">
                    {currentView.replace('-', ' ')}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {renderCurrentView()}
      </div>

      {/* Active Session Indicator */}
      {activeSession && currentView !== 'active-session' && (
        <div className="fixed bottom-4 right-4 bg-teal-600 text-white px-4 py-2 rounded-lg shadow-lg">
          <div className="flex items-center">
            <i className="fas fa-play-circle mr-2"></i>
            <span className="text-sm">Active screening session</span>
            <button
              onClick={() => setCurrentView('active-session')}
              className="ml-3 text-xs bg-teal-700 px-2 py-1 rounded hover:bg-teal-800"
            >
              Resume
            </button>
          </div>
        </div>
      )}

      {/* Loading Overlay */}
      {loading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 flex items-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-teal-600 mr-3"></div>
            <span className="text-gray-700">Loading...</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default SymptomScreening;
