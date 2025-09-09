// Multi-Tenant Print Service for SOP Documentation System
import { SOPSubmission } from '../types/sop.types';
import { showErrorAlert, showWarningAlert } from '../components/AlertManager';
import tenantService, { TenantConfig } from './tenant.service';

class PrintService {

  // Print a specific SOP submission
  printSubmission(submission: SOPSubmission): void {
    try {
      const printWindow = window.open('', '_blank', 'width=800,height=600');
      if (!printWindow) {
        showWarningAlert(
          'Popup Blocked',
          'Please allow popups for this site to enable printing functionality.',
          {
            text: 'Learn How',
            onClick: () => {
              console.log('Show popup help');
            }
          }
        );
        return;
      }

      const printContent = this.generateSubmissionHTML(submission);

      printWindow.document.open();
      printWindow.document.write(printContent);
      printWindow.document.close();

      // Wait for content to load, then print
      printWindow.onload = () => {
        setTimeout(() => {
          printWindow.print();
          // Don't auto-close, let user close manually
        }, 500);
      };

      // Fallback if onload doesn't fire
      setTimeout(() => {
        if (printWindow && !printWindow.closed) {
          printWindow.print();
        }
      }, 1000);
    } catch (error) {
      console.error('Print error:', error);
      showErrorAlert(
        'Print Error',
        'Unable to open print window. Please try again or check your browser settings.',
        {
          text: 'Try Again',
          onClick: () => {
            this.printSubmission(submission);
          }
        }
      );
    }
  }

  // Print dashboard summary
  printDashboardSummary(stats: any, recentSubmissions: SOPSubmission[]): void {
    try {
      const printWindow = window.open('', '_blank', 'width=800,height=600');
      if (!printWindow) {
        showWarningAlert(
          'Popup Blocked',
          'Please allow popups for this site to enable printing functionality.',
          {
            text: 'Learn How',
            onClick: () => {
              // Show popup help - could open help modal
            }
          }
        );
        return;
      }

      const printContent = this.generateDashboardHTML(stats, recentSubmissions);

      printWindow.document.open();
      printWindow.document.write(printContent);
      printWindow.document.close();

      printWindow.onload = () => {
        setTimeout(() => {
          printWindow.print();
        }, 500);
      };

      // Fallback if onload doesn't fire
      setTimeout(() => {
        if (printWindow && !printWindow.closed) {
          printWindow.print();
        }
      }, 1000);
    } catch (error) {
      // Print error handled by user alert
      showErrorAlert(
        'Print Error',
        'Unable to open print window. Please try again or check your browser settings.',
        {
          text: 'Try Again',
          onClick: () => {
            this.printDashboardSummary(stats, recentSubmissions);
          }
        }
      );
    }
  }

  // Generate HTML for submission printing with dynamic tenant branding
  private generateSubmissionHTML(submission: SOPSubmission): string {
    const tenant = tenantService.getCurrentTenant();
    const currentDate = new Date().toLocaleDateString(tenant.settings.language, {
      timeZone: tenant.settings.timezone
    });

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>SOP Submission - ${submission.documentNumber}</title>
          <style>
            body {
              font-family: ${tenant.branding.fontFamily};
              margin: 15px;
              color: #333;
              line-height: 1.4;
              font-size: 12px;
            }
            .header {
              display: flex;
              align-items: center;
              justify-content: space-between;
              border-bottom: 2px solid ${tenant.branding.primaryColor};
              padding-bottom: 15px;
              margin-bottom: 20px;
            }
            .header-left {
              display: flex;
              align-items: center;
            }
            .logo-img {
              height: 60px;
              width: auto;
              margin-right: 20px;
            }
            .company-info h1 {
              margin: 0;
              font-size: 24px;
              font-weight: bold;
              color: ${tenant.branding.primaryColor};
            }
            .company-info p {
              margin: 5px 0 0 0;
              font-size: 14px;
              color: #666;
            }
            .header-right {
              text-align: right;
              font-size: 14px;
              color: #666;
            }
            .title {
              font-size: 16px;
              font-weight: bold;
              margin-bottom: 3px;
            }
            .subtitle {
              color: #666;
              font-size: 12px;
            }

            /* Compact info section */
            .info-summary {
              background: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 6px;
              padding: 12px;
              margin-bottom: 25px;
              display: grid;
              grid-template-columns: repeat(4, 1fr);
              gap: 15px;
              font-size: 11px;
            }
            .info-item {
              display: flex;
              flex-direction: column;
            }
            .info-label {
              font-weight: bold;
              color: #4a5568;
              margin-bottom: 2px;
              font-size: 10px;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .info-value {
              color: #2d3748;
              font-weight: 500;
            }
            .status {
              display: inline-block;
              padding: 2px 8px;
              border-radius: 12px;
              font-size: 10px;
              font-weight: bold;
              text-transform: uppercase;
            }
            .status-approved { background: ${tenant.branding.accentColor}; color: white; }
            .status-submitted { background: ${tenant.branding.secondaryColor}; color: white; }
            .status-pending { background: #f59e0b; color: white; }
            .status-rejected { background: #ef4444; color: white; }
            .status-requires-correction { background: #8b5cf6; color: white; }

            /* Enhanced form data section - This is the main focus */
            .form-data {
              margin-top: 10px;
              flex: 1;
            }
            .form-title {
              font-size: 18px;
              font-weight: bold;
              margin-bottom: 20px;
              color: #2563eb;
              text-align: center;
              padding: 15px;
              background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
              border: 2px solid #0ea5e9;
              border-radius: 8px;
            }

            /* Enhanced table styling for form data */
            .form-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 25px;
              box-shadow: 0 2px 8px rgba(0,0,0,0.1);
              border-radius: 8px;
              overflow: hidden;
            }
            .form-table th {
              background: linear-gradient(135deg, ${tenant.branding.primaryColor} 0%, ${tenant.branding.secondaryColor} 100%);
              color: white;
              padding: 12px 10px;
              text-align: left;
              font-weight: bold;
              font-size: 12px;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .form-table td {
              border: 1px solid #e2e8f0;
              padding: 10px;
              vertical-align: top;
              font-size: 11px;
            }
            .form-table tbody tr:nth-child(even) {
              background-color: #f8fafc;
            }
            .form-table tbody tr:hover {
              background-color: #e2e8f0;
            }

            /* Form metadata styling */
            .form-metadata {
              background: #f1f5f9;
              border-left: 4px solid #3b82f6;
              padding: 15px;
              margin-bottom: 20px;
              border-radius: 0 6px 6px 0;
            }
            .form-metadata h4 {
              margin: 0 0 10px 0;
              color: #1e40af;
              font-size: 14px;
            }
            .form-metadata-grid {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 10px;
              font-size: 11px;
            }

            /* Enhanced styling for different form types */
            .entry-row {
              border-bottom: 1px solid #e2e8f0;
            }
            .entry-row:last-child {
              border-bottom: none;
            }
            .field-label {
              font-weight: 600;
              color: #374151;
              min-width: 120px;
            }
            .field-value {
              color: #1f2937;
            }

            /* Compact footer */
            .footer {
              margin-top: 30px;
              padding-top: 15px;
              border-top: 1px solid #e2e8f0;
              text-align: center;
              color: #6b7280;
              font-size: 10px;
              background: #f9fafb;
              border-radius: 6px;
              padding: 10px;
            }

            @media print {
              body {
                margin: 10px;
                font-size: 11px;
              }
              .no-print { display: none; }
              .form-data {
                page-break-inside: avoid;
              }
              .form-table {
                page-break-inside: auto;
              }
              .form-table tr {
                page-break-inside: avoid;
                page-break-after: auto;
              }
            }
          </style>
        </head>
        <body>
          <!-- Dynamic Tenant Header -->
          <div class="header">
            <div class="header-left">
              <img src="${tenant.logoUrl || tenant.logo}" alt="${tenant.name}" class="logo-img" />
              <div class="company-info">
                <h1>${tenant.displayName}</h1>
                <p>${tenant.address.street}, ${tenant.address.city}, ${tenant.address.state} ${tenant.address.zipCode}</p>
              </div>
            </div>
            <div class="header-right">
              <p>Phone: ${tenant.contact.phone}</p>
              <p>Email: ${tenant.contact.email}</p>
              <p style="margin-top: 10px; font-weight: bold; color: ${tenant.branding.primaryColor};">
                ${(typeof submission.template === 'object' ? submission.template?.title : null) || this.getFormTypeTitle(submission.formData?.formType) || 'SOP Form'}
              </p>
              <p style="font-size: 12px;">Document: ${submission.documentNumber}</p>
            </div>
          </div>

          <!-- Compact Info Summary -->
          <div class="info-summary">
            <div class="info-item">
              <div class="info-label">Status</div>
              <div class="info-value">
                <span class="status status-${submission.status}">${submission.status.replace('-', ' ')}</span>
              </div>
            </div>
            <div class="info-item">
              <div class="info-label">Submitted By</div>
              <div class="info-value">${(typeof submission.submittedBy === 'object' ? submission.submittedBy?.name : submission.submittedBy) || 'Unknown User'}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Submission Date</div>
              <div class="info-value">${new Date(submission.submissionDate).toLocaleDateString()}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Print Date</div>
              <div class="info-value">${currentDate}</div>
            </div>
          </div>

          ${submission.reviewComments ? `
            <div class="form-metadata">
              <h4>Review Comments</h4>
              <div>${submission.reviewComments}</div>
            </div>
          ` : ''}

          <!-- MAIN FORM DATA SECTION - This gets the most space and attention -->
          <div class="form-data">
            <div class="form-title">
              📋 ${(typeof submission.template === 'object' ? submission.template?.title : null) || 'SOP Form Data'}
            </div>
            ${this.generateEnhancedFormDataHTML(submission.formData)}
          </div>

          <!-- Dynamic Tenant Footer -->
          <div class="footer">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <div>
                <p style="margin: 0;">Certifications: ${tenant.certifications.join(', ')}</p>
                <p style="margin: 5px 0 0 0;">Licenses: ${tenant.licenses.join(', ')}</p>
              </div>
              <div style="text-align: right;">
                <p style="margin: 0;">Generated: ${currentDate}</p>
                <p style="margin: 5px 0 0 0;">Document ID: ${submission._id}</p>
                <p style="margin: 5px 0 0 0; font-weight: bold;">${tenant.displayName} SOP System</p>
              </div>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  // Enhanced form data HTML generator - prioritizes content over metadata
  private generateEnhancedFormDataHTML(formData: any): string {
    if (!formData) return '<div class="no-data">❌ No form data available.</div>';

    let html = '';

    // Weight Formulation Record - Enhanced with better styling
    if (formData.formType === 'weight-formulation-record-log' && formData.entries) {
      html += `<div class="form-metadata">`;
      html += `<h4>📊 Weight Formulation Record Details</h4>`;
      html += `<div class="form-metadata-grid">`;
      if (formData.formData?.date) html += `<div><strong>Date:</strong> ${formData.formData.date}</div>`;
      if (formData.formData?.shift) html += `<div><strong>Shift:</strong> ${formData.formData.shift}</div>`;
      if (formData.formData?.location) html += `<div><strong>Location:</strong> ${formData.formData.location}</div>`;
      html += `</div></div>`;

      html += `<table class="form-table">`;
      html += `<thead><tr>`;
      html += `<th>📅 Date</th><th>⚖️ Belly Weight</th><th>🧂 Cure Weight</th>`;
      html += `<th>🏷️ Lot #</th><th>👤 Monitor</th><th>⚠️ Deviation/Action</th><th>✅ Verification</th>`;
      html += `</tr></thead><tbody>`;

      formData.entries.forEach((entry: any) => {
        html += `<tr>`;
        html += `<td>${entry.date || '-'}</td>`;
        html += `<td>${entry.bellyWeight || '-'}</td>`;
        html += `<td>${entry.cureWeight || '-'}</td>`;
        html += `<td>${entry.lotNumber || '-'}</td>`;
        html += `<td>${entry.monitorInitials || '-'}</td>`;
        html += `<td>${entry.deviationCorrectiveAction || '-'}</td>`;
        html += `<td>${entry.verificationInitials || '-'}</td>`;
        html += `</tr>`;
      });
      html += `</tbody></table>`;
      return html;
    }

    // Cooler Temperature - Enhanced with better styling
    if (formData.formType === 'cooler-temperature' && formData.entries) {
      html += `<div class="form-metadata">`;
      html += `<h4>🌡️ Cooler Temperature Monitoring</h4>`;
      html += `<div class="form-metadata-grid">`;
      if (formData.formData?.date) html += `<div><strong>Date:</strong> ${formData.formData.date}</div>`;
      if (formData.formData?.shift) html += `<div><strong>Shift:</strong> ${formData.formData.shift}</div>`;
      if (formData.formData?.location) html += `<div><strong>Location:</strong> ${formData.formData.location}</div>`;
      html += `</div></div>`;

      html += `<table class="form-table">`;
      html += `<thead><tr>`;
      html += `<th>📅 Date</th><th>🕐 Time</th><th>🌡️ Temperature</th><th>👤 Initials</th><th>📝 Notes</th>`;
      html += `</tr></thead><tbody>`;

      formData.entries.forEach((entry: any) => {
        html += `<tr>`;
        html += `<td>${entry.date || '-'}</td>`;
        html += `<td>${entry.time || '-'}</td>`;
        html += `<td><strong>${entry.temperature || '-'}°F</strong></td>`;
        html += `<td>${entry.initials || '-'}</td>`;
        html += `<td>${entry.notes || '-'}</td>`;
        html += `</tr>`;
      });
      html += `</tbody></table>`;
      return html;
    }

    // Check for other structured data patterns
    if (this.hasTableData(formData)) {
      return this.generateTableFormHTML(formData);
    }

    // Default: Enhanced key-value display
    return this.generateEnhancedKeyValueHTML(formData);
  }

  // Generate enhanced table form HTML
  private generateTableFormHTML(formData: any): string {
    let html = '';

    Object.entries(formData).forEach(([key, value]) => {
      if (key !== 'templateId' && key !== 'status' && key !== 'formType') {
        if (Array.isArray(value) && value.length > 0) {
          html += `<div class="form-section">`;
          html += `<h3 class="section-title">📋 ${this.formatFieldName(key)}</h3>`;
          html += `<table class="form-table">`;

          // Generate headers from first row
          const firstRow = value[0];
          if (typeof firstRow === 'object') {
            html += '<thead><tr>';
            Object.keys(firstRow).forEach(header => {
              html += `<th>${this.formatFieldName(header)}</th>`;
            });
            html += '</tr></thead>';

            // Generate data rows
            html += '<tbody>';
            value.forEach((row: any) => {
              html += '<tr>';
              Object.values(row).forEach(cellValue => {
                html += `<td>${cellValue || '-'}</td>`;
              });
              html += '</tr>';
            });
            html += '</tbody>';
          }
          html += '</table></div>';
        }
      }
    });

    return html;
  }

  // Generate enhanced key-value HTML
  private generateEnhancedKeyValueHTML(formData: any): string {
    let html = '<table class="form-table">';
    html += '<thead><tr><th>📋 Field</th><th>📝 Value</th></tr></thead>';
    html += '<tbody>';

    Object.entries(formData).forEach(([key, value]) => {
      if (key !== 'templateId' && key !== 'status' && key !== 'formType') {
        html += `<tr class="entry-row">`;
        html += `<td class="field-label">${this.formatFieldName(key)}</td>`;
        html += `<td class="field-value">${this.formatFieldValue(value)}</td>`;
        html += `</tr>`;
      }
    });

    html += '</tbody></table>';
    return html;
  }

  // Helper: Check if form has table-based data
  private hasTableData(formData: any): boolean {
    return Object.values(formData).some(value => Array.isArray(value) && value.length > 0);
  }

  // Enhanced field value formatting
  private formatFieldValue(value: any): string {
    if (value === null || value === undefined) return '❌ N/A';
    if (typeof value === 'boolean') return value ? '✅ Yes' : '❌ No';
    if (Array.isArray(value)) return value.join(', ');
    if (typeof value === 'object') return `<pre style="font-size: 10px; margin: 0;">${JSON.stringify(value, null, 2)}</pre>`;
    return String(value);
  }

  // Legacy method for backward compatibility
  private generateFormDataHTML(formData: any): string {
    return this.generateEnhancedFormDataHTML(formData);
  }

  // Format field names for display
  private formatFieldName(fieldName: string): string {
    return fieldName
      .replace(/([A-Z])/g, ' $1') // Add space before capital letters
      .replace(/^./, str => str.toUpperCase()) // Capitalize first letter
      .replace(/_/g, ' ') // Replace underscores with spaces
      .replace(/\b\w/g, l => l.toUpperCase()); // Capitalize each word
  }

  // Helper function to get readable form type titles
  private getFormTypeTitle(formType: string): string {
    // Import sopDataService for centralized mapping
    const sopDataService = require('./sopData.service').default;
    return sopDataService.getSOPDisplayName(formType);
  }

  // Print approval report
  async printApprovalReport(submissions: SOPSubmission[]): Promise<void> {
    try {
      const tenant = tenantService.getCurrentTenant();
      const html = this.generateApprovalReportHTML(submissions, tenant);

      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(html);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
      }
    } catch (error) {
      console.error('Error printing approval report:', error);
      throw error;
    }
  }

  // Generate approval report HTML
  private generateApprovalReportHTML(submissions: SOPSubmission[], tenant: any): string {
    const currentDate = new Date().toLocaleDateString();

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>SOP Approval Report - ${tenant.displayName}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; color: #333; line-height: 1.6; }
            .header { text-align: center; border-bottom: 2px solid #2563eb; padding-bottom: 20px; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #2563eb; margin-bottom: 10px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f8fafc; font-weight: bold; }
            .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; text-align: center; color: #666; font-size: 12px; }
            .status { padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; }
            .status-submitted { background-color: #dbeafe; color: #1e40af; }
            .status-in-review { background-color: #fef3c7; color: #92400e; }
            .status-approved { background-color: #d1fae5; color: #065f46; }
            .status-rejected { background-color: #fee2e2; color: #991b1b; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="logo">${tenant.displayName}</div>
            <div>SOP Approval Report</div>
            <div style="font-size: 14px; color: #666; margin-top: 10px;">Generated on ${currentDate}</div>
          </div>

          <h3>Submissions Pending Approval (${submissions.length})</h3>
          <table>
            <thead>
              <tr>
                <th>Document Number</th>
                <th>Title</th>
                <th>Submitted By</th>
                <th>Submission Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${submissions.map(submission => `
                <tr>
                  <td>${submission.documentNumber}</td>
                  <td>${(typeof submission.template === 'object' ? submission.template?.title : null) || this.getFormTypeTitle(submission.formData?.formType) || 'SOP Form'}</td>
                  <td>${(typeof submission.submittedBy === 'object' ? submission.submittedBy?.name : submission.submittedBy) || 'Unknown User'}</td>
                  <td>${new Date(submission.submissionDate).toLocaleDateString()}</td>
                  <td><span class="status status-${submission.status}">${submission.status.replace('-', ' ')}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="footer">
            <p>Approval report generated on ${currentDate} by ${tenant.displayName} SOP System</p>
          </div>
        </body>
      </html>
    `;
  }

  // Generate dashboard summary HTML
  private generateDashboardHTML(stats: any, recentSubmissions: SOPSubmission[]): string {
    const currentDate = new Date().toLocaleDateString();

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>SOP Dashboard Summary</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; color: #333; line-height: 1.6; }
            .header { text-align: center; border-bottom: 2px solid #2563eb; padding-bottom: 20px; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #2563eb; margin-bottom: 10px; }
            .stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 30px; }
            .stat-box { border: 1px solid #ddd; padding: 20px; text-align: center; border-radius: 5px; }
            .stat-number { font-size: 36px; font-weight: bold; color: #2563eb; }
            .stat-label { color: #666; margin-top: 5px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f8fafc; font-weight: bold; }
            .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; text-align: center; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="logo">🥩 Albion Meat Locker</div>
            <div>SOP Dashboard Summary Report</div>
          </div>

          <div class="stats-grid">
            <div class="stat-box">
              <div class="stat-number">${stats.pendingSOPs}</div>
              <div class="stat-label">Pending SOPs</div>
            </div>
            <div class="stat-box">
              <div class="stat-number">${stats.approvedSOPs}</div>
              <div class="stat-label">Approved SOPs</div>
            </div>
            <div class="stat-box">
              <div class="stat-number">${stats.revisionSOPs}</div>
              <div class="stat-label">Needs Revision</div>
            </div>
          </div>

          <h3>Recent Submissions</h3>
          <table>
            <thead>
              <tr>
                <th>Document Number</th>
                <th>Title</th>
                <th>Submitted By</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${recentSubmissions.map(submission => `
                <tr>
                  <td>${submission.documentNumber}</td>
                  <td>${(typeof submission.template === 'object' ? submission.template?.title : null) || this.getFormTypeTitle(submission.formData?.formType) || 'SOP Form'}</td>
                  <td>${(typeof submission.submittedBy === 'object' ? submission.submittedBy?.name : submission.submittedBy) || 'Unknown User'}</td>
                  <td>${new Date(submission.submissionDate).toLocaleDateString()}</td>
                  <td>${submission.status.replace('-', ' ')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="footer">
            <p>Dashboard summary generated on ${currentDate}</p>
          </div>
        </body>
      </html>
    `;
  }
}

// Export singleton instance
export const printService = new PrintService();
export default printService;
