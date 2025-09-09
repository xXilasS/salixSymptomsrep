// Unified SOP Data Service
// This service provides consistent data across Dashboard, SOPForms, Submissions, and Approvals

import { showAuthorizationErrorAlert } from '../components/AlertManager';
import { api } from './api-fetch';
import { SOPSubmission } from '../types/sop.types';

export interface DashboardStats {
  pendingSOPs: number;
  approvedSOPs: number;
  revisionSOPs: number;
  totalSubmissions: number;
}

export interface SOPTemplate {
  id: string;
  title: string;
  category: string;
  description: string;
  formType: string;
  lastUpdated: string;
  status: 'approved';
}

class SOPDataService {
  // No need for baseURL or auth headers - api.ts handles this

  // Get all SOP submissions - CLEAN FETCH VERSION
  async getSubmissions(): Promise<SOPSubmission[]> {
    try {
      console.log('📋 Fetching all submissions...');

      const data = await api.get('/sop-submissions');

      // Clean response handling
      let submissions = data;

      // If wrapped in success/data envelope
      if (data.success && Array.isArray(data.data)) {
        submissions = data.data;
      }

      // If it's already an array
      if (Array.isArray(submissions)) {
        console.log('📋 Found submissions:', submissions.length, 'items');
        return submissions;
      }

      console.warn('⚠️ No submissions array found:', data);
      return [];
    } catch (error) {
      console.error('🚨 Error fetching submissions:', error);
      return [];
    }
  }

  // Get dashboard statistics from backend API - CLEAN FETCH VERSION
  async getDashboardStats(): Promise<DashboardStats> {
    try {
      console.log('📊 Fetching dashboard stats...');

      const data = await api.get('/dashboard/stats');

      // Clean response handling - fetch returns the actual data
      console.log('📊 API response:', data);
      console.log('📊 Response keys:', Object.keys(data));

      // Handle different response formats flexibly
      let statsData = data;

      // If wrapped in success/data envelope
      if (data.success && data.data) {
        statsData = data.data;
      }

      // If nested in stats property
      if (data.stats) {
        statsData = data.stats;
      }

      const stats: DashboardStats = {
        pendingSOPs: statsData.pendingSOPs || 0,
        approvedSOPs: statsData.approvedSOPs || 0,
        revisionSOPs: statsData.needsRevision || 0,
        totalSubmissions: statsData.totalSubmissions || 0
      };

      if (process.env.NODE_ENV === 'development') {
        console.log('📊 Processed dashboard stats:', stats);
      }
      return stats;
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('🚨 Error fetching dashboard stats:', error);
      }
      // Return empty stats on error - no mock data
      return {
        pendingSOPs: 0,
        approvedSOPs: 0,
        revisionSOPs: 0,
        totalSubmissions: 0
      };
    }
  }

  // Get recent submissions for dashboard from backend API - CLEAN FETCH VERSION
  async getRecentSubmissions(limit: number = 5): Promise<SOPSubmission[]> {
    try {
      if (process.env.NODE_ENV === 'development') {
        console.log('📋 Fetching recent submissions...');
      }

      const data = await api.get('/dashboard/recent-submissions', { limit });

      // Clean response handling - fetch returns the actual data
      if (process.env.NODE_ENV === 'development') {
        console.log('📋 API response:', data);
        console.log('📋 Response keys:', Object.keys(data));
        console.log('📋 Is direct array:', Array.isArray(data));
      }

      // Handle different response formats flexibly
      let submissionsData = data;

      // If wrapped in success/data envelope
      if (data.success && data.data) {
        submissionsData = data.data;
      }

      // If it's a direct array
      if (Array.isArray(submissionsData)) {
        if (process.env.NODE_ENV === 'development') {
          console.log('📋 Found submissions array:', submissionsData.length, 'items');
        }
        return submissionsData.slice(0, limit);
      }

      // If nested in recentSubmissions property
      if (data.recentSubmissions && Array.isArray(data.recentSubmissions)) {
        if (process.env.NODE_ENV === 'development') {
          console.log('📋 Found nested submissions:', data.recentSubmissions.length, 'items');
        }
        return data.recentSubmissions.slice(0, limit);
      }

      if (process.env.NODE_ENV === 'development') {
        console.warn('⚠️ No submissions array found in response:', data);
      }
      return [];
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('🚨 Error fetching recent submissions:', error);
      }
      // Return empty array on error - no mock data
      return [];
    }
  }

  // Get the interactive SOP templates
  getSOPTemplates(): SOPTemplate[] {
    return [
      {
        id: 'jerky-cook-cool',
        title: 'Jerky Cook and Cool Worksheet',
        category: 'Processing',
        description: 'Production worksheet for jerky cooking and cooling process - HACCP compliance',
        formType: 'table',
        lastUpdated: new Date().toLocaleDateString(),
        status: 'approved'
      },
      {
        id: 'pest-control',
        title: 'Pest Control Log - Meat Processing Establishment',
        category: 'Sanitation',
        description: 'Comprehensive pest control monitoring and documentation for meat processing facilities',
        formType: 'complex',
        lastUpdated: new Date().toLocaleDateString(),
        status: 'approved'
      },
      {
        id: 'sop-check-1',
        title: 'SOP Check 1 - Species Verification',
        category: 'Processing',
        description: 'Critical control point verification for species and age requirements',
        formType: 'table',
        lastUpdated: new Date().toLocaleDateString(),
        status: 'approved'
      },
      {
        id: 'heat-pack',
        title: 'Heat Pack Temperature Log',
        category: 'Temperature Control',
        description: 'Temperature monitoring for heat treatment and packaging processes',
        formType: 'table',
        lastUpdated: new Date().toLocaleDateString(),
        status: 'approved'
      },
      {
        id: 'cooler-temps',
        title: 'Cooler Temperature Monitoring',
        category: 'Storage',
        description: 'Daily temperature monitoring for storage coolers',
        formType: 'grid',
        lastUpdated: new Date().toLocaleDateString(),
        status: 'approved'
      },
      {
        id: 'receiving-log',
        title: 'Product Receiving Temperature Log',
        category: 'Receiving',
        description: 'Temperature verification for incoming products',
        formType: 'table',
        lastUpdated: new Date().toLocaleDateString(),
        status: 'approved'
      },
      {
        id: 'weight-formulation',
        title: 'Weight Formulation Record',
        category: 'Processing',
        description: 'Weight and formulation tracking for processed products',
        formType: 'standard',
        lastUpdated: new Date().toLocaleDateString(),
        status: 'approved'
      },
      {
        id: 'haccp-process-verification-log',
        title: 'HACCP Process Verification Log',
        category: 'HACCP',
        description: 'Critical control point verification and monitoring for HACCP compliance',
        formType: 'complex',
        lastUpdated: new Date().toLocaleDateString(),
        status: 'approved'
      },
      {
        id: 'haccp-fully-cooked-nss',
        title: 'HACCP Fully Cooked NSS',
        category: 'HACCP',
        description: 'HACCP monitoring for fully cooked not shelf stable products',
        formType: 'table',
        lastUpdated: new Date().toLocaleDateString(),
        status: 'approved'
      },
      {
        id: 'haccp-heat-treated-nfc',
        title: 'HACCP Heat Treated NFC',
        category: 'HACCP',
        description: 'HACCP monitoring for heat treated not fully cooked products',
        formType: 'table',
        lastUpdated: new Date().toLocaleDateString(),
        status: 'approved'
      }
    ];
  }

  // Submit a new SOP form - CLEAN FETCH VERSION
  async submitSOPForm(formData: any, templateId: string): Promise<{ success: boolean; data?: any; message?: string }> {
    try {
      if (process.env.NODE_ENV === 'development') {
        console.log('📝 Submitting SOP form...');
      }

      const response = await api.post('/sop-submissions', {
        template: templateId,
        formData: formData,
        status: 'submitted',
        completionDate: new Date().toISOString(),
        submissionDate: new Date().toISOString(),
        location: 'Albion',
        department: 'Production'
      });

      // Clean response handling
      return {
        success: true,
        data: response.data || response,
        message: response.message || 'Form submitted successfully'
      };
    } catch (error: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error('🚨 Error submitting form:', error);
      }

      // Handle authorization errors specifically
      if (error.status === 401 || error.status === 403) {
        showAuthorizationErrorAlert(
          error.data?.message || 'You are not authorized to submit this form. Please check your permissions or contact your administrator.'
        );
        return { success: false, message: 'Authorization error' };
      }

      return { success: false, message: error.data?.message || error.message || 'Network error occurred' };
    }
  }

  // Save SOP form as draft
  async saveDraftSOPForm(formData: any, templateId: string): Promise<{ success: boolean; data?: any; message?: string }> {
    try {
      const response = await api.post('/sop-submissions', {
        template: templateId,
        formData: formData,
        status: 'draft',
        completionDate: null,
        submissionDate: null,
        location: 'Albion Meat Locker',
        department: 'Production'
      });

      // Backend returns { success: true, data: submission, message: "..." }
      // API service already extracts response.data, so response IS the backend response
      return {
        success: true,
        data: response.data,
        message: response.message || 'Draft saved successfully'
      };
    } catch (error: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Error saving SOP draft:', error);
        console.error('Error response data:', error.response?.data);
        console.error('Error response status:', error.response?.status);
      }

      // Handle authorization errors specifically
      if (error.response?.status === 401 || error.response?.status === 403) {
        showAuthorizationErrorAlert(
          error.response?.data?.message || 'You are not authorized to save drafts. Please check your permissions or contact your administrator.'
        );
        return { success: false, message: 'Authorization error' };
      }

      return { success: false, message: error.response?.data?.message || 'Network error occurred while saving draft' };
    }
  }

  // Update existing draft
  async updateDraftSOPForm(submissionId: string, formData: any, templateId: string): Promise<{ success: boolean; data?: any; message?: string }> {
    try {
      const response = await api.put(`/sop-submissions/${submissionId}`, {
        template: templateId,
        formData: formData,
        status: 'draft',
        location: 'Albion Meat Locker',
        department: 'Production'
      });

      // Backend returns { success: true, data: submission, message: "..." }
      // API service already extracts response.data, so response IS the backend response
      return {
        success: true,
        data: response.data,
        message: response.message || 'Draft updated successfully'
      };
    } catch (error: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Error updating SOP draft:', error);
        console.error('Error response data:', error.response?.data);
      }

      // Handle authorization errors specifically
      if (error.response?.status === 401 || error.response?.status === 403) {
        showAuthorizationErrorAlert(
          error.response?.data?.message || 'You are not authorized to update this draft. Please check your permissions or contact your administrator.'
        );
        return { success: false, message: 'Authorization error' };
      }

      return { success: false, message: error.response?.data?.message || 'Network error occurred while updating draft' };
    }
  }

  // Submit a draft (change status from draft to submitted)
  async submitDraft(submissionId: string): Promise<{ success: boolean; data?: any; message?: string }> {
    try {
      const response = await api.put(`/sop-submissions/${submissionId}/submit`);

      // Backend returns { success: true, data: submission, message: "..." }
      // API service already extracts response.data, so response IS the backend response
      return {
        success: true,
        data: response.data,
        message: response.message || 'Draft submitted successfully'
      };
    } catch (error: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Error submitting draft:', error);
        console.error('Error response data:', error.response?.data);
      }

      // Handle authorization errors specifically
      if (error.response?.status === 401 || error.response?.status === 403) {
        showAuthorizationErrorAlert(
          error.response?.data?.message || 'You are not authorized to submit this draft. Please check your permissions or contact your administrator.'
        );
        return { success: false, message: 'Authorization error' };
      }

      return { success: false, message: error.response?.data?.message || 'Network error occurred while submitting draft' };
    }
  }

  // Get template mapping for form submissions
  getTemplateMapping(): { [key: string]: string } {
    return {
      'sop-check-1': '687cbb48049b10d023b68c90',      // Meat Processing
      'heat-pack': '687cbb48049b10d023b68ca8',         // Heat Pack Temperature Log
      'cooler-temps': '687cbb48049b10d023b68cb3',      // Cooler Temperature Monitoring
      'receiving-log': '687cbb48049b10d023b68cba',     // Product Receiving Temperature Log
      'weight-formulation': '687cbb48049b10d023b68cc4', // Weight Formulation Record
      'haccp-process-verification-log': '687cbb48049b10d023b68cc5', // HACCP Process Verification
      'haccp-fully-cooked-nss': '687cbb48049b10d023b68cc6',         // HACCP Fully Cooked NSS
      'haccp-heat-treated-nfc': '687cbb48049b10d023b68cc7'          // HACCP Heat Treated NFC
    };
  }

  // Comprehensive SOP ID to Display Name mapping
  getSOPDisplayName(sopId: string): string {
    const displayNameMapping: { [key: string]: string } = {
      // Modern form types
      'jerky-cook-cool-worksheet': 'Jerky Cook & Cool Worksheet',
      'pest-control-log': 'Pest Control Form',
      'sop-check-1-species-verification': 'SOP Check 1 - Species Verification',
      'heat-pack-temperature-log': 'Heat Pack Temperature Log',
      'cooler-temperature-monitoring': 'Cooler Temperature Monitoring',
      'product-receiving-temperature-log': 'Product Receiving Temperature Log',
      'weight-formulation-record-log': 'Weight Formulation Record',
      'haccp-process-verification-log': 'HACCP Process Verification Log',
      'haccp-fully-cooked-nss': 'HACCP Fully Cooked NSS',
      'haccp-heat-treated-nfc': 'HACCP Heat Treated NFC',

      // Legacy form IDs (for backward compatibility)
      'jerky-cook-cool': 'Jerky Cook & Cool Worksheet',
      'pest-control': 'Pest Control Form',
      'sop-check-1': 'SOP Check 1 - Species Verification',
      'heat-pack': 'Heat Pack Temperature Log',
      'cooler-temps': 'Cooler Temperature Monitoring',
      'receiving-log': 'Product Receiving Temperature Log',
      'weight-formulation': 'Weight Formulation Record',
      'haccp-process': 'HACCP Process Verification Log',
      'haccp-fully-cooked': 'HACCP Fully Cooked NSS',
      'haccp-heat-treated': 'HACCP Heat Treated NFC'
    };

    // Return mapped name or fallback to formatted ID
    return displayNameMapping[sopId] || this.formatSOPIdToDisplayName(sopId);
  }

  // Fallback formatter for unmapped IDs
  private formatSOPIdToDisplayName(sopId: string): string {
    if (!sopId) return 'Unknown Form';

    return sopId
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  // Format date consistently across components
  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString();
  }

  // Get status badge classes consistently
  getStatusBadge(status: string): string {
    const baseClasses = "px-2 inline-flex text-xs leading-5 font-semibold rounded-full";
    switch (status) {
      case 'approved':
        return `${baseClasses} bg-green-100 text-green-800`;
      case 'submitted':
        return `${baseClasses} bg-blue-100 text-blue-800`;
      case 'in-review':
        return `${baseClasses} bg-yellow-100 text-yellow-800`;
      case 'draft':
        return `${baseClasses} bg-gray-100 text-gray-800`;
      case 'rejected':
        return `${baseClasses} bg-red-100 text-red-800`;
      case 'requires-correction':
        return `${baseClasses} bg-orange-100 text-orange-800`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800`;
    }
  }

  // Get status icon consistently
  getStatusIcon(status: string): string {
    switch (status) {
      case 'approved':
        return 'fas fa-check-circle';
      case 'submitted':
      case 'in-review':
        return 'fas fa-clock';
      case 'rejected':
      case 'requires-correction':
        return 'fas fa-times-circle';
      case 'draft':
        return 'fas fa-edit';
      default:
        return 'fas fa-question-circle';
    }
  }

  // Approve submission
  async approveSubmission(submissionId: string, comments?: string): Promise<{ success: boolean; data?: any; message?: string }> {
    try {
      if (process.env.NODE_ENV === 'development') {
        console.log(`✅ Approving submission ${submissionId}...`);
      }
      const response = await api.put(`/sop-submissions/${submissionId}/approve`, {
        comments: comments || 'Approved'
      });
      return {
        success: true,
        data: response.data || response,
        message: response.message || 'Submission approved successfully'
      };
    } catch (error: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error('🚨 Error approving submission:', error);
      }
      return { success: false, message: error.response?.data?.message || 'Failed to approve submission' };
    }
  }

  // Reject submission
  async rejectSubmission(submissionId: string, comments: string): Promise<{ success: boolean; data?: any; message?: string }> {
    try {
      if (process.env.NODE_ENV === 'development') {
        console.log(`❌ Rejecting submission ${submissionId}...`);
      }
      const response = await api.put(`/sop-submissions/${submissionId}/reject`, {
        comments
      });
      return {
        success: true,
        data: response.data || response,
        message: response.message || 'Submission rejected successfully'
      };
    } catch (error: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error('🚨 Error rejecting submission:', error);
      }
      return { success: false, message: error.response?.data?.message || 'Failed to reject submission' };
    }
  }

  // Request revision
  async requestRevision(submissionId: string, comments: string): Promise<{ success: boolean; data?: any; message?: string }> {
    try {
      if (process.env.NODE_ENV === 'development') {
        console.log(`🔄 Requesting revision for submission ${submissionId}...`);
      }
      const response = await api.put(`/sop-submissions/${submissionId}/request-revision`, {
        comments
      });
      return {
        success: true,
        data: response.data || response,
        message: response.message || 'Revision requested successfully'
      };
    } catch (error: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error('🚨 Error requesting revision:', error);
      }
      return { success: false, message: error.response?.data?.message || 'Failed to request revision' };
    }
  }

  // Resubmit submission after revision
  async resubmitSubmission(submissionId: string, formData: any, revisionNotes?: string): Promise<{ success: boolean; data?: any; message?: string }> {
    try {
      if (process.env.NODE_ENV === 'development') {
        console.log(`🔄 Resubmitting submission ${submissionId}...`);
      }
      const response = await api.put(`/sop-submissions/${submissionId}/resubmit`, {
        formData,
        revisionNotes
      });
      return {
        success: true,
        data: response.data || response,
        message: response.message || 'Submission resubmitted successfully'
      };
    } catch (error: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error('🚨 Error resubmitting:', error);
      }
      return { success: false, message: error.response?.data?.message || 'Failed to resubmit submission' };
    }
  }
}

// Export singleton instance
export const sopDataService = new SOPDataService();
export default sopDataService;
