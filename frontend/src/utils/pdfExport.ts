// PDF Export Utility for Reports
// This utility provides enhanced PDF export functionality for SOP reports

interface PDFExportOptions {
  title: string;
  filename: string;
  orientation?: 'portrait' | 'landscape';
  includeHeader?: boolean;
  includeFooter?: boolean;
  watermark?: string;
}

interface ReportData {
  reportInfo: {
    type: string;
    generatedAt: string;
    generatedBy: string;
    [key: string]: any;
  };
  [key: string]: any;
}

export class PDFExportService {
  /**
   * Export report data to PDF using browser's print functionality
   * This is a fallback method that works in all browsers
   */
  static exportToPDF(reportData: ReportData, options: PDFExportOptions): void {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      throw new Error('Unable to open print window. Please check popup blockers.');
    }

    const htmlContent = this.generatePrintHTML(reportData, options);

    printWindow.document.write(htmlContent);
    printWindow.document.close();

    // Wait for content to load, then trigger print
    printWindow.onload = () => {
      printWindow.focus();
      printWindow.print();

      // Close window after printing (optional)
      printWindow.onafterprint = () => {
        printWindow.close();
      };
    };
  }

  /**
   * Generate HTML content optimized for PDF printing
   */
  private static generatePrintHTML(reportData: ReportData, options: PDFExportOptions): string {
    const { title, orientation = 'portrait', includeHeader = true, includeFooter = true, watermark } = options;

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${title}</title>
          <meta charset="UTF-8">
          <style>
            ${this.getPrintStyles(orientation, watermark)}
          </style>
        </head>
        <body>
          ${includeHeader ? this.generateHeader(reportData, title) : ''}

          <main class="report-content">
            ${this.generateReportContent(reportData)}
          </main>

          ${includeFooter ? this.generateFooter(reportData) : ''}

          ${watermark ? `<div class="watermark">${watermark}</div>` : ''}
        </body>
      </html>
    `;
  }

  /**
   * Generate CSS styles optimized for PDF printing
   */
  private static getPrintStyles(orientation: string, watermark?: string): string {
    return `
      @page {
        size: ${orientation === 'landscape' ? 'A4 landscape' : 'A4 portrait'};
        margin: 0.75in;
      }

      * {
        box-sizing: border-box;
      }

      body {
        font-family: 'Arial', 'Helvetica', sans-serif;
        font-size: 12px;
        line-height: 1.4;
        color: #333;
        margin: 0;
        padding: 0;
        background: white;
      }

      .report-header {
        border-bottom: 2px solid #2563eb;
        padding-bottom: 20px;
        margin-bottom: 30px;
        text-align: center;
      }

      .company-logo {
        font-size: 24px;
        font-weight: bold;
        color: #2563eb;
        margin-bottom: 10px;
      }

      .report-title {
        font-size: 20px;
        font-weight: bold;
        color: #1f2937;
        margin: 10px 0;
      }

      .report-meta {
        font-size: 11px;
        color: #6b7280;
        margin-top: 10px;
      }

      .section {
        margin: 25px 0;
        page-break-inside: avoid;
      }

      .section-title {
        font-size: 16px;
        font-weight: bold;
        color: #1f2937;
        border-bottom: 1px solid #e5e7eb;
        padding-bottom: 8px;
        margin-bottom: 15px;
        display: flex;
        align-items: center;
      }

      .section-icon {
        margin-right: 8px;
        color: #2563eb;
      }

      .metric-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        gap: 15px;
        margin: 15px 0;
      }

      .metric-card {
        border: 1px solid #e5e7eb;
        border-radius: 6px;
        padding: 15px;
        background: #f9fafb;
      }

      .metric-label {
        font-size: 10px;
        font-weight: 600;
        color: #6b7280;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-bottom: 5px;
      }

      .metric-value {
        font-size: 20px;
        font-weight: bold;
        color: #2563eb;
      }

      .data-table {
        width: 100%;
        border-collapse: collapse;
        margin: 15px 0;
        font-size: 11px;
      }

      .data-table th,
      .data-table td {
        border: 1px solid #e5e7eb;
        padding: 8px 12px;
        text-align: left;
      }

      .data-table th {
        background-color: #f3f4f6;
        font-weight: 600;
        color: #374151;
      }

      .data-table tr:nth-child(even) {
        background-color: #f9fafb;
      }

      .compliance-badge {
        display: inline-block;
        padding: 2px 8px;
        border-radius: 12px;
        font-size: 10px;
        font-weight: 600;
      }

      .compliance-high {
        background-color: #d1fae5;
        color: #065f46;
      }

      .compliance-medium {
        background-color: #fef3c7;
        color: #92400e;
      }

      .compliance-low {
        background-color: #fee2e2;
        color: #991b1b;
      }

      .alert-box {
        border: 1px solid #f59e0b;
        border-radius: 6px;
        padding: 12px;
        background-color: #fffbeb;
        margin: 10px 0;
      }

      .alert-title {
        font-weight: 600;
        color: #92400e;
        margin-bottom: 5px;
      }

      .report-footer {
        border-top: 1px solid #e5e7eb;
        padding-top: 20px;
        margin-top: 40px;
        text-align: center;
        font-size: 10px;
        color: #6b7280;
      }

      .page-break {
        page-break-before: always;
      }

      ${watermark ? `
        .watermark {
          position: fixed;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%) rotate(-45deg);
          font-size: 72px;
          font-weight: bold;
          color: rgba(0, 0, 0, 0.05);
          z-index: -1;
          pointer-events: none;
        }
      ` : ''}

      @media print {
        body {
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }

        .no-print {
          display: none !important;
        }

        .page-break {
          page-break-before: always;
        }
      }
    `;
  }

  /**
   * Generate report header
   */
  private static generateHeader(reportData: ReportData, title: string): string {
    return `
      <header class="report-header">
        <div class="company-logo">🥩 Albion Meat Locker</div>
        <div class="report-title">${title}</div>
        <div class="report-meta">
          <div>Generated on: ${new Date(reportData.reportInfo.generatedAt).toLocaleString()}</div>
          <div>Generated by: ${reportData.reportInfo.generatedBy}</div>
          <div>Report Type: ${reportData.reportInfo.type.toUpperCase()}</div>
        </div>
      </header>
    `;
  }

  /**
   * Generate report content based on data structure
   */
  private static generateReportContent(reportData: ReportData): string {
    let content = '';

    // Executive Summary / Summary Section
    const summary = reportData.summary || reportData.executiveSummary;
    if (summary) {
      content += this.generateSummarySection(summary);
    }

    // Compliance Section
    const compliance = reportData.compliance || reportData.complianceCertification;
    if (compliance) {
      content += this.generateComplianceSection(compliance);
    }

    // Alerts Section (for daily reports)
    if (reportData.alerts) {
      content += this.generateAlertsSection(reportData.alerts);
    }

    // Trends Section
    if (reportData.trends || reportData.quarterlyTrends) {
      content += this.generateTrendsSection(reportData.trends || reportData.quarterlyTrends);
    }

    // Strategic Recommendations
    if (reportData.strategicRecommendations) {
      content += this.generateRecommendationsSection(reportData.strategicRecommendations);
    }

    return content;
  }

  /**
   * Generate summary section
   */
  private static generateSummarySection(summary: any): string {
    // Filter and format summary data (same logic as UI)
    const filteredSummary = Object.entries(summary)
      .filter(([key, value]) => {
        // Filter out MongoDB _id field, null values, and complex objects like weeklyBreakdown
        return key !== '_id' &&
               value !== null &&
               value !== undefined &&
               !Array.isArray(value) &&
               typeof value !== 'object';
      })
      .map(([key, value]) => {
        let formattedValue = value;
        let formattedKey = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());

        if (key === 'avgCorrectionTime') {
          formattedKey = 'Avg Correction Time';
          formattedValue = value === null ? 'N/A' : `${Number(value).toFixed(1)} days`;
        } else if (key === 'avgProcessingTime') {
          formattedKey = 'Avg Processing Time';
          formattedValue = value === null ? 'N/A' : `${Number(value).toFixed(1)} days`;
        } else if (key === 'complianceRate') {
          formattedKey = 'Compliance Rate';
          formattedValue = `${(Number(value) * 100).toFixed(1)}%`;
        } else if (typeof value === 'number' && value % 1 !== 0) {
          formattedValue = Number(value).toFixed(1);
        }

        return [formattedKey, formattedValue];
      });

    return `
      <section class="section">
        <h2 class="section-title">
          <span class="section-icon">📊</span>
          Executive Summary
        </h2>
        <div class="metric-grid">
          ${filteredSummary.map(([title, value]) => `
            <div class="metric-card">
              <div class="metric-label">${title}</div>
              <div class="metric-value">${value}</div>
            </div>
          `).join('')}
        </div>
      </section>
    `;
  }

  /**
   * Generate compliance section
   */
  private static generateComplianceSection(compliance: any): string {
    if (Array.isArray(compliance)) {
      return `
        <section class="section">
          <h2 class="section-title">
            <span class="section-icon">✅</span>
            Compliance Metrics
          </h2>
          <table class="data-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Total Submissions</th>
                <th>Approved</th>
                <th>Compliance Rate</th>
                <th>Risk Score</th>
              </tr>
            </thead>
            <tbody>
              ${compliance.map(item => `
                <tr>
                  <td>${item.category || item._id}</td>
                  <td>${item.totalSubmissions}</td>
                  <td>${item.approved}</td>
                  <td>
                    <span class="compliance-badge ${this.getComplianceClass(item.complianceRate || 0)}">
                      ${(item.complianceRate || 0).toFixed(1)}%
                    </span>
                  </td>
                  <td>${(item.riskScore || 0).toFixed(1)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </section>
      `;
    } else {
      return this.generateSummarySection(compliance);
    }
  }

  /**
   * Generate alerts section
   */
  private static generateAlertsSection(alerts: any): string {
    return `
      <section class="section">
        <h2 class="section-title">
          <span class="section-icon">⚠️</span>
          Alerts & Notifications
        </h2>
        <div class="metric-grid">
          <div class="metric-card">
            <div class="metric-label">Overdue Corrections</div>
            <div class="metric-value" style="color: #dc2626;">${alerts.overdueCorrections}</div>
          </div>
          <div class="metric-card">
            <div class="metric-label">Urgent Items</div>
            <div class="metric-value" style="color: #f59e0b;">${alerts.urgentItems}</div>
          </div>
        </div>
      </section>
    `;
  }

  /**
   * Generate trends section
   */
  private static generateTrendsSection(_trends: any): string {
    return `
      <section class="section">
        <h2 class="section-title">
          <span class="section-icon">📈</span>
          Trends Analysis
        </h2>
        <div class="alert-box">
          <div class="alert-title">Trend Data Available</div>
          <p>Detailed trend analysis data is included in the raw data section.</p>
        </div>
      </section>
    `;
  }

  /**
   * Generate recommendations section
   */
  private static generateRecommendationsSection(recommendations: any[]): string {
    return `
      <section class="section">
        <h2 class="section-title">
          <span class="section-icon">💡</span>
          Strategic Recommendations
        </h2>
        ${recommendations.map(rec => `
          <div class="alert-box">
            <div class="alert-title">
              ${rec.priority.toUpperCase()} PRIORITY - ${rec.category.toUpperCase()}
            </div>
            <p><strong>Recommendation:</strong> ${rec.recommendation}</p>
            <p><strong>Impact:</strong> ${rec.impact}</p>
            <p><strong>Timeline:</strong> ${rec.timeline}</p>
            <p><strong>Resources:</strong> ${rec.resources}</p>
          </div>
        `).join('')}
      </section>
    `;
  }

  /**
   * Generate report footer
   */
  private static generateFooter(reportData: ReportData): string {
    return `
      <footer class="report-footer">
        <p>This report was generated by the Salix SOP Documentation System</p>
        <p>Report ID: ${reportData.reportInfo.type}-${new Date().getTime()}</p>
        <p>For questions about this report, please contact the system administrator</p>
        <p>© ${new Date().getFullYear()} Salix Technologies - All Rights Reserved</p>
      </footer>
    `;
  }

  /**
   * Utility functions
   */
  private static formatLabel(_key: string): string {
    return _key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
  }

  private static getComplianceClass(rate: number): string {
    if (rate >= 80) return 'compliance-high';
    if (rate >= 60) return 'compliance-medium';
    return 'compliance-low';
  }
}

export default PDFExportService;
