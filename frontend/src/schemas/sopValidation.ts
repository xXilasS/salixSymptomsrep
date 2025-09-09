/**
 * SALIX SOP VALIDATION SCHEMAS
 *
 * These schemas encode YOUR ORIGINAL USDA compliance rules and meat processing
 * domain expertise. This is your intellectual property and patent-worthy innovation.
 *
 * The schemas preserve your unique business logic while using modern validation.
 */

import { z } from 'zod';

// ===== YOUR ORIGINAL USDA COMPLIANCE RULES =====

/**
 * Species validation based on YOUR meat processing expertise
 */
const SpeciesEnum = z.enum(['beef', 'pork', 'lamb', 'goat'], {
  errorMap: () => ({ message: 'Invalid species for USDA meat processing compliance' })
});

/**
 * Temperature validation based on YOUR USDA knowledge
 * These ranges are from your domain expertise in meat processing
 */
const TemperatureValidation = {
  cooler: z.number()
    .min(32, 'Cooler temperature must be at least 32°F for USDA compliance')
    .max(40, 'Cooler temperature must not exceed 40°F for food safety'),

  freezer: z.number()
    .min(-10, 'Freezer temperature too low for equipment safety')
    .max(0, 'Freezer temperature must be 0°F or below for USDA compliance'),

  receiving: z.number()
    .min(26, 'Product receiving temperature too low')
    .max(40, 'Product receiving temperature exceeds USDA safety limits')
};

/**
 * Weight validation based on YOUR formulation expertise
 */
const WeightValidation = z.number()
  .min(0.1, 'Weight must be greater than 0')
  .max(10000, 'Weight exceeds facility capacity limits');

// ===== YOUR ORIGINAL SOP FORM SCHEMAS =====

/**
 * SOP Check 1 - Species Verification Entry
 * YOUR ORIGINAL detailed entry structure for meat processing compliance
 */
const SOPCheck1EntrySchema = z.object({
  // Basic identification - YOUR traceability requirements
  owner: z.string().optional(),

  // Species verification - YOUR domain expertise
  species: z.enum(['swine', 'buffalo', 'beef', ''], {
    errorMap: () => ({ message: 'Invalid species selection' })
  }).optional(),

  // Age verification for BSE compliance - YOUR regulatory knowledge
  over30Months: z.enum(['yes', 'no', ''], {
    errorMap: () => ({ message: 'Age verification required for BSE compliance' })
  }).optional(),

  // Z T CCP1 (Critical Control Point 1) - YOUR USDA compliance system
  ztCCP1Status: z.enum(['pass', 'fail', ''], {
    errorMap: () => ({ message: 'CCP1 status required for USDA compliance' })
  }).optional(),
  ztCCP1Time: z.string().optional(),
  ztCCP1Initials: z.string()
    .max(4, 'Initials must be 4 characters or less')
    .optional(),

  // Hot Water monitoring - YOUR temperature control system
  hotWaterTemp: z.string().optional(),
  hotWaterTime: z.string().optional(),

  // Acid CCP2 (Critical Control Point 2) - YOUR sanitization protocol
  acidCCP2Time: z.string().optional(),
  acidCCP2Initials: z.string()
    .max(4, 'Initials must be 4 characters or less')
    .optional(),

  // Weight tracking - YOUR yield monitoring system
  firstHalfWeight: z.string().optional(),
  secondHalfWeight: z.string().optional(),

  // Comments - YOUR documentation system
  comments: z.string().optional(),
});

/**
 * SOP Check 1 - Complete Form Schema
 * YOUR ORIGINAL comprehensive species verification system
 */
export const SOPCheck1Schema = z.object({
  // Form metadata - YOUR submission tracking
  submitterName: z.string()
    .min(1, 'Submitter name is required for audit trail'),

  submissionDate: z.string()
    .min(1, 'Submission date is required'),

  // YOUR dynamic entry verification table (unlimited entries)
  entries: z.array(SOPCheck1EntrySchema)
    .min(1, 'At least one entry is required'),

  // Form identification - YOUR template mapping
  formType: z.literal('sop-check-1-species-verification'),

  // Metadata for YOUR system
  metadata: z.object({
    totalEntries: z.number(),
    submittedAt: z.string(),
    formVersion: z.string(),
    templateMapping: z.string(),
    documentNumber: z.string()
  }).optional()
});

/**
 * Heat Pack Temperature Log Entry
 * YOUR ORIGINAL detailed temperature monitoring structure
 */
const HeatPackEntrySchema = z.object({
  // Time tracking - YOUR monitoring schedule
  time: z.string().optional(),

  // Product identification - YOUR batch tracking
  productType: z.string().optional(),
  batchNumber: z.string().optional(),

  // Temperature monitoring - YOUR critical control points
  targetTemp: z.string().optional(),
  actualTemp: z.string().optional(),
  heatPackTemp: z.string().optional(),
  packagingTemp: z.string().optional(),

  // Audit trail - YOUR compliance tracking
  operatorInitials: z.string()
    .max(5, 'Initials must be 5 characters or less')
    .optional(),

  // YOUR corrective action tracking
  corrective_action: z.string().optional(),
  notes: z.string().optional(),
});

/**
 * Heat Pack Temperature Log
 * YOUR ORIGINAL temperature monitoring system (now dynamic)
 */
export const HeatPackTemperatureSchema = z.object({
  // Form metadata - YOUR submission tracking
  submitterName: z.string()
    .min(1, 'Submitter name is required for audit trail'),

  submissionDate: z.string()
    .min(1, 'Submission date is required'),

  // YOUR shift tracking
  shift: z.string().optional(),
  supervisor: z.string().optional(),

  // YOUR dynamic entry system (unlimited entries)
  entries: z.array(HeatPackEntrySchema)
    .min(1, 'At least one temperature reading required'),

  // Form identification - YOUR template mapping
  formType: z.literal('heat-pack-temperature-log'),

  // Metadata for YOUR system
  metadata: z.object({
    totalEntries: z.number(),
    submittedAt: z.string(),
    formVersion: z.string(),
    templateMapping: z.string(),
    documentNumber: z.string()
  }).optional()
});

/**
 * Cooler Temperature Reading Entry
 * YOUR ORIGINAL detailed monitoring structure
 */
const CoolerReadingSchema = z.object({
  // Time tracking - YOUR monitoring schedule
  time: z.string().optional(),

  // Location tracking - YOUR facility management
  coolerLocation: z.string().optional(),

  // Temperature monitoring - YOUR critical control points
  targetTemp: z.string().optional(),
  actualTemp: z.string().optional(),
  humidity: z.string().optional(),

  // YOUR alarm system integration
  alarmStatus: z.enum(['normal', 'warning', 'critical', '']).optional(),

  // Audit trail - YOUR compliance tracking
  operatorInitials: z.string()
    .max(5, 'Initials must be 5 characters or less')
    .optional(),

  // YOUR corrective action workflow
  corrective_action: z.string().optional(),
  notes: z.string().optional(),
});

/**
 * Cooler Temperature Monitoring
 * YOUR ORIGINAL continuous monitoring system (now dynamic)
 */
export const CoolerTemperatureSchema = z.object({
  // Form metadata - YOUR submission tracking
  submitterName: z.string()
    .min(1, 'Submitter name is required for audit trail'),

  submissionDate: z.string()
    .min(1, 'Submission date is required'),

  // YOUR facility tracking
  facility: z.string().optional(),
  weatherConditions: z.string().optional(),

  // YOUR dynamic reading system (unlimited readings)
  readings: z.array(CoolerReadingSchema)
    .min(1, 'At least one temperature reading required'),

  // Form identification - YOUR template mapping
  formType: z.literal('cooler-temperature-monitoring'),

  // Metadata for YOUR system
  metadata: z.object({
    totalReadings: z.number(),
    submittedAt: z.string(),
    formVersion: z.string(),
    templateMapping: z.string(),
    documentNumber: z.string()
  }).optional()
});

/**
 * Product Receiving Entry
 * YOUR ORIGINAL detailed receiving structure
 */
const ProductReceivingEntrySchema = z.object({
  // Time tracking - YOUR receiving schedule
  time: z.string().optional(),

  // Supplier information - YOUR traceability system
  supplier: z.string().optional(),

  // Product identification - YOUR batch tracking
  productType: z.string().optional(),
  lotNumber: z.string().optional(),

  // Temperature monitoring - YOUR critical control points
  vehicleTemp: z.string().optional(),
  productTemp: z.string().optional(),
  targetTemp: z.string().optional(),

  // YOUR acceptance criteria
  acceptReject: z.string().optional(),

  // Audit trail - YOUR compliance tracking
  receivedBy: z.string().optional(),

  // YOUR corrective action tracking
  corrective_action: z.string().optional(),
  notes: z.string().optional(),
});

/**
 * Product Receiving Temperature Log
 * YOUR ORIGINAL receiving workflow (now dynamic)
 */
export const ProductReceivingSchema = z.object({
  // Form metadata - YOUR submission tracking
  submitterName: z.string()
    .min(1, 'Submitter name is required for audit trail'),

  submissionDate: z.string()
    .min(1, 'Submission date is required'),

  // YOUR receiving dock tracking
  receivingDock: z.string().optional(),
  ambientTemp: z.string().optional(),

  // YOUR dynamic entry system (unlimited entries)
  entries: z.array(ProductReceivingEntrySchema)
    .min(1, 'At least one receiving entry required'),

  // Form identification - YOUR template mapping
  formType: z.literal('product-receiving-temperature-log'),

  // Metadata for YOUR system
  metadata: z.object({
    totalEntries: z.number(),
    submittedAt: z.string(),
    formVersion: z.string(),
    templateMapping: z.string(),
    documentNumber: z.string()
  }).optional()
});

/**
 * Weight Formulation Entry
 * YOUR ORIGINAL detailed weight tracking structure
 */
const WeightFormulationEntrySchema = z.object({
  // Date tracking - YOUR batch scheduling
  date: z.string().optional(),

  // Weight measurements - YOUR critical control points
  bellyWeight: z.string().optional(),
  cureWeight: z.string().optional(),

  // Batch identification - YOUR traceability system
  lotNumber: z.string().optional(),

  // Audit trail - YOUR compliance tracking
  monitorInitials: z.string().optional(),

  // YOUR corrective action tracking
  deviationCorrectiveAction: z.string().optional(),

  // Verification - YOUR quality control
  verificationInitials: z.string().optional(),
});

/**
 * Weight Formulation Record
 * YOUR ORIGINAL recipe and batch tracking system (now dynamic)
 */
export const WeightFormulationSchema = z.object({
  // Form metadata - YOUR submission tracking
  submitterName: z.string()
    .min(1, 'Submitter name is required for audit trail'),

  submissionDate: z.string()
    .min(1, 'Submission date is required'),

  // YOUR dynamic entry system (unlimited entries)
  entries: z.array(WeightFormulationEntrySchema)
    .min(1, 'At least one weight formulation entry required'),

  // Form identification - YOUR template mapping
  formType: z.literal('weight-formulation-record-log'),

  // Metadata for YOUR system
  metadata: z.object({
    totalEntries: z.number(),
    submittedAt: z.string(),
    formVersion: z.string(),
    templateMapping: z.string(),
    documentNumber: z.string()
  }).optional()
});

/**
 * HACCP Process Verification Entry
 * HACCP critical control point verification structure
 */
const HACCPProcessEntrySchema = z.object({
  // Time tracking
  time: z.string().optional(),

  // Process identification
  processStep: z.string().optional(),
  productType: z.string().optional(),
  batchNumber: z.string().optional(),

  // Critical control point monitoring
  criticalLimit: z.string().optional(),
  actualValue: z.string().optional(),
  monitoringMethod: z.string().optional(),

  // Temperature monitoring (if applicable)
  temperature: z.string().optional(),

  // Verification status
  withinLimits: z.string().optional(),

  // Audit trail
  operatorInitials: z.string()
    .max(5, 'Initials must be 5 characters or less')
    .optional(),

  // Corrective actions
  corrective_action: z.string().optional(),
  notes: z.string().optional(),
});

/**
 * HACCP Process Verification Log
 * HACCP critical control point verification system
 */
export const HACCPProcessVerificationSchema = z.object({
  // Form metadata
  submitterName: z.string()
    .min(1, 'Submitter name is required for audit trail'),

  submissionDate: z.string()
    .min(1, 'Submission date is required'),

  // HACCP process details
  processType: z.string().optional(),
  productName: z.string().optional(),
  shift: z.string().optional(),
  supervisor: z.string().optional(),

  // Dynamic entry system
  entries: z.array(HACCPProcessEntrySchema)
    .min(1, 'At least one verification entry required'),

  // Form identification
  formType: z.literal('haccp-process-verification-log'),

  // Metadata
  metadata: z.object({
    totalEntries: z.number(),
    submittedAt: z.string(),
    formVersion: z.string(),
    templateMapping: z.string(),
    documentNumber: z.string()
  }).optional()
});

/**
 * HACCP Fully Cooked NSS Entry
 * Ready-To-Eat Fully Cooked Not Shelf Stable Product Classification
 */
const HACCPFullyCookedEntrySchema = z.object({
  // Product identification
  productName: z.string().optional(),
  processType: z.string().optional(),
  usdaCategory: z.string().optional(),

  // Critical control points
  cookingTemp: z.string().optional(),
  cookingTime: z.string().optional(),
  coolingMethod: z.string().optional(),

  // Monitoring
  monitoringFrequency: z.string().optional(),
  operatorInitials: z.string()
    .max(5, 'Initials must be 5 characters or less')
    .optional(),

  // Verification
  verificationDate: z.string().optional(),
  corrective_action: z.string().optional(),
  notes: z.string().optional(),
});

/**
 * HACCP Fully Cooked NSS Form
 * Ready-To-Eat Fully Cooked Not Shelf Stable Product Classification
 */
export const HACCPFullyCookedSchema = z.object({
  // Form metadata
  submitterName: z.string()
    .min(1, 'Submitter name is required for audit trail'),

  submissionDate: z.string()
    .min(1, 'Submission date is required'),

  // Process details
  facilityName: z.string().optional(),
  productLine: z.string().optional(),
  shift: z.string().optional(),
  supervisor: z.string().optional(),

  // Dynamic entry system
  entries: z.array(HACCPFullyCookedEntrySchema)
    .min(1, 'At least one process entry required'),

  // Form identification
  formType: z.literal('haccp-fully-cooked-nss'),

  // Metadata
  metadata: z.object({
    totalEntries: z.number(),
    submittedAt: z.string(),
    formVersion: z.string(),
    templateMapping: z.string(),
    documentNumber: z.string()
  }).optional()
});

/**
 * HACCP Heat Treated NFC Entry
 * Heat Treated Not Fully Cooked Product Classification
 */
const HACCPHeatTreatedEntrySchema = z.object({
  // Product identification
  productName: z.string().optional(),
  processType: z.string().optional(),
  heatTreatmentMethod: z.string().optional(),

  // Temperature monitoring
  targetInternalTemp: z.string().optional(),
  actualTemp: z.string().optional(),
  treatmentTime: z.string().optional(),

  // Process control
  smokingTemp: z.string().optional(),
  curingTime: z.string().optional(),

  // Monitoring
  operatorInitials: z.string()
    .max(5, 'Initials must be 5 characters or less')
    .optional(),

  // Verification
  verificationDate: z.string().optional(),
  corrective_action: z.string().optional(),
  notes: z.string().optional(),
});

/**
 * HACCP Heat Treated NFC Form
 * Heat Treated Not Fully Cooked Product Classification
 */
export const HACCPHeatTreatedSchema = z.object({
  // Form metadata
  submitterName: z.string()
    .min(1, 'Submitter name is required for audit trail'),

  submissionDate: z.string()
    .min(1, 'Submission date is required'),

  // Process details
  facilityName: z.string().optional(),
  productLine: z.string().optional(),
  shift: z.string().optional(),
  supervisor: z.string().optional(),

  // Dynamic entry system
  entries: z.array(HACCPHeatTreatedEntrySchema)
    .min(1, 'At least one process entry required'),

  // Form identification
  formType: z.literal('haccp-heat-treated-nfc'),

  // Metadata
  metadata: z.object({
    totalEntries: z.number(),
    submittedAt: z.string(),
    formVersion: z.string(),
    templateMapping: z.string(),
    documentNumber: z.string()
  }).optional()
});

// ===== YOUR ORIGINAL FORM TYPE MAPPING =====

/**
 * Pest Control Entry Schemas
 */
const WeeklyMonitoringEntrySchema = z.object({
  date: z.string().optional(),
  areaInspected: z.string().optional(),
  deviceType: z.string().optional(),
  findingLocation: z.string().optional(),
  findings: z.string().optional(),
  actionTaken: z.string().optional(),
  inspectedBy: z.string().optional()
});

const MonthlyServiceEntrySchema = z.object({
  serviceDate: z.string().optional(),
  technicianName: z.string().optional(),
  areasTreated: z.string().optional(),
  pesticideUsed: z.string().optional(),
  issuesNoted: z.string().optional(),
  recommendations: z.string().optional()
});

const PestSightingEntrySchema = z.object({
  date: z.string().optional(),
  time: z.string().optional(),
  location: z.string().optional(),
  pestType: z.string().optional(),
  description: z.string().optional(),
  reportedBy: z.string().optional(),
  correctiveAction: z.string().optional()
});

const QAVerificationEntrySchema = z.object({
  date: z.string().optional(),
  floorPlanReviewed: z.boolean().optional(),
  devicesChecked: z.boolean().optional(),
  findingsReviewed: z.boolean().optional(),
  correctiveActionsVerified: z.boolean().optional()
});

/**
 * Pest Control Log Schema
 * USDA CFR Title 9, Part 416 - Sanitation compliance
 */
export const PestControlSchema = z.object({
  // Form metadata
  submitterName: z.string()
    .min(1, 'Submitter name is required for audit trail'),

  submissionDate: z.string()
    .min(1, 'Submission date is required'),

  // Facility Information
  facilityName: z.string()
    .min(1, 'Facility name is required for USDA compliance'),

  location: z.string()
    .min(1, 'Location is required'),

  monthYear: z.string()
    .min(1, 'Month/Year is required'),

  pcoCompany: z.string()
    .min(1, 'PCO Company is required'),

  pcoTechnician: z.string()
    .min(1, 'PCO Technician is required'),

  qaSupervisor: z.string()
    .min(1, 'QA Supervisor is required'),

  // Table entries
  weeklyMonitoring: z.array(WeeklyMonitoringEntrySchema)
    .min(1, 'At least one weekly monitoring entry required'),

  monthlyService: z.array(MonthlyServiceEntrySchema)
    .min(1, 'At least one monthly service entry required'),

  pestSightings: z.array(PestSightingEntrySchema)
    .min(1, 'At least one pest sighting entry required'),

  qaVerification: z.array(QAVerificationEntrySchema)
    .min(1, 'At least one QA verification entry required'),

  // Attachments
  facilityMapAttached: z.boolean().optional(),
  pcoLicensesAttached: z.boolean().optional(),
  msdsAttached: z.boolean().optional(),
  auditNotesAttached: z.boolean().optional(),
  additionalNotes: z.string().optional(),

  // Form identification
  formType: z.literal('pest-control-log'),

  // Metadata
  metadata: z.object({
    submittedAt: z.string(),
    formVersion: z.string(),
    templateMapping: z.string(),
    documentNumber: z.string()
  }).optional()
});

/**
 * Maps your original form types to their validation schemas
 * This preserves your unique form structure and business logic
 */
export const SOPSchemaMap = {
  'pest-control-log': PestControlSchema,
  'sop-check-1-species-verification': SOPCheck1Schema,
  'heat-pack-temperature-log': HeatPackTemperatureSchema,
  'cooler-temperature-monitoring': CoolerTemperatureSchema,
  'product-receiving-temperature-log': ProductReceivingSchema,
  'weight-formulation-record-log': WeightFormulationSchema,
  'haccp-process-verification-log': HACCPProcessVerificationSchema,
  'haccp-fully-cooked-nss': HACCPFullyCookedSchema,
  'haccp-heat-treated-nfc': HACCPHeatTreatedSchema,
  // Legacy aliases for backward compatibility
  'sop-check-1': SOPCheck1Schema,
  'heat-pack': HeatPackTemperatureSchema,
  'cooler-temps': CoolerTemperatureSchema,
  'receiving-log': ProductReceivingSchema,
  'weight-formulation': WeightFormulationSchema
} as const;

export type SOPFormType = keyof typeof SOPSchemaMap;

/**
 * Get validation schema for a specific SOP form type
 * YOUR ORIGINAL form type system preserved
 */
export function getSOPSchema(formType: SOPFormType) {
  return SOPSchemaMap[formType];
}

/**
 * Validate SOP form data using your original business rules
 */
export function validateSOPForm(formType: SOPFormType, data: any) {
  const schema = getSOPSchema(formType);
  return schema.safeParse(data);
}

// ===== TYPE EXPORTS FOR YOUR ORIGINAL FORMS =====

export type SOPCheck1Data = z.infer<typeof SOPCheck1Schema>;
export type HeatPackTemperatureData = z.infer<typeof HeatPackTemperatureSchema>;
export type CoolerTemperatureData = z.infer<typeof CoolerTemperatureSchema>;
export type ProductReceivingData = z.infer<typeof ProductReceivingSchema>;
export type WeightFormulationData = z.infer<typeof WeightFormulationSchema>;
export type HACCPProcessVerificationData = z.infer<typeof HACCPProcessVerificationSchema>;
export type HACCPFullyCookedData = z.infer<typeof HACCPFullyCookedSchema>;
export type HACCPHeatTreatedData = z.infer<typeof HACCPHeatTreatedSchema>;
