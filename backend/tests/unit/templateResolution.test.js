/**
 * CRITICAL: Template Resolution Service Tests
 * 
 * Tests the template mapping logic that has been causing "Template not found" errors.
 * This service is critical for SOP form submission success.
 */

const mongoose = require('mongoose');
const SOPTemplate = require('../../src/models/SOPTemplate');
const sopTemplateService = require('../../src/services/sopTemplate.service');

describe('🎯 Template Resolution Service - Critical Path', () => {
  let testTemplates = {};
  let testUser;

  beforeEach(async () => {
    // Create test user
    testUser = await global.testUtils.createTestUser({
      role: 'admin'
    });

    // Create templates for all supported form types
    await createTestTemplates();
  });

  async function createTestTemplates() {
    const formTypeConfigs = [
      {
        formType: 'sop-check-1-species-verification',
        title: 'SOP Check 1 - Species Verification',
        category: 'species-verification',
        documentNumber: 'SOP-SPECIES-001'
      },
      {
        formType: 'heat-pack-temperature-log',
        title: 'Heat Pack Temperature Log',
        category: 'processing',
        documentNumber: 'SOP-HEAT-001'
      },
      {
        formType: 'cooler-temperature-monitoring',
        title: 'Cooler Temperature Monitoring',
        category: 'processing',
        documentNumber: 'SOP-COOLER-001'
      },
      {
        formType: 'product-receiving-temperature-log',
        title: 'Product Receiving Temperature Log',
        category: 'receiving',
        documentNumber: 'SOP-RECEIVING-001'
      },
      {
        formType: 'weight-formulation-record-log',
        title: 'Weight Formulation Record',
        category: 'formulation',
        documentNumber: 'SOP-WEIGHT-001'
      }
    ];

    for (const config of formTypeConfigs) {
      testTemplates[config.formType] = await SOPTemplate.create({
        title: config.title,
        description: `Template for ${config.title}`,
        formType: config.formType,
        category: config.category,
        documentNumber: config.documentNumber,
        version: '1.0',
        isActive: true,
        createdBy: testUser._id,
        fields: [
          {
            name: 'submitterName',
            type: 'text',
            label: 'Submitter Name',
            required: true,
            validation: { minLength: 2, maxLength: 100 }
          },
          {
            name: 'submissionDate',
            type: 'date',
            label: 'Submission Date',
            required: true
          }
        ],
        metadata: {
          usdaCompliant: true,
          ccpRequired: config.category === 'processing',
          retentionPeriod: 2555 // 7 years in days
        }
      });
    }
  }

  describe('Template Retrieval by Form Type', () => {
    test('should find template for each supported form type', async () => {
      const formTypes = Object.keys(testTemplates);
      
      for (const formType of formTypes) {
        const templates = await sopTemplateService.getTemplates({ 
          formType: formType,
          isActive: true 
        });
        
        expect(templates).toHaveLength(1);
        expect(templates[0].formType).toBe(formType);
        expect(templates[0].isActive).toBe(true);
      }
    });

    test('should return empty array for non-existent form type', async () => {
      const templates = await sopTemplateService.getTemplates({ 
        formType: 'non-existent-form-type' 
      });
      
      expect(templates).toHaveLength(0);
    });

    test('should filter out inactive templates', async () => {
      // Create inactive template
      const inactiveTemplate = await SOPTemplate.create({
        title: 'Inactive Template',
        formType: 'test-inactive',
        isActive: false,
        createdBy: testUser._id
      });

      const activeTemplates = await sopTemplateService.getTemplates({ 
        isActive: true 
      });
      
      const inactiveFound = activeTemplates.find(t => t._id.equals(inactiveTemplate._id));
      expect(inactiveFound).toBeUndefined();
    });
  });

  describe('Template Validation', () => {
    test('should validate required template fields', async () => {
      const invalidTemplateData = {
        // Missing required title
        formType: 'test-form',
        createdBy: testUser._id
      };

      await expect(SOPTemplate.create(invalidTemplateData))
        .rejects
        .toThrow(/title.*required/i);
    });

    test('should validate form type format', async () => {
      const invalidFormType = {
        title: 'Test Template',
        formType: '', // Empty form type
        createdBy: testUser._id
      };

      await expect(SOPTemplate.create(invalidFormType))
        .rejects
        .toThrow();
    });

    test('should validate document number uniqueness', async () => {
      const existingTemplate = testTemplates['sop-check-1-species-verification'];
      
      const duplicateDocNumber = {
        title: 'Duplicate Doc Number Template',
        formType: 'test-duplicate',
        documentNumber: existingTemplate.documentNumber, // Duplicate
        createdBy: testUser._id
      };

      await expect(SOPTemplate.create(duplicateDocNumber))
        .rejects
        .toThrow(/duplicate/i);
    });
  });

  describe('Template Metadata Handling', () => {
    test('should preserve USDA compliance metadata', async () => {
      const template = testTemplates['heat-pack-temperature-log'];
      
      expect(template.metadata.usdaCompliant).toBe(true);
      expect(template.metadata.ccpRequired).toBe(true); // Temperature monitoring requires CCP
      expect(template.metadata.retentionPeriod).toBe(2555); // 7 years
    });

    test('should handle missing metadata gracefully', async () => {
      const templateWithoutMetadata = await SOPTemplate.create({
        title: 'No Metadata Template',
        formType: 'test-no-metadata',
        createdBy: testUser._id
      });

      expect(templateWithoutMetadata.metadata).toBeUndefined();
    });
  });

  describe('Template Search and Filtering', () => {
    test('should search templates by category', async () => {
      const temperatureTemplates = await sopTemplateService.getTemplates({ 
        category: 'processing'
      });
      
      expect(temperatureTemplates.length).toBeGreaterThan(0);
      temperatureTemplates.forEach(template => {
        expect(template.category).toBe('processing');
      });
    });

    test('should filter by document number', async () => {
      const template = testTemplates['sop-check-1-species-verification'];
      
      const found = await sopTemplateService.getTemplates({ 
        documentNumber: template.documentNumber 
      });
      
      expect(found).toHaveLength(1);
      expect(found[0]._id).toEqual(template._id);
    });

    test('should support pagination', async () => {
      // Create additional templates for pagination test
      for (let i = 0; i < 15; i++) {
        await SOPTemplate.create({
          title: `Pagination Test Template ${i}`,
          formType: `test-pagination-${i}`,
          createdBy: testUser._id
        });
      }

      const page1 = await sopTemplateService.getTemplates({})
        .skip(0)
        .limit(10);
      
      const page2 = await sopTemplateService.getTemplates({})
        .skip(10)
        .limit(10);

      expect(page1).toHaveLength(10);
      expect(page2.length).toBeGreaterThan(0);
      
      // Ensure no overlap
      const page1Ids = page1.map(t => t._id.toString());
      const page2Ids = page2.map(t => t._id.toString());
      const overlap = page1Ids.filter(id => page2Ids.includes(id));
      expect(overlap).toHaveLength(0);
    });
  });

  describe('Template CRUD Operations', () => {
    test('should create template with all required fields', async () => {
      const newTemplateData = {
        title: 'New Test Template',
        description: 'Test template description',
        formType: 'test-new-template',
        category: 'testing',
        documentNumber: 'SOP-TEST-NEW-001',
        version: '1.0',
        isActive: true,
        createdBy: testUser._id,
        fields: [
          {
            name: 'testField',
            type: 'text',
            label: 'Test Field',
            required: true
          }
        ]
      };

      const created = await sopTemplateService.createTemplate(newTemplateData);
      
      expect(created.title).toBe(newTemplateData.title);
      expect(created.formType).toBe(newTemplateData.formType);
      expect(created.isActive).toBe(true);
      expect(created.fields).toHaveLength(1);
    });

    test('should update template preserving relationships', async () => {
      const template = testTemplates['sop-check-1-species-verification'];
      
      const updateData = {
        title: 'Updated Species Verification',
        description: 'Updated description',
        version: '1.1'
      };

      const updated = await sopTemplateService.updateTemplate(template._id, updateData);
      
      expect(updated.title).toBe(updateData.title);
      expect(updated.version).toBe(updateData.version);
      expect(updated.formType).toBe(template.formType); // Preserved
      expect(updated.createdBy).toEqual(template.createdBy); // Preserved
    });

    test('should soft delete template (mark inactive)', async () => {
      const template = testTemplates['weight-formulation-record-log'];
      
      const updated = await sopTemplateService.updateTemplate(template._id, { 
        isActive: false 
      });
      
      expect(updated.isActive).toBe(false);
      
      // Verify it's filtered out of active queries
      const activeTemplates = await sopTemplateService.getTemplates({ 
        isActive: true 
      });
      
      const found = activeTemplates.find(t => t._id.equals(template._id));
      expect(found).toBeUndefined();
    });
  });

  describe('Error Handling', () => {
    test('should handle invalid ObjectId gracefully', async () => {
      await expect(sopTemplateService.getTemplateById('invalid-id'))
        .rejects
        .toThrow(/Cast to ObjectId failed/);
    });

    test('should return null for non-existent template ID', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();
      const result = await sopTemplateService.getTemplateById(nonExistentId);
      
      expect(result).toBeNull();
    });

    test('should handle database connection errors', async () => {
      // Temporarily close connection to simulate error
      await mongoose.connection.close();
      
      await expect(sopTemplateService.getTemplates({}))
        .rejects
        .toThrow();
      
      // Reconnect for other tests
      const mongoUri = global.__MONGO_URI__;
      await mongoose.connect(mongoUri);
    });
  });
});
