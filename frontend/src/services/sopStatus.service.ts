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
  status: 'draft' | 'submitted' | 'in-review' | 'approved' | 'rejected' | 'needs-correction' | 'resubmitted';
  formData: any;
  reviewComments?: string;
  reviewedBy?: {
    _id: string;
    name: string;
    email: string;
  };
  reviewDate?: string;
  rejectionReason?: string;
  correctionDeadline?: string;
  submissionDate: string;
  version: number;
}

interface StatusChangeNotification {
  id: string;
  submissionId: string;
  recipientId: string;
  recipientEmail: string;
  type: 'approval' | 'rejection' | 'needs_correction' | 'resubmission_required' | 'deadline_reminder';
  title: string;
  message: string;
  actionRequired: boolean;
  actionUrl?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  createdAt: string;
  readAt?: string;
  acknowledgedAt?: string;
}

class SOPStatusService {
  private baseUrl = '/api';

  // Get auth token from localStorage
  private getAuthToken(): string | null {
    return localStorage.getItem('token');
  }

  // Get auth headers
  private getAuthHeaders(): HeadersInit {
    const token = this.getAuthToken();
    return {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    };
  }

  // Approve SOP submission
  async approveSubmission(submissionId: string, comments?: string): Promise<{ success: boolean; message: string; data?: any }> {
    try {
      const response = await fetch(`${this.baseUrl}/sop-submissions/${submissionId}/approve`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ comments })
      });

      const result = await response.json();

      if (result.success) {
        // Send approval notification
        await this.sendApprovalNotification(result.data);
      }

      return result;
    } catch (error) {
      console.error('Error approving submission:', error);
      return { success: false, message: 'Failed to approve submission' };
    }
  }

  // Reject SOP submission
  async rejectSubmission(
    submissionId: string,
    rejectionReason: string,
    correctionDeadline?: string
  ): Promise<{ success: boolean; message: string; data?: any }> {
    try {
      const response = await fetch(`${this.baseUrl}/sop-submissions/${submissionId}/reject`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          rejectionReason,
          correctionDeadline: correctionDeadline || this.getDefaultCorrectionDeadline(),
          status: 'needs-correction'
        })
      });

      const result = await response.json();

      if (result.success) {
        // Send rejection notification
        await this.sendRejectionNotification(result.data, rejectionReason);

        // Create correction task
        await this.createCorrectionTask(result.data);
      }

      return result;
    } catch (error) {
      console.error('Error rejecting submission:', error);
      return { success: false, message: 'Failed to reject submission' };
    }
  }

  // Request corrections for SOP
  async requestCorrections(
    submissionId: string,
    correctionNotes: string,
    specificIssues: string[],
    deadline?: string
  ): Promise<{ success: boolean; message: string; data?: any }> {
    try {
      const response = await fetch(`${this.baseUrl}/sop-submissions/${submissionId}/request-corrections`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          correctionNotes,
          specificIssues,
          deadline: deadline || this.getDefaultCorrectionDeadline(),
          status: 'needs-correction'
        })
      });

      const result = await response.json();

      if (result.success) {
        await this.sendCorrectionRequestNotification(result.data, correctionNotes, specificIssues);
      }

      return result;
    } catch (error) {
      console.error('Error requesting corrections:', error);
      return { success: false, message: 'Failed to request corrections' };
    }
  }

  // Get submissions that need correction by user
  async getSubmissionsNeedingCorrection(userId: string): Promise<SOPSubmission[]> {
    try {
      const response = await fetch(`${this.baseUrl}/sop-submissions/needs-correction/${userId}`, {
        headers: this.getAuthHeaders()
      });

      const result = await response.json();
      return result.success ? result.data : [];
    } catch (error) {
      console.error('Error fetching submissions needing correction:', error);
      return [];
    }
  }

  // Resubmit corrected SOP
  async resubmitCorrectedSOP(
    submissionId: string,
    correctedFormData: any,
    correctionNotes: string
  ): Promise<{ success: boolean; message: string; data?: any }> {
    try {
      console.log('SOPStatusService: Resubmitting SOP', {
        submissionId,
        correctedFormData,
        correctionNotes
      });

      const requestBody = {
        formData: correctedFormData,
        correctionNotes
        // Note: Backend will set status to 'submitted' automatically
      };

      console.log('SOPStatusService: Request body:', requestBody);

      const response = await fetch(`${this.baseUrl}/sop-submissions/${submissionId}/resubmit`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(requestBody)
      });

      console.log('SOPStatusService: Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('SOPStatusService: Response error:', errorText);
        return {
          success: false,
          message: `HTTP ${response.status}: ${errorText}`
        };
      }

      const result = await response.json();
      console.log('SOPStatusService: Response result:', result);

      if (result.success) {
        await this.sendResubmissionNotification(result.data);
      }

      return result;
    } catch (error) {
      console.error('Error resubmitting SOP:', error);
      return {
        success: false,
        message: `Failed to resubmit SOP: ${(error as Error).message || 'Unknown error'}`
      };
    }
  }

  // Send approval notification
  private async sendApprovalNotification(submission: SOPSubmission): Promise<void> {
    const notification: Omit<StatusChangeNotification, 'id' | 'createdAt'> = {
      submissionId: submission._id,
      recipientId: submission.submittedBy._id,
      recipientEmail: submission.submittedBy.email,
      type: 'approval',
      title: `SOP ${submission.documentNumber} Approved`,
      message: `Your SOP submission "${submission.template.title}" has been approved and is now active.`,
      actionRequired: false,
      priority: 'medium'
    };

    await this.sendNotification(notification);
  }

  // Send rejection notification
  private async sendRejectionNotification(submission: SOPSubmission, reason: string): Promise<void> {
    const notification: Omit<StatusChangeNotification, 'id' | 'createdAt'> = {
      submissionId: submission._id,
      recipientId: submission.submittedBy._id,
      recipientEmail: submission.submittedBy.email,
      type: 'rejection',
      title: `SOP ${submission.documentNumber} Requires Corrections`,
      message: `Your SOP submission "${submission.template.title}" needs corrections. Reason: ${reason}`,
      actionRequired: true,
      actionUrl: `/sop-forms/correct/${submission._id}`,
      priority: 'high'
    };

    await this.sendNotification(notification);
  }

  // Send correction request notification
  private async sendCorrectionRequestNotification(
    submission: SOPSubmission,
    notes: string,
    issues: string[]
  ): Promise<void> {
    const notification: Omit<StatusChangeNotification, 'id' | 'createdAt'> = {
      submissionId: submission._id,
      recipientId: submission.submittedBy._id,
      recipientEmail: submission.submittedBy.email,
      type: 'needs_correction',
      title: `Corrections Needed: SOP ${submission.documentNumber}`,
      message: `Please address the following issues in your SOP submission:\n${issues.join('\n• ')}\n\nNotes: ${notes}`,
      actionRequired: true,
      actionUrl: `/sop-forms/correct/${submission._id}`,
      priority: 'high'
    };

    await this.sendNotification(notification);
  }

  // Send resubmission notification
  private async sendResubmissionNotification(submission: SOPSubmission): Promise<void> {
    const notification: Omit<StatusChangeNotification, 'id' | 'createdAt'> = {
      submissionId: submission._id,
      recipientId: submission.reviewedBy?._id || '',
      recipientEmail: submission.reviewedBy?.email || '',
      type: 'resubmission_required',
      title: `SOP ${submission.documentNumber} Resubmitted`,
      message: `${submission.submittedBy.name} has resubmitted corrections for SOP "${submission.template.title}". Please review.`,
      actionRequired: true,
      actionUrl: `/approvals/review/${submission._id}`,
      priority: 'medium'
    };

    await this.sendNotification(notification);
  }

  // Create correction task
  private async createCorrectionTask(submission: SOPSubmission): Promise<void> {
    try {
      await fetch(`${this.baseUrl}/tasks/correction`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          submissionId: submission._id,
          assignedTo: submission.submittedBy._id,
          title: `Correct SOP ${submission.documentNumber}`,
          description: `Address issues in SOP submission: ${submission.template.title}`,
          deadline: submission.correctionDeadline,
          priority: 'high',
          type: 'sop_correction'
        })
      });
    } catch (error) {
      console.error('Error creating correction task:', error);
    }
  }

  // Send notification
  private async sendNotification(notification: Omit<StatusChangeNotification, 'id' | 'createdAt'>): Promise<void> {
    try {
      await fetch(`${this.baseUrl}/notifications`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(notification)
      });
    } catch (error) {
      console.error('Error sending notification:', error);
    }
  }

  // Get default correction deadline (7 days from now)
  private getDefaultCorrectionDeadline(): string {
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + 7);
    return deadline.toISOString();
  }

  // Get status badge configuration
  getStatusBadge(status: string): { className: string; icon: string; text: string } {
    const statusConfig = {
      'draft': { className: 'bg-gray-100 text-gray-800', icon: 'fa-edit', text: 'Draft' },
      'submitted': { className: 'bg-blue-100 text-blue-800', icon: 'fa-paper-plane', text: 'Submitted' },
      'in-review': { className: 'bg-yellow-100 text-yellow-800', icon: 'fa-eye', text: 'In Review' },
      'approved': { className: 'bg-green-100 text-green-800', icon: 'fa-check-circle', text: 'Approved' },
      'rejected': { className: 'bg-red-100 text-red-800', icon: 'fa-times-circle', text: 'Rejected' },
      'needs-correction': { className: 'bg-orange-100 text-orange-800', icon: 'fa-exclamation-triangle', text: 'Needs Correction' },
      'resubmitted': { className: 'bg-purple-100 text-purple-800', icon: 'fa-redo', text: 'Resubmitted' }
    };

    return statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;
  }
}

export default new SOPStatusService();
