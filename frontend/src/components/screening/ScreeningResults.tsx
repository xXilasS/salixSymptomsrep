import React, { useState, useEffect } from 'react';
import mockSymptomScreeningApi, { ScreeningResult } from '../../services/mockSymptomScreeningApi';
import { showErrorAlert } from '../AlertManager';

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  tenant: string;
}

interface ScreeningResult {
  _id: string;
  resultId: string;
  sessionId: string;
  guideTitle: string;
  disposition: {
    tag: string;
    category: string;
    description: string;
    severity: string;
  };
  riskLevel: string;
  completedAt: string;
  createdBy: {
    name: string;
    email: string;
  };
  session: {
    patientInfo: {
      firstName?: string;
      lastName?: string;
      facilityName?: string;
      operatorName?: string;
    };
  };
}

interface ScreeningResultsProps {
  user: User;
  onBack: () => void;
}

const ScreeningResults: React.FC<ScreeningResultsProps> = ({ user, onBack }) => {
  const [results, setResults] = useState<ScreeningResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedResult, setSelectedResult] = useState<ScreeningResult | null>(null);
  const [filters, setFilters] = useState({
    disposition: '',
    riskLevel: '',
    dateRange: '30' // days
  });

  useEffect(() => {
    fetchResults();
  }, [filters]);

  const fetchResults = async () => {
    try {
      setLoading(true);
      const params: any = {
        limit: 50,
        page: 1,
        sortBy: 'completedAt',
        sortOrder: 'desc'
      };

      if (filters.disposition) params.disposition = filters.disposition;
      if (filters.riskLevel) params.riskLevel = filters.riskLevel;
      if (filters.dateRange) {
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - parseInt(filters.dateRange));
        params.dateRange = `${startDate.toISOString()},${endDate.toISOString()}`;
      }

      const data = await mockSymptomScreeningApi.getResults(user._id);
      setResults(data || []);
    } catch (error: any) {
      console.error('Error fetching results:', error);
      showErrorAlert('Failed to load screening results');
      // Set mock data for development
      setResults([
        {
          _id: '1',
          resultId: 'result_001',
          sessionId: 'session_001',
          guideTitle: 'Chest Pain Screening',
          disposition: {
            tag: 'ER_NOW',
            category: 'emergency',
            description: 'Immediate emergency room evaluation required',
            severity: 'critical'
          },
          riskLevel: 'critical',
          completedAt: '2024-01-20T14:30:00Z',
          createdBy: { name: 'Dr. Smith', email: 'dr.smith@example.com' },
          session: {
            patientInfo: {
              firstName: 'John',
              lastName: 'Doe',
              facilityName: 'General Hospital Emergency Department'
            }
          }
        },
        {
          _id: '2',
          resultId: 'result_002',
          sessionId: 'session_002',
          guideTitle: 'Fever Assessment',
          disposition: {
            tag: 'MONITOR_SYMPTOMS_HOME',
            category: 'routine',
            description: 'Monitor symptoms at home and return if worsens',
            severity: 'low'
          },
          riskLevel: 'minimal',
          completedAt: '2024-01-20T13:15:00Z',
          createdBy: { name: 'Nurse Johnson', email: 'nurse.johnson@example.com' },
          session: {
            patientInfo: {
              firstName: 'Jane',
              lastName: 'Smith',
              facilityName: 'Community Health Center'
            }
          }
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const getDispositionColor = (category: string, severity: string) => {
    if (category === 'emergency' || severity === 'critical') return 'bg-red-100 text-red-800';
    if (category === 'urgent' || severity === 'high') return 'bg-orange-100 text-orange-800';
    if (category === 'routine' || severity === 'low') return 'bg-green-100 text-green-800';
    if (category === 'follow-up' || severity === 'medium') return 'bg-yellow-100 text-yellow-800';
    return 'bg-blue-100 text-blue-800';
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'critical': return 'bg-red-100 text-red-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'moderate': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-blue-100 text-blue-800';
      case 'minimal': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getPatientName = (result: ScreeningResult) => {
    const { patientInfo } = result.session;
    if (patientInfo.firstName && patientInfo.lastName) {
      return `${patientInfo.firstName} ${patientInfo.lastName}`;
    }
    if (patientInfo.operatorName) {
      return patientInfo.operatorName;
    }
    return 'Unknown';
  };

  if (selectedResult) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Screening Result Details</h2>
            <p className="text-gray-600 mt-1">Result ID: {selectedResult.resultId}</p>
          </div>
          <button
            onClick={() => setSelectedResult(null)}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 flex items-center"
          >
            <i className="fas fa-arrow-left mr-2"></i>
            Back to Results
          </button>
        </div>

        {/* Result Details */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Basic Information */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Basic Information</h3>
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-gray-700">Guide</label>
                  <p className="text-gray-900">{selectedResult.guideTitle}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Patient/Subject</label>
                  <p className="text-gray-900">{getPatientName(selectedResult)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Facility</label>
                  <p className="text-gray-900">{selectedResult.session.patientInfo.facilityName || 'N/A'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Completed</label>
                  <p className="text-gray-900">{formatDate(selectedResult.completedAt)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Conducted By</label>
                  <p className="text-gray-900">{selectedResult.createdBy.name}</p>
                </div>
              </div>
            </div>

            {/* Disposition and Risk */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Assessment Results</h3>
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-gray-700">Disposition</label>
                  <div className="mt-1">
                    <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${getDispositionColor(selectedResult.disposition.category, selectedResult.disposition.severity)}`}>
                      {selectedResult.disposition.tag.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-gray-600 text-sm mt-1">{selectedResult.disposition.description}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Risk Level</label>
                  <div className="mt-1">
                    <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${getRiskColor(selectedResult.riskLevel)}`}>
                      {selectedResult.riskLevel.toUpperCase()}
                    </span>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Category</label>
                  <p className="text-gray-900 capitalize">{selectedResult.disposition.category.replace('-', ' ')}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Severity</label>
                  <p className="text-gray-900 capitalize">{selectedResult.disposition.severity}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Results & History</h1>
          <p className="text-gray-600 mt-1">View completed screening results and historical data</p>
        </div>
        <button
          onClick={onBack}
          className="px-4 py-2 text-gray-600 hover:text-gray-800 flex items-center"
        >
          <i className="fas fa-arrow-left mr-2"></i>
          Back to Dashboard
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Disposition
            </label>
            <select
              value={filters.disposition}
              onChange={(e) => setFilters({...filters, disposition: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            >
              <option value="">All Dispositions</option>
              <option value="ER_NOW">Emergency</option>
              <option value="URGENT_CARE_NOW">Urgent Care</option>
              <option value="NURSE_TRIAGE_IMMEDIATE">Nurse Triage Immediate</option>
              <option value="APPT_WITHIN_24H_PCP">Appointment Within 24H</option>
              <option value="APPT_WITHIN_48H_PCP">Appointment Within 48H</option>
              <option value="NURSE_TRIAGE_WITHIN_4H">Nurse Triage Within 4H</option>
              <option value="MONITOR_SYMPTOMS_HOME">Monitor Symptoms at Home</option>
              <option value="SELF_CARE_HOME_REMEDIES">Self Care Home Remedies</option>
              <option value="FOLLOW_UP_REQUIRED">Follow Up Required</option>
              <option value="TELEHEALTH_CONSULTATION">Telehealth Consultation</option>
              <option value="SPECIALIST_REFERRAL">Specialist Referral</option>
              <option value="PHARMACY_CONSULTATION">Pharmacy Consultation</option>
              <option value="RETURN_IF_WORSENS">Return If Worsens</option>
              <option value="SCHEDULE_ROUTINE_FOLLOWUP">Schedule Routine Follow-up</option>
              <option value="CONTINUE_CURRENT_TREATMENT">Continue Current Treatment</option>
              <option value="MEDICATION_ADJUSTMENT_NEEDED">Medication Adjustment Needed</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Risk Level
            </label>
            <select
              value={filters.riskLevel}
              onChange={(e) => setFilters({...filters, riskLevel: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            >
              <option value="">All Risk Levels</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="moderate">Moderate</option>
              <option value="low">Low</option>
              <option value="minimal">Minimal</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Date Range
            </label>
            <select
              value={filters.dateRange}
              onChange={(e) => setFilters({...filters, dateRange: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
              <option value="365">Last year</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
          <span className="ml-3 text-gray-600">Loading results...</span>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Patient/Subject
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Guide
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Disposition
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Risk Level
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Completed
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {results.map((result) => (
                  <tr key={result._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {getPatientName(result)}
                        </div>
                        <div className="text-sm text-gray-500">
                          {result.session.patientInfo.facilityName}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {result.guideTitle}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getDispositionColor(result.disposition.category, result.disposition.severity)}`}>
                        {result.disposition.tag.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getRiskColor(result.riskLevel)}`}>
                        {result.riskLevel.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(result.completedAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => setSelectedResult(result)}
                        className="text-teal-600 hover:text-teal-900"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {results.length === 0 && (
            <div className="text-center py-12">
              <i className="fas fa-clipboard-list text-4xl text-gray-300 mb-4"></i>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No results found</h3>
              <p className="text-gray-600">
                No screening results match your current filters
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ScreeningResults;
