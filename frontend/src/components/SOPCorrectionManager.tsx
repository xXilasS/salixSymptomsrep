import React, { useState, useEffect } from 'react';
import sopDataService from '../services/sopData.service';
import { showSuccessAlert, showErrorAlert, showWarningAlert } from './AlertManager';
import FormDataDisplay from './FormDataDisplay';
import SOPFormRenderer from './SOPFormRenderer';

interface SOPSubmission {
  _id: string;
  documentNumber: string;
  template: {
    _id: string;
    title: string;
    category: string;
  };
  submittedBy: {
    _id: string;
    name: string;
    email: string;
  };
  status: string;
  formData: any;
  reviewComments?: string;
  rejectionReason?: string;
  correctionDeadline?: string;
  submissionDate: string;
  version: number;
}

interface SOPCorrectionManagerProps {
  user: any;
  onCorrectionComplete?: () => void;
}

const SOPCorrectionManager: React.FC<SOPCorrectionManagerProps> = ({ user, onCorrectionComplete }) => {
  const [submissionsNeedingCorrection, setSubmissionsNeedingCorrection] = useState<SOPSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubmission, setSelectedSubmission] = useState<SOPSubmission | null>(null);
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);
  const [correctionNotes, setCorrectionNotes] = useState('');
  const [correctedFormData, setCorrectedFormData] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user?._id) {
      fetchSubmissionsNeedingCorrection();

      // Check if we need to focus on a specific submission from notification
      const focusSubmissionId = sessionStorage.getItem('focusSubmissionId');
      if (focusSubmissionId) {
        console.log('🔧 Focusing on correction from notification:', focusSubmissionId);
        // Clear the focus ID after using it
        sessionStorage.removeItem('focusSubmissionId');

        // Scroll to the submission after a short delay
        setTimeout(() => {
          const element = document.getElementById(`correction-${focusSubmissionId}`);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            // Add a highlight effect
            element.classList.add('ring-2', 'ring-yellow-500', 'ring-opacity-50');
            setTimeout(() => {
              element.classList.remove('ring-2', 'ring-yellow-500', 'ring-opacity-50');
            }, 3000);
          }
        }, 500);
      }
    }
  }, [user]);

  const fetchSubmissionsNeedingCorrection = async () => {
    try {
      setLoading(true);
      console.log('🔧 Fetching submissions needing correction for user:', user._id);

      // Get all submissions for the user
      const allSubmissions = await sopDataService.getSubmissions();
      console.log('📋 All submissions:', allSubmissions.length);

      // Filter for submissions that need correction and belong to this user
      // Only 'requires-correction' status can be resubmitted
      const needingCorrection = allSubmissions.filter(submission => {
        const submittedByEmail = typeof submission.submittedBy === 'string'
          ? submission.submittedBy
          : submission.submittedBy?.email;
        return submittedByEmail === user.email && submission.status === 'requires-correction';
      });

      console.log('🔧 Submissions needing correction:', needingCorrection.length);
      setSubmissionsNeedingCorrection(needingCorrection as any);
    } catch (error) {
      console.error('❌ Error fetching submissions needing correction:', error);
      showErrorAlert('Error', 'Failed to load submissions needing correction');
      setSubmissionsNeedingCorrection([]);
    } finally {
      setLoading(false);
    }
  };

  const handleStartCorrection = (submission: SOPSubmission) => {
    setSelectedSubmission(submission);
    setCorrectedFormData(submission.formData);
    setCorrectionNotes('');
    setShowCorrectionModal(true);
  };

  const handleSubmitCorrection = async () => {
    if (!selectedSubmission || !correctedFormData) return;

    if (!correctionNotes.trim()) {
      showWarningAlert('Missing Information', 'Please provide notes about the corrections made.');
      return;
    }

    try {
      setSubmitting(true);
      console.log('🔧 Resubmitting corrected SOP:', selectedSubmission._id);
      const result = await sopDataService.resubmitSubmission(
        selectedSubmission._id,
        correctedFormData,
        correctionNotes
      );

      if (result.success) {
        showSuccessAlert(
          'Corrections Submitted!',
          'Your corrected SOP has been resubmitted for review.',
          {
            text: 'View Status',
            onClick: () => {
              // Could navigate to submissions page
              console.log('Navigate to submissions');
            }
          }
        );

        setShowCorrectionModal(false);
        setSelectedSubmission(null);
        await fetchSubmissionsNeedingCorrection();
        onCorrectionComplete?.();
      } else {
        showErrorAlert('Submission Failed', result.message);
      }
    } catch (error) {
      console.error('Error submitting correction:', error);
      showErrorAlert('Error', 'Failed to submit corrections');
    } finally {
      setSubmitting(false);
    }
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (submissionsNeedingCorrection.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-center py-12">
          <i className="fas fa-check-circle text-green-400 text-6xl mb-4"></i>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">All Caught Up!</h3>
          <p className="text-gray-500">
            You have no SOPs that need corrections at this time.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center">
              <i className="fas fa-exclamation-triangle text-orange-600 mr-3"></i>
              SOPs Requiring Corrections
            </h2>
            <p className="text-gray-600 mt-1">
              {submissionsNeedingCorrection.length} submission{submissionsNeedingCorrection.length !== 1 ? 's' : ''} need{submissionsNeedingCorrection.length === 1 ? 's' : ''} your attention
            </p>
          </div>
          <div className="text-sm text-orange-600 bg-orange-50 px-3 py-2 rounded-lg">
            <i className="fas fa-clock mr-1"></i>
            Action Required
          </div>
        </div>
      </div>

      {/* Submissions List */}
      <div className="space-y-4">
        {submissionsNeedingCorrection.map((submission) => {
          const deadlineStatus = getDeadlineStatus(submission.correctionDeadline);

          return (
            <div
              key={submission._id}
              id={`correction-${submission._id}`}
              className="bg-white rounded-lg shadow border-l-4 border-orange-400 p-6 transition-all duration-200"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {submission.documentNumber || 'No Document Number'} - {(typeof submission.template === 'object' ? submission.template?.title : null) || 'Unknown Template'}
                    </h3>
                    <span className="ml-3 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                      <i className="fas fa-exclamation-triangle mr-1"></i>
                      Needs Correction
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <p className="text-sm text-gray-600">
                        <strong>Category:</strong> {(typeof submission.template === 'object' ? submission.template?.category : null) || 'Unknown Category'}
                      </p>
                      <p className="text-sm text-gray-600">
                        <strong>Original Submission:</strong> {new Date(submission.submissionDate).toLocaleDateString()}
                      </p>
                      <p className="text-sm text-gray-600">
                        <strong>Version:</strong> {submission.version}
                      </p>
                    </div>
                    <div>
                      {submission.correctionDeadline && (
                        <div className="flex items-center">
                          <strong className="text-sm text-gray-600 mr-2">Deadline:</strong>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${deadlineStatus.className}`}>
                            <i className={`fas ${deadlineStatus.status === 'overdue' ? 'fa-exclamation-circle' : 'fa-clock'} mr-1`}></i>
                            {deadlineStatus.text}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {submission.rejectionReason && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                      <h4 className="font-medium text-red-800 mb-2 flex items-center">
                        <i className="fas fa-times-circle mr-2"></i>
                        Rejection Reason
                      </h4>
                      <p className="text-red-700 text-sm">{submission.rejectionReason}</p>
                    </div>
                  )}

                  {submission.reviewComments && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                      <h4 className="font-medium text-blue-800 mb-2 flex items-center">
                        <i className="fas fa-comment mr-2"></i>
                        Review Comments
                      </h4>
                      <p className="text-blue-700 text-sm">{submission.reviewComments}</p>
                    </div>
                  )}
                </div>

                <div className="ml-6 flex flex-col space-y-2">
                  <button
                    onClick={() => handleStartCorrection(submission)}
                    className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-md text-sm font-medium flex items-center"
                  >
                    <i className="fas fa-edit mr-2"></i>
                    Start Correction
                  </button>
                  <button
                    onClick={() => {
                      setSelectedSubmission(submission);
                      // Could show view-only modal
                    }}
                    className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-md text-sm font-medium flex items-center"
                  >
                    <i className="fas fa-eye mr-2"></i>
                    View Details
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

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
                          Edit the form fields below to address the issues mentioned in the rejection reason.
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

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowCorrectionModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitCorrection}
                  disabled={submitting || !correctionNotes.trim()}
                  className="px-4 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <i className="fas fa-spinner fa-spin mr-2"></i>
                      Submitting...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-check mr-2"></i>
                      Submit Corrections
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SOPCorrectionManager;
