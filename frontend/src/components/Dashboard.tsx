import { useState, useEffect } from 'react';
import sopDataService, { DashboardStats } from '../services/sopData.service';
import { SOPSubmission } from '../types/sop.types';
import printService from '../services/print.service';
import tenantService from '../services/tenant.service';
import templateResolutionService from '../services/templateResolution.service';
import { showSuccessAlert, showErrorAlert, showWarningAlert, showInfoAlert, showAuthorizationErrorAlert } from '../components/AlertManager';
import AnalyticsDashboard from './analytics/AnalyticsDashboard';
import PredictiveInsights from './analytics/PredictiveInsights';
import PerformanceScoring from './analytics/PerformanceScoring';

interface DashboardProps {
  user: any;
  onViewSubmission: (submissionId: string) => void;
  onViewAllSubmissions: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, onViewSubmission, onViewAllSubmissions }) => {
  const [stats, setStats] = useState<DashboardStats>({
    pendingSOPs: 0,
    approvedSOPs: 0,
    revisionSOPs: 0,
    totalSubmissions: 0
  });
  const [recentSOPs, setRecentSOPs] = useState<SOPSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchDashboardData();
    // Initialize tenant configuration for printing
    initializeTenantConfig();
  }, []);

  // Helper function to get readable form type titles using template resolution service
  const getFormTypeTitle = (formType: string): string => {
    return templateResolutionService.getFormTypeTitle(formType);
  };

  const initializeTenantConfig = async () => {
    try {
      await tenantService.fetchTenantConfig();
      console.log('🏢 Tenant configuration loaded for printing:', tenantService.getCurrentTenant().displayName);
    } catch (error) {
      console.error('❌ Failed to load tenant configuration:', error);
    }
  };

  const fetchDashboardData = async () => {
    try {
      // Use unified data service
      const [dashboardStats, recentSubmissions] = await Promise.all([
        sopDataService.getDashboardStats(),
        sopDataService.getRecentSubmissions(5)
      ]);

      setStats(dashboardStats);
      setRecentSOPs(recentSubmissions);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Use unified status badge and icon functions
  const getStatusBadge = (status: string) => {
    return sopDataService.getStatusBadge(status) + ' border';
  };

  const getStatusIcon = (status: string) => {
    return sopDataService.getStatusIcon(status);
  };

  if (loading) {
    return (
      <div className="space-y-8">
        {/* Loading Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-xl shadow-lg p-6 text-white animate-pulse">
          <div className="flex items-center justify-between">
            <div>
              <div className="h-6 bg-white/20 rounded w-48 mb-2"></div>
              <div className="h-4 bg-white/10 rounded w-64"></div>
            </div>
          </div>
        </div>

        {/* Loading Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-xl shadow-lg p-6 animate-pulse">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                  <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-20"></div>
                </div>
                <div className="w-16 h-16 bg-gray-200 rounded-xl"></div>
              </div>
            </div>
          ))}
        </div>

        {/* Loading Table */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
            <div className="h-6 bg-gray-200 rounded w-48 animate-pulse"></div>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center space-x-4 animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-20"></div>
                  <div className="h-4 bg-gray-200 rounded w-32"></div>
                  <div className="h-4 bg-gray-200 rounded w-24"></div>
                  <div className="h-4 bg-gray-200 rounded w-20"></div>
                  <div className="h-6 bg-gray-200 rounded-full w-16"></div>
                  <div className="h-8 bg-gray-200 rounded w-20"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', name: 'Overview', icon: 'fas fa-home' },
    { id: 'analytics', name: 'Analytics', icon: 'fas fa-chart-bar' },
    { id: 'insights', name: 'Insights', icon: 'fas fa-lightbulb' },
    { id: 'performance', name: 'Performance', icon: 'fas fa-trophy' }
  ];

  return (
    <div className="space-y-4 sm:space-y-8 w-full">
      {/* Welcome Header with Tabs */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-lg sm:rounded-xl shadow-lg text-white">
        <div className="p-4 sm:p-6 border-b border-blue-500/30">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold">Welcome back, {user?.name || 'User'}!</h1>
              <p className="text-blue-100 mt-1 text-sm sm:text-base">Advanced SOP analytics and insights dashboard</p>
            </div>
            <div className="hidden md:flex items-center space-x-4">
              <button
                onClick={async () => {
                  try {
                    const tenant = tenantService.getCurrentTenant();
                    if (process.env.NODE_ENV === 'development') {
                      console.log('🖨️ Printing dashboard for tenant:', tenant.displayName);
                    }
                    await printService.printDashboardSummary(stats, recentSOPs);
                    showSuccessAlert('Print Started', `Dashboard report is being prepared with ${tenant.displayName} branding`);
                  } catch (error) {
                    if (process.env.NODE_ENV === 'development') {
                      console.error('❌ Print error:', error);
                    }
                    showErrorAlert('Print Failed', 'Failed to print dashboard report. Please try again.');
                  }
                }}
                className="flex items-center space-x-2 px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg transition-colors duration-200"
              >
                <i className="fas fa-print"></i>
                <span>Print Report</span>
              </button>
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                <i className="fas fa-chart-line text-3xl text-white"></i>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation - Mobile Responsive */}
        <div className="px-4 sm:px-6">
          <nav className="flex space-x-2 sm:space-x-8 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-3 sm:px-2 border-b-2 font-medium text-sm transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-white text-white'
                    : 'border-transparent text-blue-200 hover:text-white hover:border-blue-300'
                }`}
              >
                <i className={`${tab.icon} mr-1 sm:mr-2`}></i>
                <span className="hidden sm:inline">{tab.name}</span>
                <span className="sm:hidden">{tab.name.split(' ')[0]}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <>
          {/* Enhanced Stats Cards - Mobile Responsive with Portrait Optimization */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 mobile-portrait-stats">
        <div className="bg-white rounded-lg sm:rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 p-3 sm:p-6 border-l-4 border-blue-500 mobile-portrait-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-xs sm:text-sm font-medium mobile-portrait-text">Pending SOPs</p>
              <h3 className="text-2xl sm:text-3xl font-bold mt-1 sm:mt-2 text-gray-900">{stats.pendingSOPs}</h3>
              <p className="text-blue-600 text-xs sm:text-sm mt-1 mobile-portrait-text">
                <i className="fas fa-clock mr-1"></i>
                Awaiting Review
              </p>
            </div>
            <div className="bg-gradient-to-br from-blue-400 to-blue-600 p-3 sm:p-4 rounded-xl shadow-lg">
              <i className="fas fa-file-alt text-white text-lg sm:text-xl"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg sm:rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 p-3 sm:p-6 border-l-4 border-green-500 mobile-portrait-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-xs sm:text-sm font-medium mobile-portrait-text">Approved SOPs</p>
              <h3 className="text-2xl sm:text-3xl font-bold mt-1 sm:mt-2 text-gray-900">{stats.approvedSOPs}</h3>
              <p className="text-green-600 text-xs sm:text-sm mt-1 mobile-portrait-text">
                <i className="fas fa-check mr-1"></i>
                Ready to Use
              </p>
            </div>
            <div className="bg-gradient-to-br from-green-400 to-green-600 p-3 sm:p-4 rounded-xl shadow-lg">
              <i className="fas fa-check-circle text-white text-lg sm:text-xl"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg sm:rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 p-3 sm:p-6 border-l-4 border-yellow-500 mobile-portrait-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-xs sm:text-sm font-medium mobile-portrait-text">Needs Revision</p>
              <h3 className="text-2xl sm:text-3xl font-bold mt-1 sm:mt-2 text-gray-900">{stats.revisionSOPs}</h3>
              <p className="text-yellow-600 text-xs sm:text-sm mt-1 mobile-portrait-text">
                <i className="fas fa-edit mr-1"></i>
                Requires Updates
              </p>
            </div>
            <div className="bg-gradient-to-br from-yellow-400 to-yellow-600 p-3 sm:p-4 rounded-xl shadow-lg">
              <i className="fas fa-exclamation-circle text-white text-lg sm:text-xl"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Recent SOP Submissions - Portrait Optimized */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden mobile-portrait-card">
        <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-3 sm:px-6 py-3 sm:py-4 border-b border-gray-200 mobile-portrait-header">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-gray-900 mobile-portrait-text">Recent SOP Submissions</h2>
              <p className="text-gray-600 text-xs sm:text-sm mt-1 mobile-portrait-text">Latest activity in your SOP documentation system</p>
            </div>
            <button
              onClick={onViewAllSubmissions}
              className="bg-blue-600 hover:bg-blue-700 text-white px-2 sm:px-4 py-1 sm:py-2 rounded-lg transition-colors duration-200 flex items-center mobile-portrait-button"
            >
              <i className="fas fa-list mr-1 sm:mr-2"></i>
              <span className="hidden sm:inline">View All</span>
              <span className="sm:hidden">All</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  <i className="fas fa-hashtag mr-2"></i>SOP ID
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  <i className="fas fa-file-alt mr-2"></i>Title
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  <i className="fas fa-user mr-2"></i>Submitted By
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  <i className="fas fa-calendar mr-2"></i>Date
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  <i className="fas fa-flag mr-2"></i>Status
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  <i className="fas fa-cog mr-2"></i>Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {recentSOPs.length > 0 ? (
                recentSOPs.map((sop) => (
                  <tr key={sop._id} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-blue-600">
                      {sop.documentNumber}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {(typeof sop.template === 'object' ? sop.template?.title : null) || getFormTypeTitle(sop.formData?.formType) || 'SOP Form'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-8 w-8">
                          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center">
                            <span className="text-white text-xs font-bold">
                              {(typeof sop.submittedBy === 'object' && sop.submittedBy?.name) ? sop.submittedBy.name.split(' ').map(n => n[0]).join('') : 'U'}
                            </span>
                          </div>
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">{(typeof sop.submittedBy === 'object' ? sop.submittedBy?.name : sop.submittedBy) || 'Unknown User'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {sopDataService.formatDate(sop.submissionDate.toString())}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={getStatusBadge(sop.status)}>
                        <i className={`${getStatusIcon(sop.status)} mr-1`}></i>
                        {sop.status.charAt(0).toUpperCase() + sop.status.slice(1).replace('-', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => onViewSubmission(sop._id)}
                          className="bg-blue-100 hover:bg-blue-200 text-blue-700 px-3 py-1 rounded-md transition-colors duration-200 flex items-center"
                        >
                          <i className="fas fa-eye mr-1"></i>View
                        </button>
                        <button
                          onClick={async (e) => {
                            e.stopPropagation();
                            try {
                              const tenant = tenantService.getCurrentTenant();
                              if (process.env.NODE_ENV === 'development') {
                                console.log('🖨️ Printing SOP for tenant:', tenant.displayName);
                              }
                              await printService.printSubmission(sop);
                              showSuccessAlert('Print Started', `SOP submission is being prepared for printing with ${tenant.displayName} branding`);
                            } catch (error) {
                              if (process.env.NODE_ENV === 'development') {
                                console.error('❌ Print error:', error);
                              }
                              showErrorAlert('Print Failed', 'Failed to print SOP submission. Please try again.');
                            }
                          }}
                          className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded-md transition-colors duration-200 flex items-center"
                        >
                          <i className="fas fa-print mr-1"></i>Print
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                        <i className="fas fa-file-alt text-gray-400 text-2xl"></i>
                      </div>
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No Recent Submissions</h3>
                      <p className="text-gray-500 text-sm">There are no recent SOP submissions to display.</p>
                      <button
                        onClick={onViewAllSubmissions}
                        className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 flex items-center"
                      >
                        <i className="fas fa-list mr-2"></i>
                        View All Submissions
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Demo Alert Section - Remove in production */}
        {user && (
          <div className="bg-white rounded-xl shadow-lg p-6 mt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              <i className="fas fa-flask mr-2 text-blue-600"></i>
              Alert System Demo - Test All Alert Types
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <button
                onClick={() => showSuccessAlert('Success!', 'This is a success alert with animations')}
                className="px-3 py-2 bg-green-100 text-green-800 rounded-md hover:bg-green-200 transition-colors text-sm"
              >
                Success Alert
              </button>
              <button
                onClick={() => showErrorAlert('Error!', 'This is an error alert with shake animation')}
                className="px-3 py-2 bg-red-100 text-red-800 rounded-md hover:bg-red-200 transition-colors text-sm"
              >
                Error Alert
              </button>
              <button
                onClick={() => showWarningAlert('Warning!', 'This is a warning alert with pulse animation')}
                className="px-3 py-2 bg-yellow-100 text-yellow-800 rounded-md hover:bg-yellow-200 transition-colors text-sm"
              >
                Warning Alert
              </button>
              <button
                onClick={() => showInfoAlert('Info!', 'This is an info alert with bounce animation')}
                className="px-3 py-2 bg-blue-100 text-blue-800 rounded-md hover:bg-blue-200 transition-colors text-sm"
              >
                Info Alert
              </button>
              <button
                onClick={() => showAuthorizationErrorAlert('could not be authorized to access this route')}
                className="px-3 py-2 bg-orange-100 text-orange-800 rounded-md hover:bg-orange-200 transition-colors text-sm"
              >
                Auth Error
              </button>
            </div>
          </div>
        )}
          </div>
        </>
      )}

      {/* Analytics Tab */}
      {activeTab === 'analytics' && <AnalyticsDashboard />}

      {/* Insights Tab */}
      {activeTab === 'insights' && <PredictiveInsights />}

      {/* Performance Tab */}
      {activeTab === 'performance' && <PerformanceScoring />}
    </div>
  );
};

export default Dashboard;
