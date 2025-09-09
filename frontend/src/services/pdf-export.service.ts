/**
 * ENTERPRISE PDF EXPORT SERVICE
 * Professional PDF generation and export capabilities
 * Version 1.0 - Enterprise Integration
 */
import { api } from './api-fetch';

export interface PDFExportOptions {
  format?: 'A4' | 'Letter';
  orientation?: 'portrait' | 'landscape';
  includeHeader?: boolean;
  includeFooter?: boolean;
  includeWatermark?: boolean;
  watermarkText?: string;
  includeSignatures?: boolean;
  includeAuditTrail?: boolean;
  includeFormData?: boolean;
  includeAttachments?: boolean;
}

export interface ReportOptions {
  dateFrom?: string;
  dateTo?: string;
  status?: string[];
  location?: string[];
  template?: string[];
  groupBy?: 'status' | 'location' | 'template' | 'date';
  includeCharts?: boolean;
  includeStatistics?: boolean;
}

class PDFExportService {

  /**
   * Export single SOP submission as PDF
   */
  async exportSubmission(submissionId: string, options: PDFExportOptions = {}): Promise<Blob> {
    try {
      console.log('📄 Exporting SOP submission:', submissionId, options);
      
      const response = await fetch('/api/pdf/submission', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          submissionId,
          options
        })
      });

      if (!response.ok) {
        throw new Error('PDF export failed');
      }

      const blob = await response.blob();
      console.log('✅ PDF exported successfully');
      return blob;
    } catch (error) {
      console.error('❌ PDF export error:', error);
      throw error;
    }
  }

  /**
   * Export multiple submissions as PDF
   */
  async exportMultipleSubmissions(submissionIds: string[], options: PDFExportOptions = {}): Promise<Blob> {
    try {
      console.log('📄 Exporting multiple submissions:', submissionIds.length, options);
      
      const response = await fetch('/api/pdf/submissions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          submissionIds,
          options
        })
      });

      if (!response.ok) {
        throw new Error('PDF export failed');
      }

      const blob = await response.blob();
      console.log('✅ Multiple PDFs exported successfully');
      return blob;
    } catch (error) {
      console.error('❌ Multiple PDF export error:', error);
      throw error;
    }
  }

  /**
   * Generate compliance report PDF
   */
  async generateComplianceReport(reportOptions: ReportOptions, pdfOptions: PDFExportOptions = {}): Promise<Blob> {
    try {
      console.log('📊 Generating compliance report:', reportOptions, pdfOptions);
      
      const response = await fetch('/api/pdf/compliance-report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          reportOptions,
          pdfOptions
        })
      });

      if (!response.ok) {
        throw new Error('Compliance report generation failed');
      }

      const blob = await response.blob();
      console.log('✅ Compliance report generated successfully');
      return blob;
    } catch (error) {
      console.error('❌ Compliance report error:', error);
      throw error;
    }
  }

  /**
   * Generate audit trail report PDF
   */
  async generateAuditReport(submissionId: string, options: PDFExportOptions = {}): Promise<Blob> {
    try {
      console.log('📋 Generating audit report:', submissionId, options);
      
      const response = await fetch('/api/pdf/audit-report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          submissionId,
          options
        })
      });

      if (!response.ok) {
        throw new Error('Audit report generation failed');
      }

      const blob = await response.blob();
      console.log('✅ Audit report generated successfully');
      return blob;
    } catch (error) {
      console.error('❌ Audit report error:', error);
      throw error;
    }
  }

  /**
   * Download blob as file
   */
  downloadBlob(blob: Blob, filename: string): void {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }

  /**
   * Export and download submission PDF
   */
  async exportAndDownloadSubmission(submissionId: string, filename?: string, options: PDFExportOptions = {}): Promise<void> {
    try {
      const blob = await this.exportSubmission(submissionId, options);
      const defaultFilename = filename || `SOP-Submission-${submissionId}-${new Date().toISOString().split('T')[0]}.pdf`;
      this.downloadBlob(blob, defaultFilename);
    } catch (error) {
      console.error('❌ Export and download error:', error);
      throw error;
    }
  }

  /**
   * Export and download compliance report
   */
  async exportAndDownloadComplianceReport(reportOptions: ReportOptions, filename?: string, pdfOptions: PDFExportOptions = {}): Promise<void> {
    try {
      const blob = await this.generateComplianceReport(reportOptions, pdfOptions);
      const defaultFilename = filename || `Compliance-Report-${new Date().toISOString().split('T')[0]}.pdf`;
      this.downloadBlob(blob, defaultFilename);
    } catch (error) {
      console.error('❌ Export and download compliance report error:', error);
      throw error;
    }
  }

  /**
   * Preview PDF in new window
   */
  async previewSubmission(submissionId: string, options: PDFExportOptions = {}): Promise<void> {
    try {
      const blob = await this.exportSubmission(submissionId, options);
      const url = window.URL.createObjectURL(blob);
      const newWindow = window.open(url, '_blank');
      
      if (!newWindow) {
        throw new Error('Popup blocked. Please allow popups for this site.');
      }
      
      // Clean up URL after window is closed
      newWindow.addEventListener('beforeunload', () => {
        window.URL.revokeObjectURL(url);
      });
    } catch (error) {
      console.error('❌ PDF preview error:', error);
      throw error;
    }
  }

  /**
   * Get PDF export status
   */
  async getExportStatus(exportId: string): Promise<any> {
    try {
      const response = await api.get(`/pdf/status/${exportId}`);
      return response;
    } catch (error) {
      console.error('❌ Export status error:', error);
      throw error;
    }
  }

  /**
   * Cancel PDF export
   */
  async cancelExport(exportId: string): Promise<void> {
    try {
      await api.post(`/pdf/cancel/${exportId}`);
      console.log('✅ Export cancelled');
    } catch (error) {
      console.error('❌ Cancel export error:', error);
      throw error;
    }
  }

  /**
   * Get available PDF templates
   */
  async getTemplates(): Promise<any[]> {
    try {
      const response = await api.get<{ data: any[] }>('/pdf/templates');
      return response.data || [];
    } catch (error) {
      console.error('❌ Get templates error:', error);
      return [];
    }
  }

  /**
   * Validate PDF options
   */
  validateOptions(options: PDFExportOptions): boolean {
    // Add validation logic here
    return true;
  }

  /**
   * Get default PDF options
   */
  getDefaultOptions(): PDFExportOptions {
    return {
      format: 'A4',
      orientation: 'portrait',
      includeHeader: true,
      includeFooter: true,
      includeWatermark: false,
      includeSignatures: true,
      includeAuditTrail: true,
      includeFormData: true,
      includeAttachments: false
    };
  }
}

// Export singleton instance
export const pdfExportService = new PDFExportService();
export default pdfExportService;
