/**
 * Correction Validation Service
 * Provides specific validation messages and rules for SOP form corrections
 */

export interface ValidationRule {
  field: string;
  type: 'required' | 'min' | 'max' | 'pattern' | 'custom';
  value?: any;
  message: string;
  severity: 'error' | 'warning' | 'info';
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationRule[];
  warnings: ValidationRule[];
  suggestions: string[];
}

class CorrectionValidationService {
  /**
   * Validate form data for corrections
   */
  validateFormData(formData: any, formType: string): ValidationResult {
    const errors: ValidationRule[] = [];
    const warnings: ValidationRule[] = [];
    const suggestions: string[] = [];

    // Common validation rules
    this.validateCommonFields(formData, errors, warnings);
    
    // Form-specific validation
    switch (formType) {
      case 'weight-formulation-record-log':
        this.validateWeightFormulation(formData, errors, warnings);
        break;
      case 'cooler-temperature':
      case 'cooler-temperature-monitoring':
        this.validateTemperatureData(formData, errors, warnings);
        break;
      case 'product-receiving':
        this.validateProductReceiving(formData, errors, warnings);
        break;
      default:
        this.validateGenericForm(formData, errors, warnings);
    }

    // Generate suggestions based on errors
    this.generateSuggestions(errors, warnings, suggestions);

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions
    };
  }

  /**
   * Validate common fields across all forms
   */
  private validateCommonFields(formData: any, errors: ValidationRule[], warnings: ValidationRule[]) {
    // Operator name validation
    if (!formData.operator_name && !formData.operatorName && !formData.submitterName) {
      errors.push({
        field: 'operator_name',
        type: 'required',
        message: 'Operator name is required for traceability and accountability',
        severity: 'error'
      });
    }

    // Date validation
    const dateFields = ['date', 'formulation_date', 'formulationDate', 'submissionDate'];
    const hasDate = dateFields.some(field => formData[field]);
    
    if (!hasDate) {
      errors.push({
        field: 'date',
        type: 'required',
        message: 'Date is required for proper record keeping',
        severity: 'error'
      });
    }

    // Check for future dates
    dateFields.forEach(field => {
      if (formData[field]) {
        const date = new Date(formData[field]);
        const today = new Date();
        today.setHours(23, 59, 59, 999); // End of today
        
        if (date > today) {
          warnings.push({
            field,
            type: 'custom',
            message: 'Future dates should be verified - ensure this is correct',
            severity: 'warning'
          });
        }
      }
    });
  }

  /**
   * Validate weight formulation specific fields
   */
  private validateWeightFormulation(formData: any, errors: ValidationRule[], warnings: ValidationRule[]) {
    // Batch number validation
    if (!formData.batch_number && !formData.batchNumber) {
      errors.push({
        field: 'batch_number',
        type: 'required',
        message: 'Batch number is required for product traceability',
        severity: 'error'
      });
    }

    // Weight validation
    const targetWeight = formData.target_weight || formData.targetWeight;
    const actualWeight = formData.actual_weight || formData.actualWeight;

    if (targetWeight && actualWeight) {
      const difference = Math.abs(targetWeight - actualWeight);
      const percentDifference = (difference / targetWeight) * 100;

      if (percentDifference > 5) {
        warnings.push({
          field: 'actual_weight',
          type: 'custom',
          message: `Weight variance of ${percentDifference.toFixed(1)}% exceeds 5% tolerance. Verify measurements.`,
          severity: 'warning'
        });
      }
    }

    // Product type validation
    if (!formData.product_type && !formData.productType) {
      errors.push({
        field: 'product_type',
        type: 'required',
        message: 'Product type is required for proper categorization',
        severity: 'error'
      });
    }
  }

  /**
   * Validate temperature monitoring data
   */
  private validateTemperatureData(formData: any, errors: ValidationRule[], warnings: ValidationRule[]) {
    const temperature = formData.temperature || formData.temp;
    
    if (temperature !== undefined && temperature !== null) {
      // Temperature range validation
      if (temperature < -10 || temperature > 200) {
        errors.push({
          field: 'temperature',
          type: 'custom',
          message: 'Temperature outside normal range (-10°F to 200°F). Please verify.',
          severity: 'error'
        });
      }

      // Cooler temperature specific validation
      if (formData.formType?.includes('cooler') && (temperature < 32 || temperature > 40)) {
        warnings.push({
          field: 'temperature',
          type: 'custom',
          message: 'Cooler temperature outside safe range (32°F-40°F). Check if corrective action needed.',
          severity: 'warning'
        });
      }
    }

    // Time validation
    if (!formData.time) {
      warnings.push({
        field: 'time',
        type: 'required',
        message: 'Time recording helps with monitoring frequency compliance',
        severity: 'warning'
      });
    }
  }

  /**
   * Validate product receiving data
   */
  private validateProductReceiving(formData: any, errors: ValidationRule[], warnings: ValidationRule[]) {
    // Supplier validation
    if (!formData.supplier && !formData.vendor) {
      errors.push({
        field: 'supplier',
        type: 'required',
        message: 'Supplier information is required for traceability',
        severity: 'error'
      });
    }

    // Lot number validation
    if (!formData.lot_number && !formData.lotNumber) {
      errors.push({
        field: 'lot_number',
        type: 'required',
        message: 'Lot number is required for product tracking',
        severity: 'error'
      });
    }
  }

  /**
   * Validate generic form data
   */
  private validateGenericForm(formData: any, errors: ValidationRule[], warnings: ValidationRule[]) {
    // Check for empty required-looking fields
    Object.entries(formData).forEach(([key, value]) => {
      if (key.toLowerCase().includes('required') && (!value || value === '')) {
        errors.push({
          field: key,
          type: 'required',
          message: `${this.formatFieldName(key)} appears to be required but is empty`,
          severity: 'error'
        });
      }

      // Check for suspicious values
      if (typeof value === 'string' && value.toLowerCase().includes('test')) {
        warnings.push({
          field: key,
          type: 'custom',
          message: `${this.formatFieldName(key)} contains test data - ensure this is production data`,
          severity: 'warning'
        });
      }
    });
  }

  /**
   * Generate helpful suggestions based on validation results
   */
  private generateSuggestions(errors: ValidationRule[], warnings: ValidationRule[], suggestions: string[]) {
    if (errors.length > 0) {
      suggestions.push('🔴 Please address all required field errors before resubmitting');
    }

    if (warnings.length > 0) {
      suggestions.push('🟡 Review warnings to ensure data accuracy and compliance');
    }

    // Specific suggestions based on error types
    const hasWeightErrors = errors.some(e => e.field.includes('weight'));
    if (hasWeightErrors) {
      suggestions.push('⚖️ Double-check scale calibration and measurement procedures');
    }

    const hasTemperatureErrors = errors.some(e => e.field.includes('temperature'));
    if (hasTemperatureErrors) {
      suggestions.push('🌡️ Verify thermometer calibration and measurement location');
    }

    const hasDateErrors = errors.some(e => e.field.includes('date'));
    if (hasDateErrors) {
      suggestions.push('📅 Ensure dates reflect when the activity actually occurred');
    }

    if (errors.length === 0 && warnings.length === 0) {
      suggestions.push('✅ All validations passed - ready for resubmission');
    }
  }

  /**
   * Format field names for display
   */
  private formatFieldName(fieldName: string): string {
    return fieldName
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .replace(/_/g, ' ')
      .trim();
  }

  /**
   * Get field-specific help text
   */
  getFieldHelpText(fieldName: string, formType: string): string {
    const helpTexts: Record<string, string> = {
      'batch_number': 'Unique identifier for this production batch',
      'target_weight': 'Expected weight according to formulation',
      'actual_weight': 'Measured weight of the actual product',
      'temperature': 'Temperature reading in Fahrenheit',
      'operator_name': 'Name of person performing this operation',
      'quality_check': 'Indicate if quality standards were met',
      'lot_number': 'Supplier lot number for traceability',
      'supplier': 'Name of the product supplier/vendor'
    };

    return helpTexts[fieldName] || 'Enter the appropriate value for this field';
  }
}

export default new CorrectionValidationService();
