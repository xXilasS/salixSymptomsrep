/**
 * PDF GENERATION SERVICE - Enterprise PDF Reports
 * Handles: SOP reports, compliance documents, audit trails, analytics reports
 */

const puppeteer = require('puppeteer');

class PDFService {
  constructor() {
    this.options = {
      format: 'A4',
      border: {
        top: '0.5in',
        right: '0.5in',
        bottom: '0.5in',
        left: '0.5in'
      },
      header: {
        height: '0.75in'
      },
      footer: {
        height: '0.75in'
      }
    };
  }

  /**
   * Generate SOP Submission PDF Report
   */
  async generateSOPReport(sopSubmission, options = {}) {
    let browser;
    try {
      console.log('📄 Generating SOP PDF report...');

      const htmlContent = this.generateSOPHTML(sopSubmission);

      browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });

      const page = await browser.newPage();
      await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

      const pdfOptions = {
        format: 'A4',
        displayHeaderFooter: true,
        headerTemplate: this.getHeaderTemplate(sopSubmission),
        footerTemplate: this.getFooterTemplate(),
        margin: {
          top: '1in',
          bottom: '1in',
          left: '0.5in',
          right: '0.5in'
        },
        ...options
      };

      const pdfBuffer = await page.pdf(pdfOptions);

      console.log('✅ SOP PDF generated successfully');
      return pdfBuffer;
    } catch (error) {
      console.error('❌ PDF generation failed:', error);
      throw new Error(`PDF generation failed: ${error.message}`);
    } finally {
      if (browser) {
        await browser.close();
      }
    }
  }

  /**
   * Generate Compliance Report PDF
   */
  async generateComplianceReport(data, dateRange, options = {}) {
    let browser;
    try {
      console.log('📄 Generating compliance report PDF...');

      const htmlContent = this.generateComplianceHTML(data, dateRange);

      browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });

      const page = await browser.newPage();
      await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

      const pdfOptions = {
        format: 'A4',
        displayHeaderFooter: true,
        headerTemplate: this.getComplianceHeaderTemplate(dateRange),
        footerTemplate: this.getFooterTemplate(),
        margin: {
          top: '1in',
          bottom: '1in',
          left: '0.5in',
          right: '0.5in'
        },
        ...options
      };

      const pdfBuffer = await page.pdf(pdfOptions);

      console.log('✅ Compliance report PDF generated successfully');
      return pdfBuffer;
    } catch (error) {
      console.error('❌ Compliance report PDF generation failed:', error);
      throw new Error(`Compliance report PDF generation failed: ${error.message}`);
    } finally {
      if (browser) {
        await browser.close();
      }
    }
  }

  /**
   * Generate Analytics Dashboard PDF
   */
  async generateAnalyticsReport(analyticsData, options = {}) {
    let browser;
    try {
      console.log('📄 Generating analytics report PDF...');

      const htmlContent = this.generateAnalyticsHTML(analyticsData);

      browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });

      const page = await browser.newPage();
      await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

      const pdfOptions = {
        format: 'A4',
        displayHeaderFooter: true,
        headerTemplate: this.getAnalyticsHeaderTemplate(),
        footerTemplate: this.getFooterTemplate(),
        landscape: true, // Analytics reports often better in landscape
        margin: {
          top: '1in',
          bottom: '1in',
          left: '0.5in',
          right: '0.5in'
        },
        ...options
      };

      const pdfBuffer = await page.pdf(pdfOptions);

      console.log('✅ Analytics report PDF generated successfully');
      return pdfBuffer;
    } catch (error) {
      console.error('❌ Analytics report PDF generation failed:', error);
      throw new Error(`Analytics report PDF generation failed: ${error.message}`);
    } finally {
      if (browser) {
        await browser.close();
      }
    }
  }

  /**
   * Generate SOP HTML Content
   */
  generateSOPHTML(sopSubmission) {
    const formData = sopSubmission.formData || {};
    const template = sopSubmission.template || {};

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>SOP Report - ${template.title || 'SOP Form'}</title>
        <style>
          ${this.getBaseStyles()}
          ${this.getSOPStyles()}
        </style>
      </head>
      <body>
        <div class="container">
          <!-- SOP Header -->
          <div class="sop-header">
            <h1>${template.title || 'SOP Form'}</h1>
            <div class="sop-meta">
              <div class="meta-row">
                <span class="label">Document Number:</span>
                <span class="value">${sopSubmission.documentNumber || 'N/A'}</span>
              </div>
              <div class="meta-row">
                <span class="label">Status:</span>
                <span class="value status-${sopSubmission.status}">${sopSubmission.status?.toUpperCase() || 'UNKNOWN'}</span>
              </div>
              <div class="meta-row">
                <span class="label">Submitted By:</span>
                <span class="value">${sopSubmission.submittedBy?.name || 'Unknown'}</span>
              </div>
              <div class="meta-row">
                <span class="label">Submission Date:</span>
                <span class="value">${new Date(sopSubmission.submissionDate).toLocaleDateString()}</span>
              </div>
              <div class="meta-row">
                <span class="label">Location:</span>
                <span class="value">${sopSubmission.location?.name || sopSubmission.location || 'Unknown'}</span>
              </div>
            </div>
          </div>

          <!-- SOP Content -->
          <div class="sop-content">
            <h2>Form Data</h2>
            ${this.renderFormData(formData)}
          </div>

          <!-- Review Information -->
          ${sopSubmission.reviewedBy ? `
            <div class="review-section">
              <h2>Review Information</h2>
              <div class="review-info">
                <div class="meta-row">
                  <span class="label">Reviewed By:</span>
                  <span class="value">${sopSubmission.reviewedBy.name}</span>
                </div>
                <div class="meta-row">
                  <span class="label">Review Date:</span>
                  <span class="value">${new Date(sopSubmission.reviewDate).toLocaleDateString()}</span>
                </div>
                ${sopSubmission.reviewComments ? `
                  <div class="meta-row">
                    <span class="label">Comments:</span>
                    <span class="value">${sopSubmission.reviewComments}</span>
                  </div>
                ` : ''}
              </div>
            </div>
          ` : ''}

          <!-- Digital Signatures -->
          ${sopSubmission.digitalSignatures && sopSubmission.digitalSignatures.length > 0 ? `
            <div class="signatures-section">
              <h2>Digital Signatures</h2>
              ${sopSubmission.digitalSignatures.map(sig => `
                <div class="signature">
                  <div class="meta-row">
                    <span class="label">Signed By:</span>
                    <span class="value">${sig.signedBy?.name || 'Unknown'}</span>
                  </div>
                  <div class="meta-row">
                    <span class="label">Signed At:</span>
                    <span class="value">${new Date(sig.signedAt).toLocaleString()}</span>
                  </div>
                  <div class="meta-row">
                    <span class="label">Signature Type:</span>
                    <span class="value">${sig.signatureType || 'electronic'}</span>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Render form data as HTML
   */
  renderFormData(formData) {
    if (!formData || typeof formData !== 'object') {
      return '<p>No form data available</p>';
    }

    let html = '<div class="form-data">';

    Object.entries(formData).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        html += `
          <div class="form-field">
            <span class="field-label">${this.formatFieldName(key)}:</span>
            <span class="field-value">${this.formatFieldValue(value)}</span>
          </div>
        `;
      }
    });

    html += '</div>';
    return html;
  }

  /**
   * Format field names for display
   */
  formatFieldName(fieldName) {
    return fieldName
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .replace(/_/g, ' ');
  }

  /**
   * Format field values for display
   */
  formatFieldValue(value) {
    if (Array.isArray(value)) {
      return value.join(', ');
    }
    if (typeof value === 'object') {
      return JSON.stringify(value, null, 2);
    }
    if (typeof value === 'boolean') {
      return value ? 'Yes' : 'No';
    }
    return String(value);
  }

  /**
   * Generate compliance report HTML
   */
  generateComplianceHTML(data, dateRange) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Compliance Report</title>
        <style>
          ${this.getBaseStyles()}
          ${this.getComplianceStyles()}
        </style>
      </head>
      <body>
        <div class="container">
          <div class="report-header">
            <h1>USDA Compliance Report</h1>
            <div class="date-range">
              <strong>Period:</strong> ${dateRange.start} to ${dateRange.end}
            </div>
          </div>

          <div class="compliance-summary">
            <h2>Summary</h2>
            <div class="summary-stats">
              <div class="stat-card">
                <div class="stat-number">${data.totalSOPs || 0}</div>
                <div class="stat-label">Total SOPs</div>
              </div>
              <div class="stat-card">
                <div class="stat-number">${data.approvedSOPs || 0}</div>
                <div class="stat-label">Approved</div>
              </div>
              <div class="stat-card">
                <div class="stat-number">${data.pendingSOPs || 0}</div>
                <div class="stat-label">Pending</div>
              </div>
              <div class="stat-card">
                <div class="stat-number">${data.rejectedSOPs || 0}</div>
                <div class="stat-label">Rejected</div>
              </div>
            </div>
          </div>

          ${data.sopList && data.sopList.length > 0 ? `
            <div class="sop-list">
              <h2>SOP Details</h2>
              <table class="sop-table">
                <thead>
                  <tr>
                    <th>Document #</th>
                    <th>Title</th>
                    <th>Status</th>
                    <th>Submitted By</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  ${data.sopList.map(sop => `
                    <tr>
                      <td>${sop.documentNumber || 'N/A'}</td>
                      <td>${sop.template?.title || 'Unknown'}</td>
                      <td class="status-${sop.status}">${sop.status?.toUpperCase()}</td>
                      <td>${sop.submittedBy?.name || 'Unknown'}</td>
                      <td>${new Date(sop.submissionDate).toLocaleDateString()}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : ''}
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Generate analytics report HTML
   */
  generateAnalyticsHTML(data) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Analytics Report</title>
        <style>
          ${this.getBaseStyles()}
          ${this.getAnalyticsStyles()}
        </style>
      </head>
      <body>
        <div class="container">
          <div class="report-header">
            <h1>SOP Analytics Report</h1>
            <div class="generated-date">
              Generated: ${new Date().toLocaleDateString()}
            </div>
          </div>

          <div class="analytics-content">
            <h2>Performance Metrics</h2>
            <div class="metrics-grid">
              ${Object.entries(data.metrics || {}).map(([key, value]) => `
                <div class="metric-card">
                  <div class="metric-value">${value}</div>
                  <div class="metric-label">${this.formatFieldName(key)}</div>
                </div>
              `).join('')}
            </div>

            ${data.trends ? `
              <div class="trends-section">
                <h2>Trends</h2>
                <div class="trends-content">
                  ${JSON.stringify(data.trends, null, 2)}
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Get header template
   */
  getHeaderTemplate(sopSubmission) {
    return `
      <div style="font-size: 10px; padding: 10px; border-bottom: 1px solid #ccc; width: 100%;">
        <div style="float: left;">Salix SOP System</div>
        <div style="float: right;">Document: ${sopSubmission.documentNumber || 'N/A'}</div>
        <div style="clear: both;"></div>
      </div>
    `;
  }

  /**
   * Get compliance header template
   */
  getComplianceHeaderTemplate(dateRange) {
    return `
      <div style="font-size: 10px; padding: 10px; border-bottom: 1px solid #ccc; width: 100%;">
        <div style="float: left;">USDA Compliance Report</div>
        <div style="float: right;">${dateRange.start} - ${dateRange.end}</div>
        <div style="clear: both;"></div>
      </div>
    `;
  }

  /**
   * Get analytics header template
   */
  getAnalyticsHeaderTemplate() {
    return `
      <div style="font-size: 10px; padding: 10px; border-bottom: 1px solid #ccc; width: 100%;">
        <div style="float: left;">SOP Analytics Report</div>
        <div style="float: right;">Salix SOP System</div>
        <div style="clear: both;"></div>
      </div>
    `;
  }

  /**
   * Get footer template
   */
  getFooterTemplate() {
    return `
      <div style="font-size: 10px; padding: 10px; border-top: 1px solid #ccc; width: 100%;">
        <div style="float: left;">Generated: ${new Date().toLocaleString()}</div>
        <div style="float: right;">Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>
        <div style="clear: both;"></div>
      </div>
    `;
  }

  /**
   * Base CSS styles
   */
  getBaseStyles() {
    return `
      * {
        margin: 0;
        padding: 0;
        box-sizing: border-box;
      }
      
      body {
        font-family: 'Arial', sans-serif;
        font-size: 12px;
        line-height: 1.4;
        color: #333;
      }
      
      .container {
        max-width: 100%;
        margin: 0 auto;
        padding: 20px;
      }
      
      h1 {
        font-size: 24px;
        margin-bottom: 20px;
        color: #2563eb;
        border-bottom: 2px solid #2563eb;
        padding-bottom: 10px;
      }
      
      h2 {
        font-size: 18px;
        margin: 20px 0 10px 0;
        color: #1e40af;
      }
      
      .meta-row {
        display: flex;
        margin-bottom: 8px;
        align-items: flex-start;
      }
      
      .label {
        font-weight: bold;
        min-width: 150px;
        color: #374151;
      }
      
      .value {
        flex: 1;
        color: #111827;
      }
      
      .status-approved { color: #059669; font-weight: bold; }
      .status-rejected { color: #dc2626; font-weight: bold; }
      .status-pending { color: #d97706; font-weight: bold; }
      .status-submitted { color: #2563eb; font-weight: bold; }
      .status-draft { color: #6b7280; font-weight: bold; }
    `;
  }

  /**
   * SOP-specific styles
   */
  getSOPStyles() {
    return `
      .sop-header {
        background: #f8fafc;
        padding: 20px;
        border-radius: 8px;
        margin-bottom: 30px;
        border: 1px solid #e5e7eb;
      }
      
      .sop-meta {
        margin-top: 15px;
      }
      
      .form-data {
        background: #ffffff;
        padding: 20px;
        border: 1px solid #e5e7eb;
        border-radius: 8px;
      }
      
      .form-field {
        display: flex;
        margin-bottom: 12px;
        padding: 8px 0;
        border-bottom: 1px solid #f3f4f6;
      }
      
      .field-label {
        font-weight: bold;
        min-width: 200px;
        color: #374151;
      }
      
      .field-value {
        flex: 1;
        color: #111827;
      }
      
      .review-section,
      .signatures-section {
        margin-top: 30px;
        padding: 20px;
        background: #f9fafb;
        border-radius: 8px;
        border: 1px solid #e5e7eb;
      }
      
      .signature {
        margin-bottom: 15px;
        padding: 10px;
        background: white;
        border-radius: 4px;
        border: 1px solid #d1d5db;
      }
    `;
  }

  /**
   * Compliance report styles
   */
  getComplianceStyles() {
    return `
      .report-header {
        text-align: center;
        margin-bottom: 30px;
      }
      
      .date-range {
        font-size: 14px;
        color: #6b7280;
        margin-top: 10px;
      }
      
      .summary-stats {
        display: flex;
        justify-content: space-around;
        margin: 20px 0;
      }
      
      .stat-card {
        text-align: center;
        padding: 20px;
        background: #f8fafc;
        border-radius: 8px;
        border: 1px solid #e5e7eb;
        min-width: 120px;
      }
      
      .stat-number {
        font-size: 32px;
        font-weight: bold;
        color: #2563eb;
      }
      
      .stat-label {
        font-size: 12px;
        color: #6b7280;
        margin-top: 5px;
      }
      
      .sop-table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 20px;
      }
      
      .sop-table th,
      .sop-table td {
        padding: 12px;
        text-align: left;
        border-bottom: 1px solid #e5e7eb;
      }
      
      .sop-table th {
        background: #f8fafc;
        font-weight: bold;
        color: #374151;
      }
      
      .sop-table tr:hover {
        background: #f9fafb;
      }
    `;
  }

  /**
   * Analytics report styles
   */
  getAnalyticsStyles() {
    return `
      .metrics-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 20px;
        margin: 20px 0;
      }
      
      .metric-card {
        text-align: center;
        padding: 20px;
        background: #f8fafc;
        border-radius: 8px;
        border: 1px solid #e5e7eb;
      }
      
      .metric-value {
        font-size: 28px;
        font-weight: bold;
        color: #2563eb;
      }
      
      .metric-label {
        font-size: 12px;
        color: #6b7280;
        margin-top: 5px;
      }
      
      .trends-section {
        margin-top: 30px;
      }
      
      .trends-content {
        background: #f9fafb;
        padding: 20px;
        border-radius: 8px;
        font-family: monospace;
        font-size: 10px;
        white-space: pre-wrap;
      }
    `;
  }
}

// Export singleton instance
module.exports = new PDFService();
