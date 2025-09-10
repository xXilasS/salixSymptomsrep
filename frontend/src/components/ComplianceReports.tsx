import React, { useState } from 'react';

interface ComplianceReportsProps {
  user: any;
}

const ComplianceReports: React.FC<ComplianceReportsProps> = ({ user }) => {
  const [selectedReport, setSelectedReport] = useState('');
  const [dateRange, setDateRange] = useState('30');

  const reportTypes = [
    {
      id: 'screening-compliance',
      name: 'Screening Compliance Report',
      description: 'Track screening completion rates and compliance metrics',
      icon: 'fas fa-chart-bar'
    },
    {
      id: 'risk-assessment',
      name: 'Risk Assessment Summary',
      description: 'Analyze risk levels and disposition patterns',
      icon: 'fas fa-exclamation-triangle'
    },
    {
      id: 'audit-trail',
      name: 'Audit Trail Report',
      description: 'Complete audit trail of all screening activities',
      icon: 'fas fa-clipboard-list'
    },
    {
      id: 'performance-metrics',
      name: 'Performance Metrics',
      description: 'Screening efficiency and quality metrics',
      icon: 'fas fa-tachometer-alt'
    }
  ];

  const generateReport = () => {
    console.log('Generating report:', selectedReport, 'for last', dateRange, 'days');
    // Mock report generation
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Compliance Reports</h1>
            <p className="text-gray-600 mt-1">Generate regulatory and compliance reports</p>
          </div>
          <div className="flex items-center space-x-2">
            <i className="fas fa-file-medical text-teal-600 text-xl"></i>
          </div>
        </div>

        {/* Report Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {reportTypes.map((report) => (
            <div
              key={report.id}
              className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                selectedReport === report.id
                  ? 'border-teal-500 bg-teal-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => setSelectedReport(report.id)}
            >
              <div className="flex items-start space-x-3">
                <div className={`p-2 rounded-lg ${
                  selectedReport === report.id ? 'bg-teal-100 text-teal-600' : 'bg-gray-100 text-gray-600'
                }`}>
                  <i className={report.icon}></i>
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900">{report.name}</h3>
                  <p className="text-sm text-gray-600 mt-1">{report.description}</p>
                </div>
                {selectedReport === report.id && (
                  <i className="fas fa-check-circle text-teal-600"></i>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Report Configuration */}
        {selectedReport && (
          <div className="bg-gray-50 rounded-lg p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Report Configuration</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date Range
                </label>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                >
                  <option value="7">Last 7 days</option>
                  <option value="30">Last 30 days</option>
                  <option value="90">Last 90 days</option>
                  <option value="365">Last year</option>
                  <option value="custom">Custom range</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Format
                </label>
                <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent">
                  <option value="pdf">PDF Report</option>
                  <option value="excel">Excel Spreadsheet</option>
                  <option value="csv">CSV Data</option>
                </select>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between">
              <div className="text-sm text-gray-600">
                Report will include data from the selected time period
              </div>
              <button
                onClick={generateReport}
                className="bg-teal-600 text-white px-6 py-2 rounded-lg hover:bg-teal-700 transition-colors"
              >
                <i className="fas fa-download mr-2"></i>
                Generate Report
              </button>
            </div>
          </div>
        )}

        {/* Recent Reports */}
        <div className="bg-gray-50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Reports</h3>
          
          <div className="space-y-3">
            {[
              {
                name: 'Screening Compliance Report - January 2024',
                date: '2024-01-15',
                type: 'PDF',
                size: '2.3 MB'
              },
              {
                name: 'Risk Assessment Summary - December 2023',
                date: '2024-01-01',
                type: 'Excel',
                size: '1.8 MB'
              },
              {
                name: 'Audit Trail Report - Q4 2023',
                date: '2023-12-31',
                type: 'PDF',
                size: '4.1 MB'
              }
            ].map((report, index) => (
              <div key={index} className="flex items-center justify-between py-3 px-4 bg-white rounded-lg border border-gray-200">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                    <i className="fas fa-file-alt"></i>
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">{report.name}</div>
                    <div className="text-sm text-gray-500">
                      Generated on {new Date(report.date).toLocaleDateString()} • {report.type} • {report.size}
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button className="text-teal-600 hover:text-teal-800 transition-colors">
                    <i className="fas fa-download"></i>
                  </button>
                  <button className="text-gray-400 hover:text-red-600 transition-colors">
                    <i className="fas fa-trash"></i>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComplianceReports;
