/**
 * ENTERPRISE MOCK DATA GENERATOR
 * 
 * Generates realistic mock data that matches the current enterprise schema complexity.
 * Automatically evolves with schema changes to prevent test drift.
 */

const mongoose = require('mongoose');

class EnterpriseSOPSubmissionMock {
  /**
   * Generate a complete SOPSubmission mock with all enterprise features
   */
  static generate(overrides = {}) {
    const baseData = {
      _id: new mongoose.Types.ObjectId(),
      template: new mongoose.Types.ObjectId(),
      submittedBy: new mongoose.Types.ObjectId(),
      tenant: new mongoose.Types.ObjectId(),
      location: new mongoose.Types.ObjectId(),
      status: 'draft',
      version: 1,
      documentNumber: `SOP-TEST-${Date.now()}`,
      formData: this.generateFormData(),
      
      // Enterprise features
      aiAnalysis: this.generateAIAnalysis(),
      attachments: [],
      ccpValidations: [],
      changeLog: [],
      correctiveActions: [],
      signatures: [],
      previousVersions: [],
      metadata: {},
      
      // Timestamps
      createdAt: new Date(),
      updatedAt: new Date(),
      __v: 0,
      
      // Optional fields
      reviewedBy: null,
      reviewDate: null,
      reviewComments: null,
      correctionNotes: null,
      resubmissionDate: null,
      correctionDeadline: null,
      completionDate: null,
      submissionDate: null,
      department: null
    };
    
    return { ...baseData, ...overrides };
  }
  
  /**
   * Generate realistic form data
   */
  static generateFormData(formType = 'standard') {
    const baseFormData = {
      formType,
      submitterName: 'Test User',
      submissionDate: new Date().toISOString().split('T')[0]
    };
    
    switch (formType) {
      case 'sop-check-1-species-verification':
        return {
          ...baseFormData,
          entries: [
            {
              species: 'beef',
              over30Months: 'no',
              firstHalfWeight: '150',
              secondHalfWeight: '148',
              comments: 'Standard processing'
            }
          ]
        };
        
      case 'heat-pack-temperature-log':
        return {
          ...baseFormData,
          readings: [
            {
              time: '08:00',
              temperature: '165',
              initials: 'TU',
              corrective_action: '',
              notes: ''
            }
          ]
        };
        
      case 'cooler-temperature-monitoring':
        return {
          ...baseFormData,
          facility: 'Main Processing',
          weatherConditions: 'Normal',
          readings: [
            {
              time: '08:00',
              temperature: '38',
              initials: 'TU',
              corrective_action: '',
              notes: ''
            }
          ]
        };
        
      default:
        return baseFormData;
    }
  }
  
  /**
   * Generate AI Analysis structure
   */
  static generateAIAnalysis(analyzed = false) {
    const baseAnalysis = {
      _analyzed: analyzed,
      complianceScore: analyzed ? 95.5 : null,
      riskFactors: analyzed ? ['temperature_variance'] : [],
      recommendations: analyzed ? ['Increase monitoring frequency'] : [],
      anomalyDetection: {
        isAnomaly: false,
        confidenceScore: analyzed ? 0.92 : null,
        factors: []
      },
      analyzedAt: analyzed ? new Date() : null,
      version: analyzed ? '2.1.0' : null
    };
    
    if (analyzed) {
      baseAnalysis.anomalyDetection.factors = [
        {
          type: 'temperature',
          severity: 'low',
          description: 'Minor temperature fluctuation detected',
          confidence: 0.85
        }
      ];
    }
    
    return baseAnalysis;
  }
  
  /**
   * Generate CCP Validation entry
   */
  static generateCCPValidation() {
    return {
      _id: new mongoose.Types.ObjectId(),
      ccpType: 'temperature',
      criticalLimit: '165°F minimum',
      actualValue: '167°F',
      status: 'pass',
      monitoredBy: new mongoose.Types.ObjectId(),
      monitoringDate: new Date(),
      corrective_action: '',
      verifiedBy: new mongoose.Types.ObjectId(),
      verificationDate: new Date(),
      notes: 'Within acceptable range'
    };
  }
  
  /**
   * Generate Change Log entry
   */
  static generateChangeLogEntry() {
    return {
      _id: new mongoose.Types.ObjectId(),
      field: 'temperature',
      oldValue: '164',
      newValue: '167',
      changedBy: new mongoose.Types.ObjectId(),
      changeDate: new Date(),
      reason: 'Corrected measurement error'
    };
  }
  
  /**
   * Generate Signature entry
   */
  static generateSignature(role = 'submitter') {
    return {
      role,
      user: new mongoose.Types.ObjectId(),
      date: new Date(),
      signatureData: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
      ipAddress: '192.168.1.100',
      comments: 'Approved for processing'
    };
  }
}

class EnterpriseSOPTemplateMock {
  /**
   * Generate a complete SOPTemplate mock
   */
  static generate(overrides = {}) {
    const baseData = {
      _id: new mongoose.Types.ObjectId(),
      title: 'Test SOP Template',
      description: 'Test template for enterprise features',
      category: 'haccp',
      formType: 'standard',
      documentNumber: `SOP-TEMPLATE-${Date.now()}`,
      version: 1,
      sections: this.generateSections(),
      isActive: true,
      createdBy: new mongoose.Types.ObjectId(),
      createdAt: new Date(),
      updatedAt: new Date(),
      __v: 0
    };
    
    return { ...baseData, ...overrides };
  }
  
  /**
   * Generate template sections
   */
  static generateSections() {
    return [
      {
        _id: new mongoose.Types.ObjectId(),
        title: 'Basic Information',
        description: 'Enter basic submission details',
        layout: 'standard',
        fields: [
          {
            _id: new mongoose.Types.ObjectId(),
            name: 'submitterName',
            label: 'Submitter Name',
            type: 'text',
            required: true,
            placeholder: 'Enter your full name',
            validation: [
              {
                _id: new mongoose.Types.ObjectId(),
                type: 'required',
                message: 'Submitter name is required for audit trail'
              }
            ]
          },
          {
            _id: new mongoose.Types.ObjectId(),
            name: 'submissionDate',
            label: 'Submission Date',
            type: 'date',
            required: true,
            validation: [
              {
                _id: new mongoose.Types.ObjectId(),
                type: 'required',
                message: 'Submission date is required'
              }
            ]
          }
        ]
      }
    ];
  }
}

class EnterpriseMockFactory {
  /**
   * Create a complete test scenario with related entities
   */
  static createTestScenario(options = {}) {
    const tenant = new mongoose.Types.ObjectId();
    const user = new mongoose.Types.ObjectId();
    const template = new mongoose.Types.ObjectId();
    const location = new mongoose.Types.ObjectId();
    
    return {
      tenant,
      user,
      template,
      location,
      submission: EnterpriseSOPSubmissionMock.generate({
        tenant,
        submittedBy: user,
        template,
        location,
        ...options.submission
      }),
      templateData: EnterpriseSOPTemplateMock.generate({
        _id: template,
        createdBy: user,
        ...options.template
      })
    };
  }
  
  /**
   * Create mock API response
   */
  static createAPIResponse(data, success = true, message = 'Success') {
    return {
      success,
      message,
      data,
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = {
  EnterpriseSOPSubmissionMock,
  EnterpriseSOPTemplateMock,
  EnterpriseMockFactory
};
