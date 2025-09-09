import React, { useState, useEffect } from 'react';
import { showSuccessAlert, showErrorAlert } from './AlertManager';
import FormDataDisplay from './FormDataDisplay';
import SOPLimitsReference from './SOPLimitsReference';
import sopDataService from '../services/sopData.service';
import printService from '../services/print.service';
import tenantService from '../services/tenant.service';
import { SOPSubmission } from '../types/sop.types';

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
}

// Using SOPSubmission from types/sop.types.ts

interface ApprovalsProps {
  user: User | null;
}

const Approvals: React.FC<ApprovalsProps> = ({ user }) => {
  const [submissions, setSubmissions] = useState<SOPSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubmission, setSelectedSubmission] = useState<SOPSubmission | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [reviewComments, setReviewComments] = useState('');
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject' | 'request-revision' | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [submitting, setSubmitting] = useState(false);

  // Check if user can approve submissions
  const canApprove = user?.role === 'admin' || user?.role === 'usda' || user?.role === 'qa';

  useEffect(() => {
    fetchPendingApprovals();
  }, []);

  const fetchPendingApprovals = async () => {
    try {
      setLoading(true);
      console.log('📋 Fetching pending approvals for review...');

      // Get all submissions and filter for pending ones
      const allSubmissions = await sopDataService.getSubmissions();
      console.log('📋 All submissions:', allSubmissions.length);

      // Filter for submissions that need approval
      const pendingSubmissions = allSubmissions.filter(submission =>
        submission.status === 'submitted' ||
        submission.status === 'in-review'
      );

      console.log('📋 Pending submissions for approval:', pendingSubmissions.length);
      setSubmissions(pendingSubmissions);
    } catch (error) {
      console.error('❌ Error fetching pending approvals:', error);
      showErrorAlert('Error', 'Failed to load pending approvals');
      setSubmissions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleReviewSubmission = (submission: SOPSubmission, action: 'approve' | 'reject' | 'request-revision') => {
    setSelectedSubmission(submission);
    setReviewAction(action);
    setReviewComments('');
    setShowReviewModal(true);
  };

  const submitReview = async () => {
    if (!selectedSubmission || !reviewAction) return;

    if (reviewAction === 'reject' && !reviewComments.trim()) {
      showErrorAlert('Missing Information', 'Please provide comments for rejection.');
      return;
    }

    try {
      setSubmitting(true);

      let result;
      if (reviewAction === 'approve') {
        console.log('✅ Approving submission:', selectedSubmission._id);
        result = await sopDataService.approveSubmission(selectedSubmission._id, reviewComments);
      } else if (reviewAction === 'request-revision') {
        console.log('🔄 Requesting revision for submission:', selectedSubmission._id);
        result = await sopDataService.requestRevision(selectedSubmission._id, reviewComments);
      } else {
        console.log('❌ Rejecting submission:', selectedSubmission._id);
        result = await sopDataService.rejectSubmission(selectedSubmission._id, reviewComments);
      }

      if (result.success) {
        showSuccessAlert(
          `Submission ${reviewAction === 'approve' ? 'Approved' : 'Rejected'}`,
          reviewAction === 'approve'
            ? 'The SOP submission has been approved and the submitter has been notified.'
            : 'The SOP submission has been rejected and sent back for corrections. The submitter has been notified and will receive a correction task.'
        );

        setShowReviewModal(false);
        setSelectedSubmission(null);
        setReviewComments('');
        setReviewAction(null);

        // Refresh the submissions list
        fetchPendingApprovals();
      } else {
        showErrorAlert('Review Failed', result.message || 'Failed to process review');
      }
    } catch (error) {
      console.error('Error submitting review:', error);
      showErrorAlert('Error', 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusColors = {
      'submitted': 'bg-blue-100 text-blue-800',
      'in-review': 'bg-yellow-100 text-yellow-800',
      'pending': 'bg-orange-100 text-orange-800',
      'approved': 'bg-green-100 text-green-800',
      'rejected': 'bg-red-100 text-red-800',
      'requires-correction': 'bg-purple-100 text-purple-800'
    };

    const statusIcons = {
      'submitted': 'fa-paper-plane',
      'in-review': 'fa-clock',
      'pending': 'fa-hourglass-half',
      'approved': 'fa-check-circle',
      'rejected': 'fa-times-circle',
      'requires-correction': 'fa-exclamation-triangle'
    };

    const colorClass = statusColors[status as keyof typeof statusColors] || 'bg-gray-100 text-gray-800';
    const iconClass = statusIcons[status as keyof typeof statusIcons] || 'fa-question-circle';

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colorClass}`}>
        <i className={`fas ${iconClass} mr-1`}></i>
        {status.charAt(0).toUpperCase() + status.slice(1).replace('-', ' ')}
      </span>
    );
  };

  const filteredSubmissions = submissions.filter(submission => {
    // Safe access to template properties
    const templateTitle = (typeof submission.template === 'object' ? submission.template?.title : null) || 'Unknown Template';
    const submitterName = (typeof submission.submittedBy === 'object' ? submission.submittedBy?.name : submission.submittedBy) || 'Unknown User';
    const documentNumber = submission.documentNumber || 'No Document Number';

    const matchesSearch = documentNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         templateTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         submitterName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || submission.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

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
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">SOP Approvals</h2>
            <p className="text-gray-600 mt-1">Review and approve submitted SOP forms</p>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={fetchPendingApprovals}
              disabled={loading}
              className="flex items-center space-x-2 px-3 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              <i className={`fas fa-sync-alt ${loading ? 'fa-spin' : ''}`}></i>
              <span>Refresh</span>
            </button>
            <button
              onClick={async () => {
                try {
                  const tenant = tenantService.getCurrentTenant();
                  console.log('🖨️ Printing approvals report for tenant:', tenant.displayName);
                  await printService.printApprovalReport(filteredSubmissions);
                  showSuccessAlert('Print Started', `Approvals report is being prepared with ${tenant.displayName} branding`);
                } catch (error) {
                  console.error('❌ Print error:', error);
                  showErrorAlert('Print Failed', 'Failed to print approvals report. Please try again.');
                }
              }}
              disabled={loading || filteredSubmissions.length === 0}
              className="flex items-center space-x-2 px-3 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700 disabled:opacity-50"
            >
              <i className="fas fa-print"></i>
              <span>Print Report</span>
            </button>
            <span className="text-sm text-gray-500">
              {filteredSubmissions.length} submission{filteredSubmissions.length !== 1 ? 's' : ''} pending
            </span>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <i className="fas fa-search text-gray-400"></i>
              </div>
              <input
                type="text"
                placeholder="Search by document number, title, or submitter..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          <div className="sm:w-48">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">All Statuses</option>
              <option value="submitted">Submitted</option>
              <option value="in-review">In Review</option>
            </select>
          </div>
        </div>
      </div>

      {/* USDA Limits Reference */}
      <SOPLimitsReference />

      {/* Submissions Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        {filteredSubmissions.length === 0 ? (
          <div className="text-center py-12">
            <i className="fas fa-clipboard-check text-gray-400 text-4xl mb-4"></i>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No submissions pending approval</h3>
            <p className="text-gray-500">All submissions have been reviewed.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Document
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Submitted By
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Submission Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredSubmissions.map((submission) => (
                  <tr key={submission._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {submission.documentNumber || 'No Document Number'}
                        </div>
                        <div className="text-sm text-gray-500">
                          {(typeof submission.template === 'object' ? submission.template?.title : null) || 'Unknown Template'}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {(typeof submission.submittedBy === 'object' ? submission.submittedBy?.name : submission.submittedBy) || 'Unknown User'}
                        </div>
                        <div className="text-sm text-gray-500">
                          {(typeof submission.submittedBy === 'object' ? submission.submittedBy?.email : null) || 'No Email'}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(submission.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(submission.submissionDate || Date.now()).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button
                        onClick={() => {
                          setSelectedSubmission(submission);
                          setShowDetailsModal(true);
                        }}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        <i className="fas fa-eye mr-1"></i>
                        View
                      </button>
                      {canApprove && (
                        <>
                          <button
                            onClick={() => handleReviewSubmission(submission, 'approve')}
                            className="text-green-600 hover:text-green-900"
                          >
                            <i className="fas fa-check mr-1"></i>
                            Approve
                          </button>
                          <button
                            onClick={() => handleReviewSubmission(submission, 'request-revision')}
                            className="text-yellow-600 hover:text-yellow-900"
                          >
                            <i className="fas fa-edit mr-1"></i>
                            Request Revision
                          </button>
                          <button
                            onClick={() => handleReviewSubmission(submission, 'reject')}
                            className="text-red-600 hover:text-red-900"
                          >
                            <i className="fas fa-times mr-1"></i>
                            Reject
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Review Modal */}
      {showReviewModal && selectedSubmission && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-2xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  {reviewAction === 'approve' ? 'Approve' : reviewAction === 'request-revision' ? 'Request Revision' : 'Reject'} Submission
                </h3>
                <button
                  onClick={() => setShowReviewModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>

              <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-2">Submission Details</h4>
                <p><strong>Document:</strong> {selectedSubmission.documentNumber || 'No Document Number'}</p>
                <p><strong>Title:</strong> {(typeof selectedSubmission.template === 'object' ? selectedSubmission.template?.title : null) || 'Unknown Template'}</p>
                <p><strong>Submitted by:</strong> {(typeof selectedSubmission.submittedBy === 'object' ? selectedSubmission.submittedBy?.name : selectedSubmission.submittedBy) || 'Unknown User'}</p>
                <p><strong>Date:</strong> {new Date(selectedSubmission.submissionDate || Date.now()).toLocaleDateString()}</p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Review Comments {(reviewAction === 'reject' || reviewAction === 'request-revision') && <span className="text-red-500">*</span>}
                </label>
                <textarea
                  value={reviewComments}
                  onChange={(e) => setReviewComments(e.target.value)}
                  rows={4}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder={
                    reviewAction === 'approve'
                      ? 'Optional approval comments...'
                      : reviewAction === 'request-revision'
                      ? 'Please specify what needs to be corrected...'
                      : 'Please provide reason for rejection...'
                  }
                />
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowReviewModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  onClick={submitReview}
                  disabled={submitting || ((reviewAction === 'reject' || reviewAction === 'request-revision') && !reviewComments.trim())}
                  className={`px-4 py-2 rounded-md text-sm font-medium text-white ${
                    reviewAction === 'approve'
                      ? 'bg-green-600 hover:bg-green-700'
                      : reviewAction === 'request-revision'
                      ? 'bg-yellow-600 hover:bg-yellow-700'
                      : 'bg-red-600 hover:bg-red-700'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {submitting ? (
                    <>
                      <i className="fas fa-spinner fa-spin mr-2"></i>
                      Processing...
                    </>
                  ) : (
                    <>
                      <i className={`fas ${reviewAction === 'approve' ? 'fa-check' : reviewAction === 'request-revision' ? 'fa-edit' : 'fa-times'} mr-2`}></i>
                      {reviewAction === 'approve' ? 'Approve' : reviewAction === 'request-revision' ? 'Request Revision' : 'Reject'}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Submission Details Modal */}
      {showDetailsModal && selectedSubmission && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Submission Details - {selectedSubmission.documentNumber}
                </h3>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div className="space-y-4">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium text-gray-900 mb-2">Submission Information</h4>
                    <div className="space-y-2 text-sm">
                      <p><strong>Document:</strong> {selectedSubmission.documentNumber || 'No Document Number'}</p>
                      <p><strong>Title:</strong> {(typeof selectedSubmission.template === 'object' ? selectedSubmission.template?.title : null) || 'Unknown Template'}</p>
                      <p><strong>Category:</strong> {(typeof selectedSubmission.template === 'object' ? selectedSubmission.template?.category : null) || 'Unknown Category'}</p>
                      <p><strong>Version:</strong> {selectedSubmission.version || '1'}</p>
                      <p><strong>Submitted by:</strong> {(typeof selectedSubmission.submittedBy === 'object' ? selectedSubmission.submittedBy?.name : selectedSubmission.submittedBy) || 'Unknown User'}</p>
                      <p><strong>Email:</strong> {(typeof selectedSubmission.submittedBy === 'object' ? selectedSubmission.submittedBy?.email : null) || 'No Email'}</p>
                      <p><strong>Submission Date:</strong> {new Date(selectedSubmission.submissionDate || Date.now()).toLocaleDateString()}</p>
                      <p><strong>Status:</strong> {getStatusBadge(selectedSubmission.status)}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="max-h-96 overflow-y-auto">
                    <FormDataDisplay
                      formData={selectedSubmission.formData}
                      title="Submitted Form Data"
                      className="bg-blue-50"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Close
                </button>
                {canApprove && (
                  <>
                    <button
                      onClick={() => {
                        setShowDetailsModal(false);
                        handleReviewSubmission(selectedSubmission, 'approve');
                      }}
                      className="px-4 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700"
                    >
                      <i className="fas fa-check mr-2"></i>
                      Approve
                    </button>
                    <button
                      onClick={() => {
                        setShowDetailsModal(false);
                        handleReviewSubmission(selectedSubmission, 'reject');
                      }}
                      className="px-4 py-2 bg-red-600 text-white rounded-md text-sm font-medium hover:bg-red-700"
                    >
                      <i className="fas fa-times mr-2"></i>
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Approvals;
