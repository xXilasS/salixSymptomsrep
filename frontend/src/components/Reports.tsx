import React, { useState } from 'react';
import { showSuccessAlert, showErrorAlert, showWarningAlert } from '../utils/alertUtils';
import PDFExportService from '../utils/pdfExport';
import { apiClient } from '../utils/apiClient';
import { dateUtils } from '../utils/commonUtils';
import { LoadingSpinner, MetricCard, DataTable, StatusBadge } from './common';

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
}

interface ReportsProps {
  user: User | null;
}

// Standardized Report Interfaces
interface ComplianceMetric {
  category: string;
  totalSubmissions: number;
  approved: number;
  rejected: number;
  complianceRate: number;
  riskScore: number;
}

interface PerformanceMetric {
  department: string;
  totalSubmissions: number;
  approved: number;
  rejected: number;
  approvalRate: number;
  avgVersion: number;
}

interface TemplateMetric {
  templateTitle: string;
  documentNumber: string;
  usageCount: number;
  approvalRate: number;
  avgCorrectionCycles: number;
}

interface TrendData {
  date: string;
  submissions: number;
  approved: number;
  rejected: number;
  approvalRate: number;
}

interface AlertData {
  overdueCorrections: number;
  urgentItems: number;
}

interface UserPerformanceMetric {
  userName: string;
  totalSubmissions: number;
  approved: number;
  rejected: number;
  approvalRate: number;
  avgVersion: number;
}

interface CorrectionsData {
  totalCorrections: number;
  avgVersions: number;
  correctionReasons: string[];
}

interface StandardReportData {
  reportInfo: {
    type: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
    period: string;
    generatedAt: string;
    generatedBy: string;
  };
  summary: {
    totalSubmissions: number;
    approved: number;
    rejected: number;
    pending: number;
    complianceRate: number;
    avgProcessingTime: number;
    avgCorrectionTime: number;
  };
  compliance?: ComplianceMetric[];
  performance?: PerformanceMetric[];
  templateAnalysis?: TemplateMetric[];
  userPerformance?: UserPerformanceMetric[];
  trends?: TrendData[];
  alerts?: AlertData;
  corrections?: CorrectionsData;
}

// Legacy interface for backward compatibility
interface ReportData extends StandardReportData {
  // Legacy fields that might exist in old data
  executiveSummary?: any;
  complianceCertification?: any;
  templateEffectiveness?: any;
  userProductivity?: any;
  [key: string]: any;
}

const Reports: React.FC<ReportsProps> = ({ user }) => {
  const [selectedReportType, setSelectedReportType] = useState<string>('daily');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [selectedWeek, setSelectedWeek] = useState<number>(dateUtils.getWeekNumber());
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [selectedQuarter, setSelectedQuarter] = useState<number>(dateUtils.getCurrentQuarter());
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [showReportViewer, setShowReportViewer] = useState<boolean>(false);
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  // Helper function to get report parameters
  const getReportParams = () => {
    switch (selectedReportType) {
      case 'daily':
        return { date: selectedDate };
      case 'weekly':
        return { week: selectedWeek, year: selectedYear };
      case 'monthly':
        return { month: selectedMonth, year: selectedYear };
      case 'quarterly':
        return { quarter: selectedQuarter, year: selectedYear };
      case 'yearly':
        return { year: selectedYear };
      default:
        return {};
    }
  };

  const reportTypes = [
    { value: 'daily', label: 'Daily Report', icon: 'fa-calendar-day', description: 'Today\'s activity and alerts' },
    { value: 'weekly', label: 'Weekly Report', icon: 'fa-calendar-week', description: 'Weekly trends and performance' },
    { value: 'monthly', label: 'Monthly Report', icon: 'fa-calendar-alt', description: 'Monthly compliance metrics' },
    { value: 'quarterly', label: 'Quarterly Report', icon: 'fa-chart-line', description: 'Executive quarterly summary' },
    { value: 'yearly', label: 'Annual Report', icon: 'fa-chart-bar', description: 'Annual compliance certification' }
  ];

  const generateReportData = async () => {
    setLoading(true);
    try {
      const params = getReportParams();
      let response;

      switch (selectedReportType) {
        case 'daily':
          response = await apiClient.getDailyReport(params.date);
          break;
        case 'weekly':
          response = await apiClient.getWeeklyReport(params.week, params.year);
          break;
        case 'monthly':
          response = await apiClient.getMonthlyReport(params.month, params.year);
          break;
        case 'quarterly':
          response = await apiClient.getQuarterlyReport(params.quarter, params.year);
          break;
        case 'yearly':
          response = await apiClient.getYearlyReport(params.year);
          break;
        default:
          throw new Error(`Unknown report type: ${selectedReportType}`);
      }

      if (response.success) {
        setReportData(response.data);
      } else {
        throw new Error(response.error || 'Failed to generate report');
      }
    } catch (error) {
      console.error('Error generating report:', error);
      showErrorAlert('Report Generation Failed', `Failed to generate report: ${(error as Error).message}`);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = async () => {
    if (!user) {
      showErrorAlert('Authentication Error', 'Please log in to generate reports.');
      return;
    }

    try {
      await generateReportData();
      setShowReportViewer(true);
      showSuccessAlert('Report Generated', 'Report has been generated successfully.');
    } catch (error) {
      console.error('Error generating report:', error);
      // Error already handled in generateReportData
    }
  };

  const printReport = () => {
    if (!reportData) {
      showWarningAlert('No Report', 'Please generate a report first.');
      return;
    }

    // Create a new window for printing
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(generatePrintHTML());
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
    }
  };

  const exportToPDF = async () => {
    if (!reportData) {
      showWarningAlert('No Report', 'Please generate a report first.');
      return;
    }

    try {
      const reportTitle = reportTypes.find(type => type.value === selectedReportType)?.label || 'Report';
      const filename = `${reportTitle.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;

      PDFExportService.exportToPDF(reportData, {
        title: `${reportTitle} - Albion Meat Locker`,
        filename: filename,
        orientation: selectedReportType === 'yearly' ? 'landscape' : 'portrait',
        includeHeader: true,
        includeFooter: true,
        watermark: 'CONFIDENTIAL'
      });

      showSuccessAlert(
        'PDF Export Started',
        'Your browser\'s print dialog will open. Select "Save as PDF" to download the report.'
      );
    } catch (error) {
      console.error('Error exporting to PDF:', error);
      showErrorAlert('PDF Export Failed', `Failed to export report to PDF: ${(error as Error).message}`);
    }
  };

  const generatePrintHTML = (): string => {
    if (!reportData) return '';

    const reportTitle = reportTypes.find(type => type.value === selectedReportType)?.label || 'Report';

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${reportTitle} - Albion Meat Locker</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #2563eb; }
            .report-title { font-size: 20px; margin: 10px 0; }
            .report-info { font-size: 14px; color: #666; }
            .section { margin: 20px 0; }
            .section-title { font-size: 18px; font-weight: bold; color: #333; border-bottom: 1px solid #ddd; padding-bottom: 5px; }
            .metric-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin: 15px 0; }
            .metric-card { border: 1px solid #ddd; padding: 15px; border-radius: 5px; }
            .metric-label { font-weight: bold; color: #666; font-size: 12px; }
            .metric-value { font-size: 24px; font-weight: bold; color: #2563eb; }
            .table { width: 100%; border-collapse: collapse; margin: 15px 0; }
            .table th, .table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            .table th { background-color: #f5f5f5; font-weight: bold; }
            .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #666; }
            @media print { body { margin: 0; } .no-print { display: none; } }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="logo">🥩 Albion Meat Locker</div>
            <div class="report-title">${reportTitle}</div>
            <div class="report-info">
              Generated on ${new Date(reportData.reportInfo.generatedAt).toLocaleString()} by ${reportData.reportInfo.generatedBy}
            </div>
          </div>

          ${generateReportContent()}

          <div class="footer">
            <p>This report was generated by the Albion Meat Locker SOP Documentation System</p>
            <p>For questions about this report, contact: ${user?.email}</p>
          </div>
        </body>
      </html>
    `;
  };

  const generateReportContent = (): string => {
    if (!reportData) return '';

    let content = '';

    // Add standardized summary section for all reports
    if (reportData.summary || reportData.executiveSummary) {
      const summary = reportData.summary || reportData.executiveSummary;

      // Standardized summary metrics for print
      const standardMetrics = [
        { label: 'Total Submissions', value: summary.totalSubmissions },
        { label: 'Approved', value: summary.approved },
        { label: 'Rejected', value: summary.rejected },
        { label: 'Pending', value: summary.pending },
        {
          label: 'Compliance Rate',
          value: summary.complianceRate ? `${(Number(summary.complianceRate) * 100).toFixed(1)}%` : 'N/A'
        },
        {
          label: 'Avg Processing Time',
          value: summary.avgProcessingTime ? `${Number(summary.avgProcessingTime).toFixed(1)} days` : 'N/A'
        },
        {
          label: 'Avg Correction Time',
          value: summary.avgCorrectionTime ? `${Number(summary.avgCorrectionTime).toFixed(1)} days` : 'N/A'
        }
      ].filter(metric => metric.value !== undefined && metric.value !== null);

      content += `
        <div class="section">
          <div class="section-title">📊 Summary</div>
          <div class="metric-grid">
            ${standardMetrics.map(metric => `
              <div class="metric-card">
                <div class="metric-label">${metric.label}</div>
                <div class="metric-value">${metric.value}</div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    // Add standardized compliance section if available
    if (reportData.compliance || reportData.complianceCertification) {
      const compliance = reportData.compliance || reportData.complianceCertification;

      if (Array.isArray(compliance) && compliance.length > 0) {
        content += `
          <div class="section">
            <div class="section-title">✅ Compliance Metrics</div>
            <table class="table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Total Submissions</th>
                  <th>Approved</th>
                  <th>Rejected</th>
                  <th>Compliance Rate</th>
                  <th>Risk Score</th>
                </tr>
              </thead>
              <tbody>
                ${compliance.map(item => `
                  <tr>
                    <td>${item.category || item._id || 'Unknown'}</td>
                    <td>${item.totalSubmissions || 0}</td>
                    <td>${item.approved || 0}</td>
                    <td>${item.rejected || 0}</td>
                    <td>${(item.complianceRate || 0).toFixed(1)}%</td>
                    <td>${(item.riskScore || 0).toFixed(1)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
      }
    }

    // Add alerts section for daily reports
    if (reportData.alerts) {
      content += `
        <div class="section">
          <div class="section-title">⚠️ Alerts & Notifications</div>
          <div class="metric-grid">
            <div class="metric-card">
              <div class="metric-label">Overdue Corrections</div>
              <div class="metric-value">${reportData.alerts.overdueCorrections}</div>
            </div>
            <div class="metric-card">
              <div class="metric-label">Urgent Items</div>
              <div class="metric-value">${reportData.alerts.urgentItems}</div>
            </div>
          </div>
        </div>
      `;
    }

    // Add trends section for weekly/monthly reports
    if (reportData.trends && (reportData.trends as any).dailyBreakdown) {
      content += `
        <div class="section">
          <div class="section-title">📈 Trends Analysis</div>
          <table class="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Submissions</th>
                <th>Approved</th>
                <th>Rejected</th>
                <th>Approval Rate</th>
              </tr>
            </thead>
            <tbody>
              ${(reportData.trends as any).dailyBreakdown.map((item: any) => {
                const rate = item.submissions > 0 ? (item.approved / item.submissions * 100) : 0;
                return `
                  <tr>
                    <td>${item._id?.date || 'N/A'}</td>
                    <td>${item.submissions}</td>
                    <td>${item.approved}</td>
                    <td>${item.rejected}</td>
                    <td>${rate.toFixed(1)}%</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    // Add performance section
    if (reportData.performance && (reportData.performance as any).byDepartment) {
      content += `
        <div class="section">
          <div class="section-title">👥 Performance Analysis</div>
          <table class="table">
            <thead>
              <tr>
                <th>Department</th>
                <th>Total</th>
                <th>Approved</th>
                <th>Rejected</th>
                <th>Approval Rate</th>
              </tr>
            </thead>
            <tbody>
              ${(reportData.performance as any).byDepartment.map((item: any) => `
                <tr>
                  <td>${item.department || 'Unassigned'}</td>
                  <td>${item.totalSubmissions}</td>
                  <td>${item.approved}</td>
                  <td>${item.rejected}</td>
                  <td>${item.approvalRate?.toFixed(1)}%</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    // Add standardized template analysis section
    if (reportData.templateAnalysis || reportData.templateEffectiveness) {
      const templateData = reportData.templateAnalysis || reportData.templateEffectiveness;

      if (Array.isArray(templateData) && templateData.length > 0) {
        content += `
          <div class="section">
            <div class="section-title">📋 Template Analysis</div>
            <table class="table">
              <thead>
                <tr>
                  <th>Template</th>
                  <th>Document #</th>
                  <th>Usage Count</th>
                  <th>Approval Rate</th>
                  <th>Avg Corrections</th>
                </tr>
              </thead>
              <tbody>
                ${templateData.map((item: any) => `
                  <tr>
                    <td>${item.templateTitle || item.title || 'Unknown Template'}</td>
                    <td>${item.documentNumber || 'N/A'}</td>
                    <td>${item.usageCount || 0}</td>
                    <td>${item.approvalRate?.toFixed(1) || '0.0'}%</td>
                    <td>${item.avgCorrectionCycles?.toFixed(1) || '0.0'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
      }
    }

    return content;
  };

  const renderDateSelector = () => {
    switch (selectedReportType) {
      case 'daily':
        return (
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700">Date:</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        );
      case 'weekly':
        return (
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium text-gray-700">Week:</label>
              <input
                type="number"
                min="1"
                max="53"
                value={selectedWeek}
                onChange={(e) => setSelectedWeek(parseInt(e.target.value))}
                className="w-20 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium text-gray-700">Year:</label>
              <input
                type="number"
                min="2020"
                max="2030"
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                className="w-24 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        );
      case 'monthly':
        return (
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium text-gray-700">Month:</label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {new Date(2000, i, 1).toLocaleString('default', { month: 'long' })}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium text-gray-700">Year:</label>
              <input
                type="number"
                min="2020"
                max="2030"
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                className="w-24 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        );
      case 'quarterly':
        return (
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium text-gray-700">Quarter:</label>
              <select
                value={selectedQuarter}
                onChange={(e) => setSelectedQuarter(parseInt(e.target.value))}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value={1}>Q1 (Jan-Mar)</option>
                <option value={2}>Q2 (Apr-Jun)</option>
                <option value={3}>Q3 (Jul-Sep)</option>
                <option value={4}>Q4 (Oct-Dec)</option>
              </select>
            </div>
            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium text-gray-700">Year:</label>
              <input
                type="number"
                min="2020"
                max="2030"
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                className="w-24 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        );
      case 'yearly':
        return (
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700">Year:</label>
            <input
              type="number"
              min="2020"
              max="2030"
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="w-24 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">📊 Reports Dashboard</h1>
        <p className="text-gray-600">Generate comprehensive SOP compliance and performance reports</p>
      </div>

      {!showReportViewer ? (
        <div className="space-y-6">
          {/* Report Type Selection */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Select Report Type</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {reportTypes.map((type) => (
                <div
                  key={type.value}
                  onClick={() => setSelectedReportType(type.value)}
                  className={`p-4 border-2 rounded-lg cursor-pointer transition-all duration-200 ${
                    selectedReportType === type.value
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <i className={`fas ${type.icon} text-2xl ${
                      selectedReportType === type.value ? 'text-blue-600' : 'text-gray-400'
                    }`}></i>
                    <div>
                      <h3 className={`font-semibold ${
                        selectedReportType === type.value ? 'text-blue-900' : 'text-gray-900'
                      }`}>
                        {type.label}
                      </h3>
                      <p className="text-sm text-gray-600">{type.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Date/Period Selection */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Select Period</h2>
            {renderDateSelector()}
          </div>

          {/* Action Buttons */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Generate Report</h2>
            <div className="flex space-x-4">
              <button
                onClick={handleGenerateReport}
                disabled={loading}
                className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
              >
                {loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i>
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <i className="fas fa-chart-bar"></i>
                    <span>Generate Report</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Report Viewer Header */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-semibold text-gray-900">
                  {reportTypes.find(type => type.value === selectedReportType)?.label}
                </h2>
                <p className="text-gray-600">
                  Generated on {new Date(reportData?.reportInfo.generatedAt || '').toLocaleString()}
                </p>
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowReportViewer(false)}
                  className="flex items-center space-x-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors duration-200"
                >
                  <i className="fas fa-arrow-left"></i>
                  <span>Back</span>
                </button>
                <button
                  onClick={printReport}
                  className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors duration-200"
                >
                  <i className="fas fa-print"></i>
                  <span>Print</span>
                </button>
                <button
                  onClick={exportToPDF}
                  className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors duration-200"
                >
                  <i className="fas fa-file-pdf"></i>
                  <span>Export PDF</span>
                </button>
                <button
                  onClick={handleGenerateReport}
                  disabled={loading}
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors duration-200"
                >
                  <i className="fas fa-sync-alt"></i>
                  <span>Refresh</span>
                </button>
              </div>
            </div>
          </div>

          {/* Report Content */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <ReportViewer reportData={reportData} reportType={selectedReportType} />
          </div>
        </div>
      )}
    </div>
  );
};

// Report Viewer Component
interface ReportViewerProps {
  reportData: ReportData | null;
  reportType: string;
}

const ReportViewer: React.FC<ReportViewerProps> = ({ reportData, reportType }) => {
  if (!reportData) {
    return <div className="text-center text-gray-500">No report data available</div>;
  }

  const renderSummarySection = () => {
    // Use standardized summary structure with fallback to legacy
    const summary = reportData.summary || reportData.executiveSummary;
    if (!summary) return null;

    // Standardized summary metrics
    const standardMetrics = [
      { key: 'totalSubmissions', label: 'Total Submissions', value: summary.totalSubmissions },
      { key: 'approved', label: 'Approved', value: summary.approved },
      { key: 'rejected', label: 'Rejected', value: summary.rejected },
      { key: 'pending', label: 'Pending', value: summary.pending },
      {
        key: 'complianceRate',
        label: 'Compliance Rate',
        value: summary.complianceRate ? `${(Number(summary.complianceRate) * 100).toFixed(1)}%` : 'N/A'
      },
      {
        key: 'avgProcessingTime',
        label: 'Avg Processing Time',
        value: summary.avgProcessingTime ? `${Number(summary.avgProcessingTime).toFixed(1)} days` : 'N/A'
      },
      {
        key: 'avgCorrectionTime',
        label: 'Avg Correction Time',
        value: summary.avgCorrectionTime ? `${Number(summary.avgCorrectionTime).toFixed(1)} days` : 'N/A'
      }
    ].filter(metric => metric.value !== undefined && metric.value !== null);

    return (
      <div className="mb-8">
        <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
          <i className="fas fa-chart-pie mr-2 text-blue-600"></i>
          Summary
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {standardMetrics.map((metric) => (
            <MetricCard
              key={metric.key}
              title={metric.label}
              value={metric.value}
              size="sm"
              color="blue"
            />
          ))}
        </div>
      </div>
    );
  };

  const renderComplianceSection = () => {
    // Use standardized compliance structure with fallback to legacy
    const compliance = reportData.compliance || reportData.complianceCertification;
    if (!compliance || !Array.isArray(compliance)) return null;

    const complianceColumns = [
      {
        key: 'category',
        label: 'Category',
        sortable: true,
        render: (value: any, row: any) => value || row._id || 'Unknown'
      },
      { key: 'totalSubmissions', label: 'Total', sortable: true },
      { key: 'approved', label: 'Approved', sortable: true },
      { key: 'rejected', label: 'Rejected', sortable: true },
      {
        key: 'complianceRate',
        label: 'Compliance Rate',
        sortable: true,
        render: (value: number) => <StatusBadge status={`${value?.toFixed(1)}%`} type="compliance" value={value} />
      },
      {
        key: 'riskScore',
        label: 'Risk Score',
        sortable: true,
        render: (value: number) => value?.toFixed(1) || '0.0'
      }
    ];

    return (
      <div className="mb-8">
        <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
          <i className="fas fa-check-circle mr-2 text-green-600"></i>
          Compliance Metrics
        </h3>
        <DataTable
          data={compliance}
          columns={complianceColumns}
          emptyMessage="No compliance data available"
        />
      </div>
    );
  };

  const renderAlertsSection = () => {
    if (!reportData.alerts) return null;

    return (
      <div className="mb-8">
        <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
          <i className="fas fa-exclamation-triangle mr-2 text-yellow-600"></i>
          Alerts & Notifications
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <MetricCard
            title="Overdue Corrections"
            value={reportData.alerts.overdueCorrections}
            icon="fas fa-clock"
            color="red"
            size="md"
          />
          <MetricCard
            title="Urgent Items"
            value={reportData.alerts.urgentItems}
            icon="fas fa-exclamation"
            color="yellow"
            size="md"
          />
        </div>
      </div>
    );
  };

  const renderTrendsSection = () => {
    const trends = reportData.trends;
    const weeklyBreakdown = (reportData.summary as any)?.weeklyBreakdown;

    if (!trends && !weeklyBreakdown) return null;

    return (
      <div className="mb-8">
        <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
          <i className="fas fa-chart-line mr-2 text-blue-600"></i>
          Trends Analysis
        </h3>

        {(trends as any)?.dailyBreakdown && (
          <div>
            <h4 className="text-lg font-medium text-gray-800 mb-3">Daily Breakdown</h4>
            <DataTable
              data={(trends as any).dailyBreakdown}
              columns={[
                { key: 'date', label: 'Date', render: (value: any, row: any) => row._id?.date || value },
                { key: 'submissions', label: 'Submissions', sortable: true },
                { key: 'approved', label: 'Approved', sortable: true },
                { key: 'rejected', label: 'Rejected', sortable: true },
                {
                  key: 'approvalRate',
                  label: 'Approval Rate',
                  render: (value: any, row: any) => {
                    const rate = row.submissions > 0 ? (row.approved / row.submissions * 100) : 0;
                    return <StatusBadge status={`${rate.toFixed(1)}%`} type="compliance" value={rate} />;
                  }
                }
              ]}
              emptyMessage="No trend data available"
            />
          </div>
        )}

        {weeklyBreakdown && (
          <div>
            <h4 className="text-lg font-medium text-gray-800 mb-3">Weekly Status Breakdown</h4>
            <DataTable
              data={weeklyBreakdown}
              columns={[
                { key: 'week', label: 'Week', render: (value: any, row: any) => `Week ${row._id?.week || value}` },
                { key: 'status', label: 'Status', render: (value: any, row: any) => <StatusBadge status={row._id?.status || value} /> },
                { key: 'count', label: 'Count', sortable: true }
              ]}
              emptyMessage="No weekly breakdown available"
            />
          </div>
        )}
      </div>
    );
  };

  const renderPerformanceSection = () => {
    const performance = reportData.performance;
    if (!performance) return null;

    return (
      <div className="mb-8">
        <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
          <i className="fas fa-users mr-2 text-purple-600"></i>
          Performance Analysis
        </h3>

        {(performance as any).byDepartment && (
          <div>
            <h4 className="text-lg font-medium text-gray-800 mb-3">Department Performance</h4>
            <DataTable
              data={(performance as any).byDepartment}
              columns={[
                { key: 'department', label: 'Department', render: (value: any) => value || 'Unassigned' },
                { key: 'totalSubmissions', label: 'Total', sortable: true },
                { key: 'approved', label: 'Approved', sortable: true },
                { key: 'rejected', label: 'Rejected', sortable: true },
                {
                  key: 'approvalRate',
                  label: 'Approval Rate',
                  sortable: true,
                  render: (value: number) => <StatusBadge status={`${value?.toFixed(1)}%`} type="compliance" value={value} />
                },
                { key: 'avgVersion', label: 'Avg Version', render: (value: number) => value?.toFixed(2) }
              ]}
              emptyMessage="No performance data available"
            />
          </div>
        )}
      </div>
    );
  };

  const renderTemplateAnalysisSection = () => {
    // Use standardized templateAnalysis structure with fallback to legacy
    const templateAnalysis = reportData.templateAnalysis || reportData.templateEffectiveness;
    if (!templateAnalysis || !Array.isArray(templateAnalysis)) return null;

    const templateColumns = [
      {
        key: 'templateTitle',
        label: 'Template',
        render: (value: any, row: any) => value || row.title || 'Unknown Template'
      },
      { key: 'documentNumber', label: 'Document #' },
      { key: 'usageCount', label: 'Usage Count', sortable: true },
      {
        key: 'approvalRate',
        label: 'Approval Rate',
        sortable: true,
        render: (value: number) => <StatusBadge status={`${value?.toFixed(1)}%`} type="compliance" value={value} />
      },
      {
        key: 'avgCorrectionCycles',
        label: 'Avg Corrections',
        sortable: true,
        render: (value: number) => value?.toFixed(1) || '0.0'
      }
    ];

    return (
      <div className="mb-8">
        <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
          <i className="fas fa-file-alt mr-2 text-green-600"></i>
          Template Analysis
        </h3>
        <DataTable
          data={templateAnalysis}
          columns={templateColumns}
          emptyMessage="No template analysis available"
        />
      </div>
    );
  };

  const renderUserPerformanceSection = () => {
    // Use standardized userPerformance structure with fallback to legacy
    const userPerformance = reportData.userPerformance || reportData.userProductivity;
    if (!userPerformance || !Array.isArray(userPerformance)) return null;

    const userColumns = [
      { key: 'userName', label: 'User', sortable: true },
      { key: 'totalSubmissions', label: 'Total Submissions', sortable: true },
      { key: 'approved', label: 'Approved', sortable: true },
      { key: 'rejected', label: 'Rejected', sortable: true },
      {
        key: 'approvalRate',
        label: 'Approval Rate',
        sortable: true,
        render: (value: number) => <StatusBadge status={`${value?.toFixed(1)}%`} type="compliance" value={value} />
      },
      {
        key: 'avgVersion',
        label: 'Avg Version',
        sortable: true,
        render: (value: number) => value?.toFixed(2) || '1.0'
      }
    ];

    return (
      <div className="mb-8">
        <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
          <i className="fas fa-user-chart mr-2 text-indigo-600"></i>
          User Performance
        </h3>
        <DataTable
          data={userPerformance}
          columns={userColumns}
          emptyMessage="No user performance data available"
        />
      </div>
    );
  };

  const renderCorrectionsSection = () => {
    const corrections = reportData.corrections;
    if (!corrections) return null;

    return (
      <div className="mb-8">
        <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
          <i className="fas fa-edit mr-2 text-orange-600"></i>
          Corrections Analysis
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <MetricCard
            title="Total Corrections"
            value={corrections.totalCorrections || 0}
            icon="fas fa-redo"
            color="orange"
            size="sm"
          />
          <MetricCard
            title="Avg Versions"
            value={corrections.avgVersions?.toFixed(1) || 'N/A'}
            icon="fas fa-code-branch"
            color="blue"
            size="sm"
          />
          <MetricCard
            title="Correction Reasons"
            value={corrections.correctionReasons?.length || 0}
            icon="fas fa-list"
            color="purple"
            size="sm"
          />
        </div>

        {corrections.correctionReasons && corrections.correctionReasons.length > 0 && (
          <div>
            <h4 className="text-lg font-medium text-gray-800 mb-3">Common Correction Reasons</h4>
            <div className="bg-gray-50 p-4 rounded-lg">
              <ul className="space-y-2">
                {corrections.correctionReasons.map((reason: any, index: number) => (
                  <li key={index} className="flex items-start">
                    <i className="fas fa-exclamation-circle text-orange-500 mt-1 mr-2"></i>
                    <span className="text-gray-700">{reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {renderSummarySection()}
      {renderComplianceSection()}
      {renderAlertsSection()}
      {renderTrendsSection()}
      {renderPerformanceSection()}
      {renderCorrectionsSection()}
      {renderTemplateAnalysisSection()}
      {renderUserPerformanceSection()}
    </div>
  );
};

export default Reports;
