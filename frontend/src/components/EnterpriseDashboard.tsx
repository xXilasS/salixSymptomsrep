/**
 * ENTERPRISE DASHBOARD COMPONENT
 * Advanced dashboard with enterprise features integration
 * Version 1.0 - Full Enterprise Integration
 */
import React, { useState, useEffect } from 'react';
import { enterpriseSearchService, AdvancedSearchParams } from '../services/enterprise-search.service';
import { pdfExportService } from '../services/pdf-export.service';
import { enterpriseNotificationService } from '../services/enterprise-notification.service';

interface DashboardStats {
  totalSubmissions: number;
  pendingSOPs: number;
  approvedSOPs: number;
  needsRevision: number;
}

interface RecentSubmission {
  _id: string;
  documentNumber: string;
  template: { title: string };
  submittedBy: { name: string };
  status: string;
  submissionDate: string;
}

const EnterpriseDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentSubmissions, setRecentSubmissions] = useState<RecentSubmission[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);

  useEffect(() => {
    loadDashboardData();
    loadNotifications();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load dashboard stats
      const response = await fetch('/api/dashboard/stats', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        const result = await response.json();
        setStats(result.data);
      }

      // Load recent submissions
      const recentResponse = await fetch('/api/dashboard/recent-submissions?limit=5', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (recentResponse.ok) {
        const recentResult = await recentResponse.json();
        setRecentSubmissions(recentResult.data || []);
      }
      
    } catch (error) {
      console.error('❌ Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadNotifications = async () => {
    try {
      await enterpriseNotificationService.fetchNotifications();
      const notifications = enterpriseNotificationService.getNotifications();
      setNotifications(notifications.slice(0, 5)); // Show latest 5
    } catch (error) {
      console.error('❌ Failed to load notifications:', error);
    }
  };

  const handleQuickSearch = async (query: string) => {
    if (!query || query.length < 2) {
      setSearchResults([]);
      return;
    }

    try {
      setSearchLoading(true);
      const results = await enterpriseSearchService.quickSearch(query, 5);
      setSearchResults(results);
    } catch (error) {
      console.error('❌ Quick search failed:', error);
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleAdvancedSearch = async () => {
    try {
      const searchParams: AdvancedSearchParams = {
        query: searchQuery,
        limit: 10,
        sortBy: 'submissionDate',
        sortOrder: 'desc'
      };

      const results = await enterpriseSearchService.advancedSearch(searchParams);
      console.log('🔍 Advanced search results:', results);
      // Handle results display
    } catch (error) {
      console.error('❌ Advanced search failed:', error);
    }
  };

  const handleExportPDF = async (submissionId: string) => {
    try {
      await pdfExportService.exportAndDownloadSubmission(submissionId);
      console.log('✅ PDF exported successfully');
    } catch (error) {
      console.error('❌ PDF export failed:', error);
    }
  };

  const handleGenerateReport = async () => {
    try {
      await pdfExportService.exportAndDownloadComplianceReport({
        dateFrom: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        dateTo: new Date().toISOString().split('T')[0],
        includeCharts: true,
        includeStatistics: true
      });
      console.log('✅ Compliance report generated');
    } catch (error) {
      console.error('❌ Report generation failed:', error);
    }
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'approved':
        return 'text-green-600 bg-green-50';
      case 'pending':
      case 'submitted':
        return 'text-yellow-600 bg-yellow-50';
      case 'rejected':
        return 'text-red-600 bg-red-50';
      case 'draft':
        return 'text-gray-600 bg-gray-50';
      default:
        return 'text-blue-600 bg-blue-50';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Enterprise Dashboard</h1>
            <p className="text-gray-600">Advanced SOP management and analytics</p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={handleGenerateReport}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
            >
              📊 Generate Report
            </button>
            <button
              onClick={() => enterpriseNotificationService.sendTestNotification()}
              className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors"
            >
              🔔 Test Notification
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white shadow rounded-lg p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-blue-600 font-semibold">{stats.totalSubmissions}</span>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total SOPs</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.totalSubmissions}</p>
              </div>
            </div>
          </div>

          <div className="bg-white shadow rounded-lg p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
                  <span className="text-yellow-600 font-semibold">{stats.pendingSOPs}</span>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Pending</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.pendingSOPs}</p>
              </div>
            </div>
          </div>

          <div className="bg-white shadow rounded-lg p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                  <span className="text-green-600 font-semibold">{stats.approvedSOPs}</span>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Approved</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.approvedSOPs}</p>
              </div>
            </div>
          </div>

          <div className="bg-white shadow rounded-lg p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                  <span className="text-red-600 font-semibold">{stats.needsRevision}</span>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Needs Revision</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.needsRevision}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Enterprise Search */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">🔍 Enterprise Search</h2>
        <div className="flex space-x-4">
          <div className="flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                handleQuickSearch(e.target.value);
              }}
              placeholder="Search SOPs, templates, users..."
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <button
            onClick={handleAdvancedSearch}
            className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors"
          >
            Advanced Search
          </button>
        </div>

        {/* Quick Search Results */}
        {searchLoading && (
          <div className="mt-4 text-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
          </div>
        )}

        {searchResults.length > 0 && (
          <div className="mt-4 space-y-2">
            <h3 className="text-sm font-medium text-gray-700">Quick Results:</h3>
            {searchResults.map((result) => (
              <div key={result._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                <div>
                  <p className="font-medium">{result.template?.title || 'Unknown Template'}</p>
                  <p className="text-sm text-gray-600">{result.documentNumber} - {result.submittedBy?.name}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(result.status)}`}>
                    {result.status}
                  </span>
                  <button
                    onClick={() => handleExportPDF(result._id)}
                    className="text-blue-600 hover:text-blue-800 text-sm"
                  >
                    📄 Export PDF
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Submissions & Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Submissions */}
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">📋 Recent Submissions</h2>
          <div className="space-y-3">
            {recentSubmissions.map((submission) => (
              <div key={submission._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                <div>
                  <p className="font-medium">{submission.template?.title}</p>
                  <p className="text-sm text-gray-600">{submission.documentNumber} by {submission.submittedBy?.name}</p>
                  <p className="text-xs text-gray-500">{new Date(submission.submissionDate).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(submission.status)}`}>
                    {submission.status}
                  </span>
                  <button
                    onClick={() => handleExportPDF(submission._id)}
                    className="text-blue-600 hover:text-blue-800 text-sm"
                  >
                    📄
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Enterprise Notifications */}
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">🔔 Enterprise Notifications</h2>
          <div className="space-y-3">
            {notifications.map((notification) => (
              <div key={notification._id} className="p-3 bg-gray-50 rounded-md">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="font-medium text-sm">{notification.title}</p>
                    <p className="text-sm text-gray-600">{notification.message}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {enterpriseNotificationService.formatRelativeTime(notification.createdAt)}
                    </p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${enterpriseNotificationService.getPriorityColor(notification.priority)}`}>
                    {notification.priority}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnterpriseDashboard;
