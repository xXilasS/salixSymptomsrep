import api from './api';

/**
 * Template Resolution Service
 * Dynamically resolves template IDs and form configurations from database
 * Eliminates hardcoded template IDs and ensures consistency
 */

export interface SOPTemplate {
  _id: string;
  title: string;
  formType: string;
  category: string;
  status: 'active' | 'inactive' | 'draft';
  version: string;
  documentNumber: string;
  description?: string;
  estimatedCompletionTime?: number;
  fields?: any[];
  sections?: any[];
  isActive?: boolean;
  metadata?: {
    templateMapping: string;
    usdaCompliant: boolean;
    ccpRequired: boolean;
    retentionPeriod: number;
  };
}

export interface FormTypeMapping {
  formType: string;
  templateId: string;
  title: string;
  documentNumber: string;
  category: string;
  isActive: boolean;
}

export class TemplateResolutionService {
  private templateCache: Map<string, SOPTemplate> = new Map();
  private formTypeMappings: Map<string, FormTypeMapping> = new Map();
  private cacheExpiry: number = 5 * 60 * 1000; // 5 minutes
  private lastCacheUpdate: number = 0;

  /**
   * Get template by form type with caching
   */
  async getTemplateByFormType(formType: string): Promise<SOPTemplate | null> {
    await this.ensureCacheValid();
    
    const mapping = this.formTypeMappings.get(formType);
    if (!mapping) {
      console.warn(`No template mapping found for form type: ${formType}`);
      return null;
    }

    return this.templateCache.get(mapping.templateId) || null;
  }

  /**
   * Get template by ID with caching
   */
  async getTemplateById(templateId: string): Promise<SOPTemplate | null> {
    await this.ensureCacheValid();
    return this.templateCache.get(templateId) || null;
  }

  /**
   * Get all active form type mappings
   */
  async getFormTypeMappings(): Promise<FormTypeMapping[]> {
    await this.ensureCacheValid();
    return Array.from(this.formTypeMappings.values()).filter(mapping => mapping.isActive);
  }

  /**
   * Get standardized form type names
   */
  getStandardizedFormTypes(): Record<string, string> {
    return {
      // Standardized form type names
      'sop-check-1': 'sop-check-1-species-verification',
      'sop-check-1-species-verification': 'sop-check-1-species-verification',
      'heat-pack': 'heat-pack-temperature-log',
      'heat-pack-temperature': 'heat-pack-temperature-log',
      'heat-pack-temperature-log': 'heat-pack-temperature-log',
      'cooler-temps': 'cooler-temperature-monitoring',
      'cooler-temperature': 'cooler-temperature-monitoring',
      'cooler-temperature-monitoring': 'cooler-temperature-monitoring',
      'receiving-log': 'product-receiving-temperature-log',
      'product-receiving': 'product-receiving-temperature-log',
      'product-receiving-temperature-log': 'product-receiving-temperature-log',
      'weight-formulation': 'weight-formulation-record-log',
      'weight-formulation-record': 'weight-formulation-record-log',
      'weight-formulation-record-log': 'weight-formulation-record-log',
      'haccp-process': 'haccp-process-verification-log',
      'haccp-process-verification': 'haccp-process-verification-log',
      'haccp-process-verification-log': 'haccp-process-verification-log',
      'haccp-fully-cooked': 'haccp-fully-cooked-nss',
      'haccp-fully-cooked-nss': 'haccp-fully-cooked-nss',
      'haccp-heat-treated': 'haccp-heat-treated-nfc',
      'haccp-heat-treated-nfc': 'haccp-heat-treated-nfc'
    };
  }

  /**
   * Normalize form type to standard name
   */
  normalizeFormType(formType: string): string {
    const standardized = this.getStandardizedFormTypes();
    return standardized[formType] || formType;
  }

  /**
   * Get template metadata for form submission
   */
  async getFormMetadata(formType: string): Promise<any> {
    const normalizedType = this.normalizeFormType(formType);
    const template = await this.getTemplateByFormType(normalizedType);
    
    if (!template) {
      throw new Error(`Template not found for form type: ${formType}`);
    }

    return {
      templateId: template._id,
      formType: normalizedType,
      documentNumber: template.documentNumber,
      templateMapping: template.metadata?.templateMapping || template.title,
      formVersion: template.version || '1.0',
      usdaCompliant: template.metadata?.usdaCompliant || false,
      ccpRequired: template.metadata?.ccpRequired || false
    };
  }

  /**
   * Ensure cache is valid and refresh if needed
   */
  private async ensureCacheValid(): Promise<void> {
    const now = Date.now();
    if (now - this.lastCacheUpdate > this.cacheExpiry) {
      await this.refreshCache();
    }
  }

  /**
   * Refresh template cache from database
   */
  private async refreshCache(): Promise<void> {
    try {
      const response = await api.get('/sop-templates');
      console.log('🔧 Template API Response:', response);

      // Handle different response structures
      let templates: SOPTemplate[] = [];
      if (response.data) {
        if (Array.isArray(response.data)) {
          templates = response.data;
        } else if (response.data.data && Array.isArray(response.data.data)) {
          templates = response.data.data;
        } else if (response.data.templates && Array.isArray(response.data.templates)) {
          templates = response.data.templates;
        }
      }

      console.log('🔧 Processed templates:', templates);

      // Clear existing cache
      this.templateCache.clear();
      this.formTypeMappings.clear();

      // Populate cache
      if (Array.isArray(templates)) {
        templates.forEach(template => {
        this.templateCache.set(template._id, template);

        // Create form type mapping based on template title
        const mapping: FormTypeMapping = {
          formType: template.formType,
          templateId: template._id,
          title: template.title,
          documentNumber: template.documentNumber,
          category: template.category,
          isActive: template.isActive !== false
        };

        // Map by formType (layout type)
        this.formTypeMappings.set(template.formType, mapping);

        // ALSO map by title-based identifiers for specific templates
        const titleLower = template.title.toLowerCase();
        console.log('🔧 Processing template:', template.title, '-> titleLower:', titleLower);

        // Map by title patterns to modern form types
        if (titleLower.includes('pest control')) {
          this.formTypeMappings.set('pest-control-log', mapping);
          console.log('🔧 Mapped Pest Control template:', template.title, '-> pest-control-log');
        }
        if (titleLower.includes('meat processing') || titleLower.includes('species verification')) {
          this.formTypeMappings.set('sop-check-1-species-verification', mapping);
          console.log('🔧 Mapped Meat Processing template:', template.title, '-> sop-check-1-species-verification');
        }
        if (titleLower.includes('heat pack') && titleLower.includes('temperature')) {
          this.formTypeMappings.set('heat-pack-temperature-log', mapping);
          console.log('🔧 Mapped Heat Pack template:', template.title, '-> heat-pack-temperature-log');
        }
        if (titleLower.includes('temperature monitoring') || (titleLower.includes('cooler') && titleLower.includes('temperature'))) {
          this.formTypeMappings.set('cooler-temperature-monitoring', mapping);
          console.log('🔧 Mapped Temperature Monitoring template:', template.title, '-> cooler-temperature-monitoring');
        }
        if (titleLower.includes('receiving') && titleLower.includes('temperature')) {
          this.formTypeMappings.set('product-receiving-temperature-log', mapping);
          console.log('🔧 Mapped Product Receiving template:', template.title, '-> product-receiving-temperature-log');
        }
        if (titleLower.includes('weight') && titleLower.includes('formulation')) {
          this.formTypeMappings.set('weight-formulation-record-log', mapping);
          console.log('🔧 Mapped Weight Formulation template:', template.title, '-> weight-formulation-record-log');
        }
        // HACCP form mapping - order matters for specificity
        if (titleLower.includes('haccp')) {
          if (titleLower.includes('fully cooked') || titleLower.includes('fully-cooked')) {
            this.formTypeMappings.set('haccp-fully-cooked-nss', mapping);
            console.log('🔧 Mapped HACCP Fully Cooked template:', template.title, '-> haccp-fully-cooked-nss');
          } else if (titleLower.includes('heat treated') && titleLower.includes('not fully cooked')) {
            this.formTypeMappings.set('haccp-heat-treated-nfc', mapping);
            console.log('🔧 Mapped HACCP Heat Treated NFC template:', template.title, '-> haccp-heat-treated-nfc');
          } else if (titleLower.includes('verification') || titleLower.includes('process verification')) {
            this.formTypeMappings.set('haccp-process-verification-log', mapping);
            console.log('🔧 Mapped HACCP Process Verification template:', template.title, '-> haccp-process-verification-log');
          } else if (titleLower.includes('process')) {
            // Default HACCP process forms to verification log
            this.formTypeMappings.set('haccp-process-verification-log', mapping);
            console.log('🔧 Mapped HACCP Process template (default):', template.title, '-> haccp-process-verification-log');
          }
        }
        if ((titleLower.includes('cooler') && titleLower.includes('temperature')) ||
            (titleLower === 'temperature monitoring')) {
          this.formTypeMappings.set('cooler-temperature-monitoring', mapping);
          console.log('🔧 Mapped Cooler template:', template.title, '-> cooler-temperature-monitoring');
        }
        if (titleLower.includes('species') && titleLower.includes('verification')) {
          this.formTypeMappings.set('sop-check-1-species-verification', mapping);
          console.log('🔧 Mapped Species template:', template.title, '-> sop-check-1-species-verification');
        }
        // Map Meat Processing to species verification (SOP-001)
        if (titleLower.includes('meat') && titleLower.includes('processing')) {
          this.formTypeMappings.set('sop-check-1-species-verification', mapping);
          console.log('🔧 Mapped Meat Processing template:', template.title, '-> sop-check-1-species-verification');
        }
        if (titleLower.includes('receiving') && titleLower.includes('temperature')) {
          this.formTypeMappings.set('product-receiving-temperature-log', mapping);
          console.log('🔧 Mapped Receiving template:', template.title, '-> product-receiving-temperature-log');
        }
        if (titleLower.includes('weight') && titleLower.includes('formulation')) {
          this.formTypeMappings.set('weight-formulation-record-log', mapping);
          console.log('🔧 Mapped Weight template:', template.title, '-> weight-formulation-record-log');
        }
        });
      } else {
        console.warn('🔧 No valid templates array found in response');
      }

      this.lastCacheUpdate = Date.now();
    } catch (error) {
      console.error('Failed to refresh template cache:', error);
      // Don't throw error to prevent breaking the application
    }
  }

  /**
   * Clear cache (useful for testing or manual refresh)
   */
  clearCache(): void {
    this.templateCache.clear();
    this.formTypeMappings.clear();
    this.lastCacheUpdate = 0;
    console.log('🔧 Template cache cleared - will reload on next request');
  }

  /**
   * Get form type display title
   */
  getFormTypeTitle(formType: string): string {
    const titles: Record<string, string> = {
      'sop-check-1-species-verification': 'SOP Check 1 - Species Verification',
      'heat-pack-temperature-log': 'Heat Pack Temperature Log',
      'cooler-temperature-monitoring': 'Cooler Temperature Monitoring',
      'product-receiving-temperature-log': 'Product Receiving Temperature Log',
      'weight-formulation-record-log': 'Weight Formulation Record',
      'haccp-process-verification-log': 'HACCP Process Verification',
      'haccp-fully-cooked-nss': 'HACCP Fully Cooked NSS',
      'haccp-heat-treated-nfc': 'HACCP Heat Treated NFC'
    };

    const normalizedType = this.normalizeFormType(formType);
    return titles[normalizedType] || formType;
  }
}

// Export singleton instance
export const templateResolutionService = new TemplateResolutionService();
export default templateResolutionService;
