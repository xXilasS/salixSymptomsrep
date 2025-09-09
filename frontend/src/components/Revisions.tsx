import React, { useState, useEffect } from 'react';
import { showSuccessAlert, showErrorAlert, showWarningAlert } from './AlertManager';
import FormDataDisplay from './FormDataDisplay';
import sopStatusService from '../services/sopStatus.service';
import SOPFormRenderer from './SOPFormRenderer';

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
}

interface SOPTemplate {
  _id: string;
  title: string;
  documentNumber: string;
  category: string;
}

interface SOPSubmission {
  _id: string;
  documentNumber: string;
  template: SOPTemplate;
  status: 'rejected' | 'requires-correction' | 'submitted' | 'approved';
  submissionDate: string;
  completionDate: string;
  submittedBy: {
    _id?: string;
    id?: string;
    name: string;
    email: string;
  };
  reviewedBy?: {
    name: string;
    email: string;
  };
  reviewDate?: string;
  reviewComments?: string;
  correctionDeadline?: string;
  correctionNotes?: string;
  resubmissionDate?: string;
  formData: any;
  version: number;
}

interface RevisionsProps {
  user: User | null;
}

const Revisions: React.FC<RevisionsProps> = ({ user }) => {
  const [submissions, setSubmissions] = useState<SOPSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubmission, setSelectedSubmission] = useState<SOPSubmission | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);
  const [correctionNotes, setCorrectionNotes] = useState('');
  const [correctedFormData, setCorrectedFormData] = useState<any>(null);
  const [submittingCorrection, setSubmittingCorrection] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Check if user can edit submissions
  const canEdit = user?.role === 'qa' || user?.role === 'admin';

  useEffect(() => {
    fetchRevisions();
  }, []);

  const fetchRevisions = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');

      // Fetch all submissions and filter client-side for now
      const apiUrl = '/api';
      const response = await fetch(`${apiUrl}/sop-submissions`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        // Filter for submissions that need revision
        const revisionSubmissions = (data.data || []).filter((submission: SOPSubmission) =>
          submission.status === 'rejected' || submission.status === 'requires-correction'
        );
        setSubmissions(revisionSubmissions);
      } else {
        throw new Error('Failed to fetch revisions');
      }
    } catch (error) {
      console.error('Error fetching revisions:', error);
      // Don't show error alert to the user, just set empty submissions
      setSubmissions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleResubmit = async (submissionId: string) => {
    try {
      const token = localStorage.getItem('token');
      const apiUrl = '/api';

      const response = await fetch(`${apiUrl}/sop-submissions/${submissionId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: 'submitted' })
      });

      if (response.ok) {
        showSuccessAlert('Success', 'Submission resubmitted successfully');
        fetchRevisions(); // Refresh the list
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to resubmit');
      }
    } catch (error) {
      console.error('Error resubmitting:', error);
      showErrorAlert('Error', 'Failed to resubmit submission');
    }
  };

  const handleStartCorrection = (submission: SOPSubmission) => {
    setSelectedSubmission(submission);
    setCorrectedFormData(submission.formData);
    setCorrectionNotes('');
    setShowDetailsModal(false);
    setShowCorrectionModal(true);
  };

  const handleSubmitCorrection = async () => {
    if (!selectedSubmission || !correctedFormData) {
      showErrorAlert('Missing Data', 'No corrected form data available.');
      return;
    }

    if (!correctionNotes.trim()) {
      showWarningAlert('Missing Information', 'Please provide notes about the corrections made.');
      return;
    }

    // Debug: Log the corrected form data
    console.log('Submitting corrected form data:', correctedFormData);
    console.log('Original form data:', selectedSubmission.formData);

    try {
      setSubmittingCorrection(true);

      // Ensure we have the proper structure for the corrected data
      const submissionData = {
        ...correctedFormData,
        metadata: {
          ...correctedFormData.metadata,
          correctedAt: new Date().toISOString(),
          correctionVersion: (selectedSubmission.version || 1) + 1
        }
      };

      const result = await sopStatusService.resubmitCorrectedSOP(
        selectedSubmission._id,
        submissionData,
        correctionNotes
      );

      if (result.success) {
        showSuccessAlert(
          'Corrections Submitted!',
          'Your corrected SOP has been resubmitted for review. The review team has been notified.',
          {
            text: 'View Submissions',
            onClick: () => {
              console.log('Navigate to submissions');
            }
          }
        );

        setShowCorrectionModal(false);
        setSelectedSubmission(null);
        setCorrectionNotes('');
        setCorrectedFormData(null);

        // Refresh the submissions list
        await fetchRevisions();
      } else {
        showErrorAlert('Submission Failed', result.message || 'Unknown error occurred');
      }
    } catch (error) {
      console.error('Error submitting correction:', error);
      showErrorAlert('Error', `Failed to submit corrections: ${(error as Error).message || 'Unknown error'}`);
    } finally {
      setSubmittingCorrection(false);
    }
  };

  const canCorrectSubmission = (submission: SOPSubmission) => {
    // User can correct if they are the original submitter and status allows correction
    return (submission.submittedBy._id || submission.submittedBy.id) === user?._id &&
           ['rejected', 'requires-correction'].includes(submission.status);
  };

  const getDeadlineStatus = (deadline?: string) => {
    if (!deadline) return { status: 'none', className: '', text: '' };

    const deadlineDate = new Date(deadline);
    const now = new Date();
    const daysLeft = Math.ceil((deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (daysLeft < 0) {
      return { status: 'overdue', className: 'bg-red-100 text-red-800', text: `Overdue by ${Math.abs(daysLeft)} days` };
    } else if (daysLeft <= 1) {
      return { status: 'urgent', className: 'bg-red-100 text-red-800', text: 'Due today' };
    } else if (daysLeft <= 3) {
      return { status: 'warning', className: 'bg-yellow-100 text-yellow-800', text: `${daysLeft} days left` };
    } else {
      return { status: 'normal', className: 'bg-green-100 text-green-800', text: `${daysLeft} days left` };
    }
  };

  const getStatusBadge = (status: string) => {
    const statusInfo = sopStatusService.getStatusBadge(status);

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusInfo.className}`}>
        <i className={`fas ${statusInfo.icon} mr-1`}></i>
        {statusInfo.text}
      </span>
    );
  };

  const getPriorityLevel = (submission: SOPSubmission) => {
    const daysSinceReview = submission.reviewDate
      ? Math.floor((Date.now() - new Date(submission.reviewDate).getTime()) / (1000 * 60 * 60 * 24))
      : 0;

    if (daysSinceReview > 7) return { level: 'high', color: 'text-red-600', text: 'High Priority' };
    if (daysSinceReview > 3) return { level: 'medium', color: 'text-yellow-600', text: 'Medium Priority' };
    return { level: 'low', color: 'text-green-600', text: 'Normal Priority' };
  };

  const filteredSubmissions = submissions.filter(submission => {
    const matchesSearch = submission.documentNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         submission.template.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         submission.submittedBy.name.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || submission.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Sort by priority and date
  const sortedSubmissions = filteredSubmissions.sort((a, b) => {
    const aPriority = getPriorityLevel(a);
    const bPriority = getPriorityLevel(b);

    // Sort by priority first (high > medium > low)
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    const priorityDiff = priorityOrder[bPriority.level as keyof typeof priorityOrder] -
                        priorityOrder[aPriority.level as keyof typeof priorityOrder];

    if (priorityDiff !== 0) return priorityDiff;

    // Then by review date (oldest first)
    return new Date(a.reviewDate || a.submissionDate).getTime() -
           new Date(b.reviewDate || b.submissionDate).getTime();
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
            <h2 className="text-2xl font-bold text-gray-900">SOP Revisions</h2>
            <p className="text-gray-600 mt-1">Manage rejected submissions and track corrections</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-sm text-gray-500">
              {filteredSubmissions.length} submission{filteredSubmissions.length !== 1 ? 's' : ''} need{filteredSubmissions.length === 1 ? 's' : ''} revision
            </div>
            {filteredSubmissions.filter(s => getPriorityLevel(s).level === 'high').length > 0 && (
              <div className="flex items-center text-red-600 text-sm">
                <i className="fas fa-exclamation-triangle mr-1"></i>
                {filteredSubmissions.filter(s => getPriorityLevel(s).level === 'high').length} high priority
              </div>
            )}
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
              <option value="rejected">Rejected</option>
              <option value="requires-correction">Needs Correction</option>
            </select>
          </div>
        </div>
      </div>

      {/* Revisions Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        {sortedSubmissions.length === 0 ? (
          <div className="text-center py-12">
            <i className="fas fa-clipboard-check text-gray-400 text-4xl mb-4"></i>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No submissions need revision</h3>
            <p className="text-gray-500">All submissions are approved or pending review.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Priority
                  </th>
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
                    Review Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {sortedSubmissions.map((submission) => {
                  const priority = getPriorityLevel(submission);
                  return (
                    <tr key={submission._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`text-xs font-medium ${priority.color}`}>
                          <i className="fas fa-flag mr-1"></i>
                          {priority.text}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {submission.documentNumber}
                          </div>
                          <div className="text-sm text-gray-500">
                            {submission.template.title}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {submission.submittedBy.name}
                          </div>
                          <div className="text-sm text-gray-500">
                            {submission.submittedBy.email}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(submission.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {submission.reviewDate
                          ? new Date(submission.reviewDate).toLocaleDateString()
                          : 'N/A'
                        }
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
                          View Details
                        </button>
                        {canCorrectSubmission(submission) && (
                          <button
                            onClick={() => handleStartCorrection(submission)}
                            className="text-orange-600 hover:text-orange-900"
                          >
                            <i className="fas fa-edit mr-1"></i>
                            Correct
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {showDetailsModal && selectedSubmission && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Revision Details - {selectedSubmission.documentNumber}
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
                      <p><strong>Document:</strong> {selectedSubmission.documentNumber}</p>
                      <p><strong>Title:</strong> {selectedSubmission.template.title}</p>
                      <p><strong>Category:</strong> {selectedSubmission.template.category}</p>
                      <p><strong>Version:</strong> {selectedSubmission.version}</p>
                      <p><strong>Submitted by:</strong> {selectedSubmission.submittedBy.name}</p>
                      <p><strong>Submission Date:</strong> {new Date(selectedSubmission.submissionDate).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="bg-red-50 p-4 rounded-lg">
                    <h4 className="font-medium text-gray-900 mb-2">Review Information</h4>
                    <div className="space-y-2 text-sm">
                      <p><strong>Status:</strong> {getStatusBadge(selectedSubmission.status)}</p>
                      {selectedSubmission.reviewedBy && (
                        <p><strong>Reviewed by:</strong> {selectedSubmission.reviewedBy.name}</p>
                      )}
                      {selectedSubmission.reviewDate && (
                        <p><strong>Review Date:</strong> {new Date(selectedSubmission.reviewDate).toLocaleDateString()}</p>
                      )}
                      <div className="mt-3">
                        <strong>Review Comments:</strong>
                        <div className="mt-1 p-2 bg-white border rounded text-sm">
                          {selectedSubmission.reviewComments || 'No comments provided'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Form Data Section */}
              <div className="mb-6">
                <div className="max-h-96 overflow-y-auto">
                  <FormDataDisplay
                    formData={selectedSubmission.formData}
                    title="Submitted Form Data"
                    className="bg-blue-50"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Close
                </button>
                {canCorrectSubmission(selectedSubmission) && (
                  <button
                    onClick={() => handleStartCorrection(selectedSubmission)}
                    className="px-4 py-2 bg-orange-600 text-white rounded-md text-sm font-medium hover:bg-orange-700"
                  >
                    <i className="fas fa-edit mr-2"></i>
                    Correct & Resubmit
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Correction Modal */}
      {showCorrectionModal && selectedSubmission && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-6xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Correct SOP: {selectedSubmission.documentNumber}
                </h3>
                <button
                  onClick={() => setShowCorrectionModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>

              {/* Rejection Information */}
              {selectedSubmission.reviewComments && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <h4 className="font-medium text-red-800 mb-2 flex items-center">
                    <i className="fas fa-times-circle mr-2"></i>
                    Issues to Address
                  </h4>
                  <p className="text-red-700 text-sm">{selectedSubmission.reviewComments}</p>
                </div>
              )}

              {/* Deadline Warning */}
              {selectedSubmission.correctionDeadline && (
                <div className="mb-6">
                  {(() => {
                    const deadlineStatus = getDeadlineStatus(selectedSubmission.correctionDeadline);
                    return deadlineStatus.status !== 'none' && (
                      <div className={`p-3 rounded-lg border ${
                        deadlineStatus.status === 'overdue' ? 'bg-red-50 border-red-200' :
                        deadlineStatus.status === 'urgent' ? 'bg-red-50 border-red-200' :
                        deadlineStatus.status === 'warning' ? 'bg-yellow-50 border-yellow-200' :
                        'bg-green-50 border-green-200'
                      }`}>
                        <div className="flex items-center">
                          <i className={`fas fa-clock mr-2 ${
                            deadlineStatus.status === 'overdue' || deadlineStatus.status === 'urgent' ? 'text-red-600' :
                            deadlineStatus.status === 'warning' ? 'text-yellow-600' : 'text-green-600'
                          }`}></i>
                          <span className={`font-medium ${
                            deadlineStatus.status === 'overdue' || deadlineStatus.status === 'urgent' ? 'text-red-800' :
                            deadlineStatus.status === 'warning' ? 'text-yellow-800' : 'text-green-800'
                          }`}>
                            Correction Deadline: {deadlineStatus.text}
                          </span>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                {/* Original Form Data */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Original Submission</h4>
                  <FormDataDisplay
                    formData={selectedSubmission.formData}
                    title="Original Form Data"
                    className="bg-red-50 border border-red-200"
                  />
                </div>

                {/* Correction Area */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-gray-900">Make Corrections</h4>
                    <div className="flex items-center space-x-2">
                      <div className="h-2 w-2 bg-orange-400 rounded-full animate-pulse"></div>
                      <span className="text-sm text-orange-600 font-medium">Correction Mode</span>
                    </div>
                  </div>
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-start space-x-3 mb-4">
                      <i className="fas fa-edit text-green-600 mt-0.5"></i>
                      <div>
                        <p className="text-sm text-green-700 font-medium mb-1">
                          Correction Instructions
                        </p>
                        <p className="text-sm text-green-600">
                          Edit the form fields below to address the issues mentioned in the review comments.
                          Fields with errors are highlighted in red, warnings in yellow.
                        </p>
                      </div>
                    </div>

                    {/* Dynamic Form Renderer */}
                    <div className="bg-white rounded-lg p-4 border border-gray-300 max-h-96 overflow-y-auto">
                      <SOPFormRenderer
                        formType={selectedSubmission.formData?.formType || 'generic'}
                        initialData={correctedFormData}
                        onDataChange={setCorrectedFormData}
                        mode="edit"
                        className="space-y-4"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Correction Notes */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Correction Notes <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={correctionNotes}
                  onChange={(e) => setCorrectionNotes(e.target.value)}
                  rows={4}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Describe the corrections you made and how you addressed the issues..."
                />
              </div>

              {/* Validation Status Bar */}
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <div className="h-3 w-3 bg-green-400 rounded-full"></div>
                      <span className="text-sm font-medium text-gray-700">Correction Status</span>
                    </div>
                    <div className="text-sm text-gray-600">
                      Review your changes and add correction notes before resubmitting
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 text-sm text-gray-500">
                    <i className="fas fa-save"></i>
                    <span>Changes auto-saved</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center">
                {/* Debug Info */}
                <div className="text-xs text-gray-500">
                  <button
                    onClick={() => {
                      console.log('=== DEBUG INFO CLICKED ===');
                      console.log('Selected submission:', selectedSubmission);
                      console.log('Corrected form data:', correctedFormData);
                      console.log('Correction notes:', correctionNotes);
                      console.log('Form type:', selectedSubmission?.formData?.formType);

                      // Also show an alert for immediate feedback
                      alert(`Debug Info:
Selected Submission ID: ${selectedSubmission?._id}
Form Type: ${selectedSubmission?.formData?.formType}
Corrected Data Available: ${correctedFormData ? 'Yes' : 'No'}
Correction Notes: ${correctionNotes || 'None'}
Check console for full details.`);
                    }}
                    className="px-3 py-1 bg-blue-100 text-blue-800 rounded text-sm hover:bg-blue-200 border border-blue-300"
                  >
                    🐛 Debug Info
                  </button>
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={() => setShowCorrectionModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                    disabled={submittingCorrection}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSubmitCorrection}
                    disabled={submittingCorrection || !correctionNotes.trim()}
                    className="px-6 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md"
                  >
                    {submittingCorrection ? (
                      <>
                        <i className="fas fa-spinner fa-spin mr-2"></i>
                        Submitting Corrections...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-paper-plane mr-2"></i>
                        Submit Corrections
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Revisions;
