import React from 'react';

interface ValidationResult {
  field: string;
  value: any;
  isValid: boolean;
  message: string;
  severity: 'error' | 'warning' | 'info';
  limit?: string;
}

interface SOPLimitsValidatorProps {
  formData: any;
  formType: string;
  className?: string;
}

const SOPLimitsValidator: React.FC<SOPLimitsValidatorProps> = ({ 
  formData, 
  formType, 
  className = "" 
}) => {
  
  // USDA Temperature and Safety Limits
  const USDA_LIMITS = {
    // Temperature Limits (°F)
    coolerTemperature: { min: 32, max: 40, critical: true },
    freezerTemperature: { min: -10, max: 0, critical: true },
    receivingTemperature: { min: 32, max: 40, critical: true },
    hotWaterTemperature: { min: 180, max: 212, critical: true },
    
    // Processing Limits
    acidRinseTime: { min: 10, max: 30, critical: true }, // seconds
    ztCCP1Time: { min: 5, max: 15, critical: true }, // seconds
    
    // Weight Tolerances (%)
    weightVariance: { min: -2, max: 2, critical: false },
    
    // pH Limits
    acidRinsePH: { min: 1.5, max: 3.0, critical: true },
    
    // Time Limits (minutes)
    maxProcessingTime: { min: 0, max: 240, critical: false },
    
    // Species Requirements
    requiredSpecies: ['swine', 'buffalo', 'beef'],
    
    // Age Requirements
    over30MonthsRequired: true // For BSE testing
  };

  const validateFormData = (): ValidationResult[] => {
    const results: ValidationResult[] = [];

    if (!formData) return results;

    switch (formType) {
      case 'cooler-temperature':
        validateCoolerTemperature(results);
        break;
      case 'sop-check-1-species-verification':
        validateSOPCheck1(results);
        break;
      case 'heat-pack-temperature':
        validateHeatPackTemperature(results);
        break;
      case 'receiving-temperature':
        validateReceivingTemperature(results);
        break;
      case 'weight-formulation-record-log':
        validateWeightFormulation(results);
        break;
      default:
        validateGeneric(results);
    }

    return results;
  };

  const validateCoolerTemperature = (results: ValidationResult[]) => {
    if (formData.entries && Array.isArray(formData.entries)) {
      formData.entries.forEach((entry: any, index: number) => {
        if (entry.temperature) {
          const temp = parseFloat(entry.temperature);
          if (!isNaN(temp)) {
            const limit = USDA_LIMITS.coolerTemperature;
            if (temp < limit.min || temp > limit.max) {
              results.push({
                field: `Entry ${index + 1} Temperature`,
                value: `${temp}°F`,
                isValid: false,
                message: `Temperature must be between ${limit.min}°F and ${limit.max}°F for food safety compliance`,
                severity: 'error',
                limit: `${limit.min}°F - ${limit.max}°F`
              });
            } else {
              results.push({
                field: `Entry ${index + 1} Temperature`,
                value: `${temp}°F`,
                isValid: true,
                message: 'Temperature within acceptable range',
                severity: 'info',
                limit: `${limit.min}°F - ${limit.max}°F`
              });
            }
          }
        }
      });
    }
  };

  const validateSOPCheck1 = (results: ValidationResult[]) => {
    if (formData.entries && Array.isArray(formData.entries)) {
      formData.entries.forEach((entry: any, index: number) => {
        // Validate species
        if (entry.species && !USDA_LIMITS.requiredSpecies.includes(entry.species)) {
          results.push({
            field: `Entry ${index + 1} Species`,
            value: entry.species,
            isValid: false,
            message: `Species must be one of: ${USDA_LIMITS.requiredSpecies.join(', ')}`,
            severity: 'error',
            limit: USDA_LIMITS.requiredSpecies.join(', ')
          });
        }

        // Validate hot water temperature
        if (entry.hotWaterTemp) {
          const temp = parseFloat(entry.hotWaterTemp);
          if (!isNaN(temp)) {
            const limit = USDA_LIMITS.hotWaterTemperature;
            if (temp < limit.min || temp > limit.max) {
              results.push({
                field: `Entry ${index + 1} Hot Water Temperature`,
                value: `${temp}°F`,
                isValid: false,
                message: `Hot water temperature must be between ${limit.min}°F and ${limit.max}°F`,
                severity: 'error',
                limit: `${limit.min}°F - ${limit.max}°F`
              });
            }
          }
        }

        // Validate ZT CCP1 time
        if (entry.ztCCP1Time) {
          const time = parseFloat(entry.ztCCP1Time);
          if (!isNaN(time)) {
            const limit = USDA_LIMITS.ztCCP1Time;
            if (time < limit.min || time > limit.max) {
              results.push({
                field: `Entry ${index + 1} ZT CCP1 Time`,
                value: `${time} seconds`,
                isValid: false,
                message: `ZT CCP1 time must be between ${limit.min} and ${limit.max} seconds`,
                severity: 'error',
                limit: `${limit.min}-${limit.max} seconds`
              });
            }
          }
        }
      });
    }
  };

  const validateHeatPackTemperature = (results: ValidationResult[]) => {
    if (formData.entries && Array.isArray(formData.entries)) {
      formData.entries.forEach((entry: any, index: number) => {
        if (entry.temperature) {
          const temp = parseFloat(entry.temperature);
          if (!isNaN(temp)) {
            const limit = USDA_LIMITS.hotWaterTemperature;
            if (temp < limit.min) {
              results.push({
                field: `Entry ${index + 1} Heat Pack Temperature`,
                value: `${temp}°F`,
                isValid: false,
                message: `Heat pack temperature must be at least ${limit.min}°F for pathogen elimination`,
                severity: 'error',
                limit: `≥${limit.min}°F`
              });
            }
          }
        }
      });
    }
  };

  const validateReceivingTemperature = (results: ValidationResult[]) => {
    if (formData.entries && Array.isArray(formData.entries)) {
      formData.entries.forEach((entry: any, index: number) => {
        if (entry.temperature) {
          const temp = parseFloat(entry.temperature);
          if (!isNaN(temp)) {
            const limit = USDA_LIMITS.receivingTemperature;
            if (temp < limit.min || temp > limit.max) {
              results.push({
                field: `Entry ${index + 1} Receiving Temperature`,
                value: `${temp}°F`,
                isValid: false,
                message: `Receiving temperature must be between ${limit.min}°F and ${limit.max}°F`,
                severity: 'error',
                limit: `${limit.min}°F - ${limit.max}°F`
              });
            }
          }
        }
      });
    }
  };

  const validateWeightFormulation = (results: ValidationResult[]) => {
    if (formData.entries && Array.isArray(formData.entries)) {
      formData.entries.forEach((entry: any, index: number) => {
        // Validate weight consistency
        if (entry.bellyWeight && entry.cureWeight) {
          const bellyWeight = parseFloat(entry.bellyWeight);
          const cureWeight = parseFloat(entry.cureWeight);
          
          if (!isNaN(bellyWeight) && !isNaN(cureWeight)) {
            const variance = ((cureWeight - bellyWeight) / bellyWeight) * 100;
            const limit = USDA_LIMITS.weightVariance;
            
            if (variance < limit.min || variance > limit.max) {
              results.push({
                field: `Entry ${index + 1} Weight Variance`,
                value: `${variance.toFixed(2)}%`,
                isValid: false,
                message: `Weight variance should be between ${limit.min}% and ${limit.max}%`,
                severity: 'warning',
                limit: `${limit.min}% - ${limit.max}%`
              });
            }
          }
        }
      });
    }
  };

  const validateGeneric = (results: ValidationResult[]) => {
    // Generic validation for unknown form types
    if (formData.temperature) {
      const temp = parseFloat(formData.temperature);
      if (!isNaN(temp)) {
        if (temp < 32 || temp > 212) {
          results.push({
            field: 'Temperature',
            value: `${temp}°F`,
            isValid: false,
            message: 'Temperature appears to be outside normal operating range',
            severity: 'warning',
            limit: '32°F - 212°F'
          });
        }
      }
    }
  };

  const validationResults = validateFormData();
  const errors = validationResults.filter(r => r.severity === 'error');
  const warnings = validationResults.filter(r => r.severity === 'warning');
  const infos = validationResults.filter(r => r.severity === 'info');

  if (validationResults.length === 0) {
    return null;
  }

  return (
    <div className={`bg-white border border-gray-200 rounded-lg p-4 ${className}`}>
      <div className="flex items-center mb-3">
        <i className="fas fa-shield-alt text-blue-600 mr-2"></i>
        <h4 className="font-medium text-gray-900">USDA Compliance Validation</h4>
      </div>

      {errors.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center mb-2">
            <i className="fas fa-exclamation-triangle text-red-600 mr-2"></i>
            <h5 className="font-medium text-red-800">Critical Violations ({errors.length})</h5>
          </div>
          <div className="space-y-2">
            {errors.map((result, index) => (
              <div key={index} className="bg-red-50 border border-red-200 rounded p-3">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium text-red-800">{result.field}</p>
                    <p className="text-sm text-red-700">{result.message}</p>
                    <p className="text-xs text-red-600 mt-1">
                      Current: {result.value} | Required: {result.limit}
                    </p>
                  </div>
                  <i className="fas fa-times-circle text-red-600"></i>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center mb-2">
            <i className="fas fa-exclamation-circle text-yellow-600 mr-2"></i>
            <h5 className="font-medium text-yellow-800">Warnings ({warnings.length})</h5>
          </div>
          <div className="space-y-2">
            {warnings.map((result, index) => (
              <div key={index} className="bg-yellow-50 border border-yellow-200 rounded p-3">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium text-yellow-800">{result.field}</p>
                    <p className="text-sm text-yellow-700">{result.message}</p>
                    <p className="text-xs text-yellow-600 mt-1">
                      Current: {result.value} | Recommended: {result.limit}
                    </p>
                  </div>
                  <i className="fas fa-exclamation-triangle text-yellow-600"></i>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {infos.length > 0 && (
        <div>
          <div className="flex items-center mb-2">
            <i className="fas fa-check-circle text-green-600 mr-2"></i>
            <h5 className="font-medium text-green-800">Compliant Values ({infos.length})</h5>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {infos.map((result, index) => (
              <div key={index} className="bg-green-50 border border-green-200 rounded p-2">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm font-medium text-green-800">{result.field}</p>
                    <p className="text-xs text-green-600">{result.value}</p>
                  </div>
                  <i className="fas fa-check text-green-600"></i>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-gray-200">
        <p className="text-xs text-gray-500">
          <i className="fas fa-info-circle mr-1"></i>
          Validation based on USDA FSIS guidelines for meat processing facilities
        </p>
      </div>
    </div>
  );
};

export default SOPLimitsValidator;
