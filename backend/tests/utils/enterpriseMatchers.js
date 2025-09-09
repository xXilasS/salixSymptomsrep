/**
 * ENTERPRISE SCHEMA MATCHERS
 * 
 * Custom Jest matchers for validating complex nested schemas
 * without the strict mode errors and deep nesting issues.
 */

// Custom matchers for enterprise schemas
const enterpriseMatchers = {
  /**
   * Validates SOPSubmission enterprise schema structure
   */
  toMatchSOPSubmissionSchema(received) {
    const requiredFields = [
      '_id', 'template', 'submittedBy', 'tenant', 'status',
      'formData', 'version', 'documentNumber', 'location',
      'createdAt', 'updatedAt', '__v'
    ];
    
    const enterpriseArrayFields = [
      'attachments', 'ccpValidations', 'changeLog',
      'correctiveActions', 'signatures', 'previousVersions'
    ];
    
    const enterpriseObjectFields = [
      'aiAnalysis'
    ];

    const optionalObjectFields = [
      'metadata'
    ];

    // Validate required fields exist
    for (const field of requiredFields) {
      if (!(field in received)) {
        return {
          message: () => `Expected SOPSubmission to have required field: ${field}`,
          pass: false
        };
      }
    }

    // Validate enterprise array fields
    for (const field of enterpriseArrayFields) {
      if (field in received && !Array.isArray(received[field])) {
        return {
          message: () => `Expected ${field} to be an array, got ${typeof received[field]}`,
          pass: false
        };
      }
    }

    // Validate enterprise object fields (required)
    for (const field of enterpriseObjectFields) {
      if (!(field in received)) {
        return {
          message: () => `Expected SOPSubmission to have required object field: ${field}`,
          pass: false
        };
      }
      if (typeof received[field] !== 'object' || received[field] === null) {
        return {
          message: () => `Expected ${field} to be an object, got ${typeof received[field]}`,
          pass: false
        };
      }
    }

    // Validate optional object fields (only if they exist)
    for (const field of optionalObjectFields) {
      if (field in received) {
        if (received[field] !== null && received[field] !== undefined && typeof received[field] !== 'object') {
          return {
            message: () => `Expected ${field} to be an object, null, or undefined, got ${typeof received[field]}`,
            pass: false
          };
        }
      }
    }
    
    // Validate AI Analysis structure if present
    if (received.aiAnalysis) {
      const aiRequiredFields = ['_analyzed', 'anomalyDetection'];
      for (const field of aiRequiredFields) {
        if (!(field in received.aiAnalysis)) {
          return {
            message: () => `Expected aiAnalysis to have field: ${field}`,
            pass: false
          };
        }
      }
      
      // Validate anomalyDetection structure
      if (received.aiAnalysis.anomalyDetection) {
        if (!Array.isArray(received.aiAnalysis.anomalyDetection.factors)) {
          return {
            message: () => 'Expected aiAnalysis.anomalyDetection.factors to be an array',
            pass: false
          };
        }
      }
    }
    
    return {
      message: () => 'SOPSubmission matches enterprise schema',
      pass: true
    };
  },

  /**
   * Validates SOPTemplate enterprise schema structure
   */
  toMatchSOPTemplateSchema(received) {
    const requiredFields = [
      '_id', 'title', 'formType', 'category', 'documentNumber',
      'version', 'sections', 'isActive', 'createdBy'
    ];
    
    // Validate required fields
    for (const field of requiredFields) {
      if (!(field in received)) {
        return {
          message: () => `Expected SOPTemplate to have required field: ${field}`,
          pass: false
        };
      }
    }
    
    // Validate sections array
    if (!Array.isArray(received.sections)) {
      return {
        message: () => `Expected sections to be an array, got ${typeof received.sections}`,
        pass: false
      };
    }
    
    // Validate section structure
    for (const section of received.sections) {
      if (!section.title || !Array.isArray(section.fields)) {
        return {
          message: () => 'Expected each section to have title and fields array',
          pass: false
        };
      }
    }
    
    return {
      message: () => 'SOPTemplate matches enterprise schema',
      pass: true
    };
  },

  /**
   * Validates API response structure
   */
  toMatchAPIResponse(received) {
    const requiredFields = ['success', 'data'];
    
    for (const field of requiredFields) {
      if (!(field in received)) {
        return {
          message: () => `Expected API response to have field: ${field}`,
          pass: false
        };
      }
    }
    
    if (typeof received.success !== 'boolean') {
      return {
        message: () => `Expected success to be boolean, got ${typeof received.success}`,
        pass: false
      };
    }
    
    return {
      message: () => 'Response matches API structure',
      pass: true
    };
  },

  /**
   * Validates enterprise form data structure
   */
  toMatchFormDataSchema(received, formType) {
    if (typeof received !== 'object' || received === null) {
      return {
        message: () => `Expected formData to be an object, got ${typeof received}`,
        pass: false
      };
    }
    
    // Common required fields for all form types
    const commonFields = ['formType'];
    
    for (const field of commonFields) {
      if (!(field in received)) {
        return {
          message: () => `Expected formData to have field: ${field}`,
          pass: false
        };
      }
    }
    
    // Validate specific form type requirements
    if (formType) {
      if (received.formType !== formType) {
        return {
          message: () => `Expected formType to be ${formType}, got ${received.formType}`,
          pass: false
        };
      }
    }
    
    return {
      message: () => 'FormData matches schema',
      pass: true
    };
  },

  /**
   * Validates nested object has required depth without strict mode issues
   */
  toHaveNestedProperty(received, propertyPath) {
    const pathArray = propertyPath.split('.');
    let current = received;
    
    for (let i = 0; i < pathArray.length; i++) {
      const prop = pathArray[i];
      
      if (current === null || current === undefined) {
        return {
          message: () => `Expected object to have nested property ${propertyPath}, but found null/undefined at ${pathArray.slice(0, i).join('.')}`,
          pass: false
        };
      }
      
      if (!(prop in current)) {
        return {
          message: () => `Expected object to have nested property ${propertyPath}, but ${prop} was not found`,
          pass: false
        };
      }
      
      current = current[prop];
    }
    
    return {
      message: () => `Object has nested property ${propertyPath}`,
      pass: true
    };
  },

  /**
   * Validates array of objects with specific structure
   */
  toBeArrayOfObjects(received, expectedStructure = {}) {
    if (!Array.isArray(received)) {
      return {
        message: () => `Expected array, got ${typeof received}`,
        pass: false
      };
    }
    
    for (let i = 0; i < received.length; i++) {
      const item = received[i];
      
      if (typeof item !== 'object' || item === null) {
        return {
          message: () => `Expected array item ${i} to be an object, got ${typeof item}`,
          pass: false
        };
      }
      
      // Check expected structure if provided
      for (const [key, type] of Object.entries(expectedStructure)) {
        if (key in item && typeof item[key] !== type) {
          return {
            message: () => `Expected array item ${i}.${key} to be ${type}, got ${typeof item[key]}`,
            pass: false
          };
        }
      }
    }
    
    return {
      message: () => 'Array contains objects with expected structure',
      pass: true
    };
  }
};

module.exports = enterpriseMatchers;
