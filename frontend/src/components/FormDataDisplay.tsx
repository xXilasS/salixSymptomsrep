import React from 'react';
import SOPLimitsValidator from './SOPLimitsValidator';

interface FormDataDisplayProps {
  formData: any;
  title?: string;
  className?: string;
}

const FormDataDisplay: React.FC<FormDataDisplayProps> = ({
  formData,
  title = "Form Data",
  className = ""
}) => {
  if (!formData || typeof formData !== 'object') {
    return (
      <div className={`bg-gray-50 p-4 rounded-lg ${className}`}>
        <h4 className="font-medium text-gray-900 mb-2">{title}</h4>
        <p className="text-sm text-gray-500">No form data available</p>
      </div>
    );
  }

  const renderValue = (key: string, value: any): React.ReactNode => {
    if (value === null || value === undefined) {
      return <span className="text-gray-400 italic">Not provided</span>;
    }

    if (typeof value === 'boolean') {
      return (
        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
          value ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
        }`}>
          <i className={`fas ${value ? 'fa-check' : 'fa-times'} mr-1`}></i>
          {value ? 'Yes' : 'No'}
        </span>
      );
    }

    if (typeof value === 'string' && value.includes('T') && value.includes('Z')) {
      // Likely a date string
      try {
        const date = new Date(value);
        return (
          <span className="text-gray-700">
            {date.toLocaleDateString()} {date.toLocaleTimeString()}
          </span>
        );
      } catch {
        return <span className="text-gray-700">{value}</span>;
      }
    }

    if (Array.isArray(value)) {
      if (value.length === 0) {
        return <span className="text-gray-400 italic">No entries</span>;
      }

      return (
        <div className="space-y-2">
          {value.map((item, index) => (
            <div key={index} className="bg-white border border-gray-200 rounded p-3">
              <div className="text-xs font-medium text-gray-500 mb-2">Entry {index + 1}</div>
              {typeof item === 'object' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Object.entries(item).map(([subKey, subValue]) => (
                    <div key={subKey} className="text-sm">
                      <span className="font-medium text-gray-600 capitalize">
                        {subKey.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}:
                      </span>
                      <span className="ml-2 text-gray-800">{String(subValue)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <span className="text-gray-700">{String(item)}</span>
              )}
            </div>
          ))}
        </div>
      );
    }

    if (typeof value === 'object') {
      return (
        <div className="bg-white border border-gray-200 rounded p-3 space-y-2">
          {Object.entries(value).map(([subKey, subValue]) => (
            <div key={subKey} className="flex flex-col sm:flex-row sm:items-center">
              <span className="font-medium text-gray-600 capitalize sm:w-1/3">
                {subKey.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}:
              </span>
              <span className="text-gray-800 sm:w-2/3 sm:ml-2">
                {renderValue(subKey, subValue)}
              </span>
            </div>
          ))}
        </div>
      );
    }

    return <span className="text-gray-700">{String(value)}</span>;
  };

  const formatFieldName = (key: string): string => {
    return key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase());
  };

  const getFieldIcon = (key: string): string => {
    const iconMap: { [key: string]: string } = {
      temperature: 'fa-thermometer-half',
      time: 'fa-clock',
      date: 'fa-calendar',
      weight: 'fa-weight',
      packages: 'fa-box',
      humidity: 'fa-tint',
      inspector: 'fa-user-check',
      shift: 'fa-business-time',
      location: 'fa-map-marker-alt',
      supplier: 'fa-truck',
      product: 'fa-box-open',
      lotNumber: 'fa-barcode',
      acceptable: 'fa-check-circle',
      corrective: 'fa-tools',
      initials: 'fa-signature',
      notes: 'fa-sticky-note',
      entries: 'fa-list',
      readings: 'fa-chart-line',
      formType: 'fa-file-alt',
      submittedBy: 'fa-user',
      submittedAt: 'fa-clock',
      metadata: 'fa-info-circle'
    };

    const lowerKey = key.toLowerCase();
    for (const [mapKey, icon] of Object.entries(iconMap)) {
      if (lowerKey.includes(mapKey.toLowerCase())) {
        return icon;
      }
    }
    return 'fa-info-circle';
  };

  // Filter out metadata and system fields for cleaner display
  const filteredData = Object.entries(formData).filter(([key]) =>
    !['_id', '__v', 'createdAt', 'updatedAt'].includes(key)
  );

  return (
    <div className={`bg-gray-50 p-4 rounded-lg ${className}`}>
      <h4 className="font-medium text-gray-900 mb-4 flex items-center">
        <i className="fas fa-file-alt mr-2 text-blue-600"></i>
        {title}
      </h4>

      {filteredData.length === 0 ? (
        <p className="text-sm text-gray-500">No form data available</p>
      ) : (
        <>
          <div className="space-y-4 mb-6">
            {filteredData.map(([key, value]) => (
              <div key={key} className="border-b border-gray-200 pb-3 last:border-b-0 last:pb-0">
                <div className="flex items-center mb-2">
                  <i className={`fas ${getFieldIcon(key)} text-blue-600 mr-2`}></i>
                  <span className="font-medium text-gray-700">
                    {formatFieldName(key)}
                  </span>
                </div>
                <div className="ml-6">
                  {renderValue(key, value)}
                </div>
              </div>
            ))}
          </div>

          {/* USDA Limits Validation */}
          <SOPLimitsValidator
            formData={formData}
            formType={formData.formType || 'generic'}
            className="mt-4"
          />
        </>
      )}
    </div>
  );
};

export default FormDataDisplay;
