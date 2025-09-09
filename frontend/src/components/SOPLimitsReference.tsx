import React, { useState } from 'react';

interface SOPLimitsReferenceProps {
  className?: string;
}

const SOPLimitsReference: React.FC<SOPLimitsReferenceProps> = ({ className = "" }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const limitsData = [
    {
      category: "Temperature Controls",
      icon: "fa-thermometer-half",
      color: "blue",
      limits: [
        { parameter: "Cooler Temperature", range: "32°F - 40°F", critical: true, regulation: "9 CFR 416.2" },
        { parameter: "Freezer Temperature", range: "≤ 0°F", critical: true, regulation: "9 CFR 416.2" },
        { parameter: "Receiving Temperature", range: "32°F - 40°F", critical: true, regulation: "9 CFR 416.5" },
        { parameter: "Hot Water Temperature", range: "≥ 180°F", critical: true, regulation: "9 CFR 416.2" },
      ]
    },
    {
      category: "Processing Controls",
      icon: "fa-cogs",
      color: "green",
      limits: [
        { parameter: "ZT CCP1 Time", range: "5-15 seconds", critical: true, regulation: "9 CFR 310.25" },
        { parameter: "Acid Rinse Time", range: "10-30 seconds", critical: true, regulation: "9 CFR 310.25" },
        { parameter: "Acid Rinse pH", range: "1.5 - 3.0", critical: true, regulation: "9 CFR 310.25" },
        { parameter: "Max Processing Time", range: "≤ 4 hours", critical: false, regulation: "9 CFR 417.5" },
      ]
    },
    {
      category: "Species & Age Verification",
      icon: "fa-certificate",
      color: "purple",
      limits: [
        { parameter: "Approved Species", range: "Swine, Buffalo, Beef", critical: true, regulation: "9 CFR 309.2" },
        { parameter: "BSE Testing (>30 months)", range: "Required", critical: true, regulation: "9 CFR 310.22" },
        { parameter: "Species Documentation", range: "Required", critical: true, regulation: "9 CFR 320.1" },
      ]
    },
    {
      category: "Weight & Formulation",
      icon: "fa-weight",
      color: "orange",
      limits: [
        { parameter: "Weight Variance", range: "±2%", critical: false, regulation: "9 CFR 317.17" },
        { parameter: "Lot Number Tracking", range: "Required", critical: true, regulation: "9 CFR 320.1" },
        { parameter: "Formulation Records", range: "Required", critical: true, regulation: "9 CFR 317.17" },
      ]
    }
  ];

  return (
    <div className={`bg-white border border-gray-200 rounded-lg ${className}`}>
      <div 
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center">
          <i className="fas fa-book text-blue-600 mr-3"></i>
          <div>
            <h3 className="font-medium text-gray-900">USDA Compliance Limits Reference</h3>
            <p className="text-sm text-gray-600">Critical control points and acceptable ranges</p>
          </div>
        </div>
        <i className={`fas fa-chevron-${isExpanded ? 'up' : 'down'} text-gray-400`}></i>
      </div>

      {isExpanded && (
        <div className="border-t border-gray-200 p-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {limitsData.map((category, categoryIndex) => (
              <div key={categoryIndex} className="space-y-3">
                <div className="flex items-center mb-3">
                  <i className={`fas ${category.icon} text-${category.color}-600 mr-2`}></i>
                  <h4 className="font-medium text-gray-900">{category.category}</h4>
                </div>
                
                <div className="space-y-2">
                  {category.limits.map((limit, limitIndex) => (
                    <div 
                      key={limitIndex} 
                      className={`p-3 rounded-lg border ${
                        limit.critical 
                          ? 'border-red-200 bg-red-50' 
                          : 'border-yellow-200 bg-yellow-50'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center">
                            <span className="font-medium text-gray-900 text-sm">
                              {limit.parameter}
                            </span>
                            {limit.critical && (
                              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                Critical
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-mono text-gray-700 mt-1">
                            {limit.range}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {limit.regulation}
                          </p>
                        </div>
                        <i className={`fas ${
                          limit.critical ? 'fa-exclamation-triangle text-red-600' : 'fa-info-circle text-yellow-600'
                        }`}></i>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t border-gray-200">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start">
                <i className="fas fa-info-circle text-blue-600 mr-3 mt-0.5"></i>
                <div>
                  <h5 className="font-medium text-blue-900 mb-2">Important Notes</h5>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• Critical limits must be met for USDA compliance</li>
                    <li>• Deviations from critical limits require immediate corrective action</li>
                    <li>• All measurements must be documented with initials and timestamps</li>
                    <li>• Non-critical limits are recommendations for best practices</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex justify-between items-center text-xs text-gray-500">
            <span>
              <i className="fas fa-gavel mr-1"></i>
              Based on USDA FSIS Regulations (9 CFR)
            </span>
            <span>
              Last Updated: {new Date().toLocaleDateString()}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default SOPLimitsReference;
