/**
 * MODERN SOP FORM COMPONENT
 *
 * This component uses React Hook Form + Zod for clean infrastructure
 * while preserving YOUR ORIGINAL SOP business logic and validation rules.
 *
 * Your patent-worthy innovations are preserved:
 * - USDA compliance workflows
 * - Meat processing validation rules
 * - Multi-role approval systems
 * - Audit trail requirements
 */

import React from 'react';
import { useForm, useFieldArray, FieldError } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  SOPFormType,
  getSOPSchema,
  SOPCheck1Data,
  HeatPackTemperatureData,
  CoolerTemperatureData,
  ProductReceivingData,
  WeightFormulationData,
  HACCPProcessVerificationData,
  HACCPFullyCookedData,
  HACCPHeatTreatedData
} from '../../schemas/sopValidation';
import FormErrorMessage from '../FormErrorMessage';
import templateResolutionService from '../../services/templateResolution.service';
import { FormHeader, StyledInput } from '../shared/FormDesignSystem';

interface ModernSOPFormProps {
  formType: SOPFormType;
  initialData?: any;
  onSubmit: (data: any, templateId?: string) => void;
  onSaveDraft?: (data: any, templateId?: string) => void;
  onCancel?: () => void;
  mode?: 'create' | 'edit' | 'view';
  className?: string;
  draftId?: string; // For updating existing drafts
}

// Helper function to safely render error messages
const getErrorMessage = (error: any): string => {
  if (!error) return '';
  if (typeof error.message === 'string') return error.message;
  if (typeof error === 'string') return error;
  return 'This field is required';
};

/**
 * Modern SOP Form Component
 * Comprehensive form handling for all SOP types
 */
const ModernSOPForm: React.FC<ModernSOPFormProps> = ({
  formType,
  initialData,
  onSubmit,
  onSaveDraft,
  onCancel,
  mode = 'create',
  className = '',
  draftId
}) => {
  // Get YOUR original validation schema for this form type
  const schema = getSOPSchema(formType);

  // Modern form handling with your original validation rules
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
    setValue,
    getValues,
    control
  } = useForm({
    resolver: schema ? zodResolver(schema as any) : undefined,
    defaultValues: initialData || {
      submitterName: '',
      submissionDate: new Date().toISOString().split('T')[0],
      entries: [],
      formType: templateResolutionService.normalizeFormType(formType)
    },
    mode: 'onChange' // Real-time validation of your rules
  });

  // YOUR original form submission logic preserved
  const onFormSubmit = async (data: any) => {
    try {
      // Normalize form type and get template metadata
      const normalizedFormType = templateResolutionService.normalizeFormType(formType);
      const templateMetadata = await templateResolutionService.getFormMetadata(normalizedFormType);

      let formData: any;

      // Handle different form types with their specific logic
      switch (normalizedFormType) {
        case 'pest-control-log':
          // Filter out empty entries for pest control tables
          const filledWeeklyMonitoring = data.weeklyMonitoring?.filter((entry: any) =>
            entry.date || entry.areaInspected || entry.deviceType || entry.findingLocation ||
            entry.findings || entry.actionTaken || entry.inspectedBy
          ) || [];

          const filledMonthlyService = data.monthlyService?.filter((entry: any) =>
            entry.serviceDate || entry.technicianName || entry.areasTreated ||
            entry.pesticideUsed || entry.issuesNoted || entry.recommendations
          ) || [];

          const filledPestSightings = data.pestSightings?.filter((entry: any) =>
            entry.date || entry.time || entry.location || entry.pestType ||
            entry.description || entry.reportedBy || entry.correctiveAction
          ) || [];

          const filledQAVerification = data.qaVerification?.filter((entry: any) =>
            entry.date || entry.floorPlanReviewed || entry.devicesChecked ||
            entry.findingsReviewed || entry.correctiveActionsVerified
          ) || [];

          formData = {
            formType: normalizedFormType,
            submitterName: data.submitterName,
            submissionDate: data.submissionDate,
            facilityName: data.facilityName,
            location: data.location,
            monthYear: data.monthYear,
            pcoCompany: data.pcoCompany,
            pcoTechnician: data.pcoTechnician,
            qaSupervisor: data.qaSupervisor,
            weeklyMonitoring: filledWeeklyMonitoring,
            monthlyService: filledMonthlyService,
            pestSightings: filledPestSightings,
            qaVerification: filledQAVerification,
            facilityMapAttached: data.facilityMapAttached || false,
            pcoLicensesAttached: data.pcoLicensesAttached || false,
            msdsAttached: data.msdsAttached || false,
            auditNotesAttached: data.auditNotesAttached || false,
            additionalNotes: data.additionalNotes || '',
            metadata: {
              totalWeeklyEntries: filledWeeklyMonitoring.length,
              totalMonthlyEntries: filledMonthlyService.length,
              totalSightingEntries: filledPestSightings.length,
              totalQAEntries: filledQAVerification.length,
              submittedAt: new Date().toISOString(),
              formVersion: templateMetadata.formVersion,
              templateMapping: templateMetadata.templateMapping,
              documentNumber: templateMetadata.documentNumber,
              usdaCompliant: templateMetadata.usdaCompliant,
              ccpRequired: templateMetadata.ccpRequired
            }
          };
          break;

        case 'sop-check-1-species-verification':
          // Filter out empty entries for SOP Check 1
          const filledEntries = data.entries.filter((entry: any) =>
            entry.owner || entry.species || entry.over30Months || entry.ztCCP1Status ||
            entry.ztCCP1Time || entry.ztCCP1Initials || entry.hotWaterTemp || entry.hotWaterTime ||
            entry.acidCCP2Time || entry.acidCCP2Initials || entry.firstHalfWeight ||
            entry.secondHalfWeight || entry.comments
          );

          formData = {
            formType: normalizedFormType,
            submitterName: data.submitterName,
            submissionDate: data.submissionDate,
            entries: filledEntries,
            metadata: {
              totalEntries: filledEntries.length,
              submittedAt: new Date().toISOString(),
              formVersion: templateMetadata.formVersion,
              templateMapping: templateMetadata.templateMapping,
              documentNumber: templateMetadata.documentNumber,
              usdaCompliant: templateMetadata.usdaCompliant,
              ccpRequired: templateMetadata.ccpRequired
            }
          };
          break;

        case 'heat-pack-temperature-log':
          // Filter out empty entries for Heat Pack
          const filledHeatPackEntries = data.entries.filter((entry: any) =>
            entry.time || entry.productType || entry.batchNumber || entry.targetTemp ||
            entry.actualTemp || entry.heatPackTemp || entry.packagingTemp ||
            entry.operatorInitials || entry.corrective_action || entry.notes
          );

          formData = {
            formType: normalizedFormType,
            submitterName: data.submitterName,
            submissionDate: data.submissionDate,
            shift: data.shift,
            supervisor: data.supervisor,
            entries: filledHeatPackEntries,
            metadata: {
              totalEntries: filledHeatPackEntries.length,
              submittedAt: new Date().toISOString(),
              formVersion: templateMetadata.formVersion,
              templateMapping: templateMetadata.templateMapping,
              documentNumber: templateMetadata.documentNumber,
              usdaCompliant: templateMetadata.usdaCompliant,
              ccpRequired: templateMetadata.ccpRequired
            }
          };
          break;

        case 'cooler-temperature-monitoring':
          // Filter out empty readings for Cooler Temperature
          const filledReadings = data.readings.filter((reading: any) =>
            reading.time || reading.coolerLocation || reading.targetTemp || reading.actualTemp ||
            reading.humidity || reading.alarmStatus || reading.operatorInitials ||
            reading.corrective_action || reading.notes
          );

          formData = {
            formType: normalizedFormType,
            submitterName: data.submitterName,
            submissionDate: data.submissionDate,
            facility: data.facility,
            weatherConditions: data.weatherConditions,
            readings: filledReadings,
            metadata: {
              totalReadings: filledReadings.length,
              submittedAt: new Date().toISOString(),
              formVersion: templateMetadata.formVersion,
              templateMapping: templateMetadata.templateMapping,
              documentNumber: templateMetadata.documentNumber,
              usdaCompliant: templateMetadata.usdaCompliant,
              ccpRequired: templateMetadata.ccpRequired
            }
          };
          break;

        case 'product-receiving-temperature-log':
          // Filter out empty entries for Product Receiving
          const filledReceivingEntries = data.entries.filter((entry: any) =>
            entry.time || entry.supplier || entry.productType || entry.lotNumber ||
            entry.vehicleTemp || entry.productTemp || entry.targetTemp ||
            entry.acceptReject || entry.receivedBy || entry.corrective_action || entry.notes
          );

          formData = {
            formType: normalizedFormType,
            submitterName: data.submitterName,
            submissionDate: data.submissionDate,
            receivingDock: data.receivingDock,
            ambientTemp: data.ambientTemp,
            entries: filledReceivingEntries,
            metadata: {
              totalEntries: filledReceivingEntries.length,
              submittedAt: new Date().toISOString(),
              formVersion: templateMetadata.formVersion,
              templateMapping: templateMetadata.templateMapping,
              documentNumber: templateMetadata.documentNumber,
              usdaCompliant: templateMetadata.usdaCompliant,
              ccpRequired: templateMetadata.ccpRequired
            }
          };
          break;

        case 'weight-formulation-record-log':
          // Filter out empty entries for Weight Formulation
          const filledWeightEntries = data.entries.filter((entry: any) =>
            entry.date || entry.bellyWeight || entry.cureWeight || entry.lotNumber ||
            entry.monitorInitials || entry.deviationCorrectiveAction || entry.verificationInitials
          );

          formData = {
            formType: normalizedFormType,
            submitterName: data.submitterName,
            submissionDate: data.submissionDate,
            entries: filledWeightEntries,
            metadata: {
              totalEntries: filledWeightEntries.length,
              submittedAt: new Date().toISOString(),
              formVersion: templateMetadata.formVersion,
              templateMapping: templateMetadata.templateMapping,
              documentNumber: templateMetadata.documentNumber,
              usdaCompliant: templateMetadata.usdaCompliant,
              ccpRequired: templateMetadata.ccpRequired
            }
          };
          break;

        case 'haccp-process-verification-log':
          // Filter out empty entries for HACCP Process Verification
          const filledHACCPEntries = data.entries.filter((entry: any) =>
            entry.time || entry.processStep || entry.productType || entry.batchNumber ||
            entry.criticalLimit || entry.actualValue || entry.monitoringMethod ||
            entry.temperature || entry.withinLimits || entry.operatorInitials ||
            entry.corrective_action || entry.notes
          );

          formData = {
            formType: normalizedFormType,
            submitterName: data.submitterName,
            submissionDate: data.submissionDate,
            processType: data.processType,
            productName: data.productName,
            shift: data.shift,
            supervisor: data.supervisor,
            entries: filledHACCPEntries,
            metadata: {
              totalEntries: filledHACCPEntries.length,
              submittedAt: new Date().toISOString(),
              formVersion: templateMetadata.formVersion,
              templateMapping: templateMetadata.templateMapping,
              documentNumber: templateMetadata.documentNumber,
              ccpRequired: templateMetadata.ccpRequired
            }
          };
          break;

        case 'haccp-fully-cooked-nss':
          // Filter out empty entries for HACCP Fully Cooked NSS
          const filledFullyCookedEntries = data.entries.filter((entry: any) =>
            entry.productName || entry.processType || entry.usdaCategory ||
            entry.cookingTemp || entry.cookingTime || entry.coolingMethod ||
            entry.monitoringFrequency || entry.operatorInitials ||
            entry.verificationDate || entry.corrective_action || entry.notes
          );

          formData = {
            formType: normalizedFormType,
            submitterName: data.submitterName,
            submissionDate: data.submissionDate,
            facilityName: data.facilityName,
            productLine: data.productLine,
            shift: data.shift,
            supervisor: data.supervisor,
            entries: filledFullyCookedEntries,
            metadata: {
              totalEntries: filledFullyCookedEntries.length,
              submittedAt: new Date().toISOString(),
              formVersion: templateMetadata.formVersion,
              templateMapping: templateMetadata.templateMapping,
              documentNumber: templateMetadata.documentNumber,
              ccpRequired: templateMetadata.ccpRequired
            }
          };
          break;

        case 'haccp-heat-treated-nfc':
          // Filter out empty entries for HACCP Heat Treated NFC
          const filledHeatTreatedEntries = data.entries.filter((entry: any) =>
            entry.productName || entry.processType || entry.heatTreatmentMethod ||
            entry.targetInternalTemp || entry.actualTemp || entry.treatmentTime ||
            entry.smokingTemp || entry.curingTime || entry.operatorInitials ||
            entry.verificationDate || entry.corrective_action || entry.notes
          );

          formData = {
            formType: normalizedFormType,
            submitterName: data.submitterName,
            submissionDate: data.submissionDate,
            facilityName: data.facilityName,
            productLine: data.productLine,
            shift: data.shift,
            supervisor: data.supervisor,
            entries: filledHeatTreatedEntries,
            metadata: {
              totalEntries: filledHeatTreatedEntries.length,
              submittedAt: new Date().toISOString(),
              formVersion: templateMetadata.formVersion,
              templateMapping: templateMetadata.templateMapping,
              documentNumber: templateMetadata.documentNumber,
              ccpRequired: templateMetadata.ccpRequired
            }
          };
          break;

        default:
          throw new Error(`Unknown form type: ${normalizedFormType}`);
      }

      // Submit with dynamically resolved template ID
      await onSubmit(formData, templateMetadata.templateId);
    } catch (error) {
      console.error('❌ SOP form submission error:', error);
    }
  };

  // YOUR original save draft logic
  const onSaveDraftSubmit = async (data: any) => {
    if (!onSaveDraft) return;

    try {
      // Normalize form type and get template metadata for draft
      const normalizedFormType = templateResolutionService.normalizeFormType(formType);
      const templateMetadata = await templateResolutionService.getFormMetadata(normalizedFormType);

      let formData: any;

      // Handle different form types with their specific logic (same as submit)
      switch (normalizedFormType) {
        case 'pest-control-log':
          // Include all entries for draft (even empty ones)
          formData = {
            formType: normalizedFormType,
            submitterName: data.submitterName,
            submissionDate: data.submissionDate,
            facilityName: data.facilityName,
            location: data.location,
            monthYear: data.monthYear,
            pcoCompany: data.pcoCompany,
            pcoTechnician: data.pcoTechnician,
            qaSupervisor: data.qaSupervisor,
            weeklyMonitoring: data.weeklyMonitoring || [],
            monthlyService: data.monthlyService || [],
            pestSightings: data.pestSightings || [],
            qaVerification: data.qaVerification || [],
            facilityMapAttached: data.facilityMapAttached || false,
            pcoLicensesAttached: data.pcoLicensesAttached || false,
            msdsAttached: data.msdsAttached || false,
            auditNotesAttached: data.auditNotesAttached || false,
            additionalNotes: data.additionalNotes || '',
            metadata: {
              totalWeeklyEntries: data.weeklyMonitoring?.length || 0,
              totalMonthlyEntries: data.monthlyService?.length || 0,
              totalSightingEntries: data.pestSightings?.length || 0,
              totalQAEntries: data.qaVerification?.length || 0,
              savedAt: new Date().toISOString(),
              formVersion: templateMetadata.formVersion,
              templateMapping: templateMetadata.templateMapping,
              documentNumber: templateMetadata.documentNumber,
              usdaCompliant: templateMetadata.usdaCompliant,
              ccpRequired: templateMetadata.ccpRequired,
              isDraft: true
            }
          };
          break;

        case 'sop-check-1-species-verification':
          // Include all entries for draft (even empty ones)
          formData = {
            formType: normalizedFormType,
            submitterName: data.submitterName,
            submissionDate: data.submissionDate,
            entries: data.entries || [],
            metadata: {
              totalEntries: data.entries?.length || 0,
              savedAt: new Date().toISOString(),
              formVersion: templateMetadata.formVersion,
              templateMapping: templateMetadata.templateMapping,
              documentNumber: templateMetadata.documentNumber,
              usdaCompliant: templateMetadata.usdaCompliant,
              ccpRequired: templateMetadata.ccpRequired,
              isDraft: true
            }
          };
          break;

        case 'heat-pack-temperature-log':
          formData = {
            formType: normalizedFormType,
            submitterName: data.submitterName,
            submissionDate: data.submissionDate,
            shift: data.shift,
            supervisor: data.supervisor,
            entries: data.entries || [],
            metadata: {
              totalEntries: data.entries?.length || 0,
              savedAt: new Date().toISOString(),
              formVersion: templateMetadata.formVersion,
              templateMapping: templateMetadata.templateMapping,
              documentNumber: templateMetadata.documentNumber,
              usdaCompliant: templateMetadata.usdaCompliant,
              ccpRequired: templateMetadata.ccpRequired,
              isDraft: true
            }
          };
          break;

        case 'cooler-temperature-monitoring':
          formData = {
            formType: normalizedFormType,
            submitterName: data.submitterName,
            submissionDate: data.submissionDate,
            facility: data.facility,
            weatherConditions: data.weatherConditions,
            readings: data.readings || [],
            metadata: {
              totalReadings: data.readings?.length || 0,
              savedAt: new Date().toISOString(),
              formVersion: templateMetadata.formVersion,
              templateMapping: templateMetadata.templateMapping,
              documentNumber: templateMetadata.documentNumber,
              usdaCompliant: templateMetadata.usdaCompliant,
              ccpRequired: templateMetadata.ccpRequired,
              isDraft: true
            }
          };
          break;

        case 'product-receiving-temperature-log':
          formData = {
            formType: normalizedFormType,
            submitterName: data.submitterName,
            submissionDate: data.submissionDate,
            receivingDock: data.receivingDock,
            ambientTemp: data.ambientTemp,
            entries: data.entries || [],
            metadata: {
              totalEntries: data.entries?.length || 0,
              savedAt: new Date().toISOString(),
              formVersion: templateMetadata.formVersion,
              templateMapping: templateMetadata.templateMapping,
              documentNumber: templateMetadata.documentNumber,
              usdaCompliant: templateMetadata.usdaCompliant,
              ccpRequired: templateMetadata.ccpRequired,
              isDraft: true
            }
          };
          break;

        case 'weight-formulation-record-log':
          formData = {
            formType: normalizedFormType,
            submitterName: data.submitterName,
            submissionDate: data.submissionDate,
            entries: data.entries || [],
            metadata: {
              totalEntries: data.entries?.length || 0,
              savedAt: new Date().toISOString(),
              formVersion: templateMetadata.formVersion,
              templateMapping: templateMetadata.templateMapping,
              documentNumber: templateMetadata.documentNumber,
              usdaCompliant: templateMetadata.usdaCompliant,
              ccpRequired: templateMetadata.ccpRequired,
              isDraft: true
            }
          };
          break;

        case 'haccp-process-verification-log':
          formData = {
            formType: normalizedFormType,
            submitterName: data.submitterName,
            submissionDate: data.submissionDate,
            processType: data.processType,
            productName: data.productName,
            shift: data.shift,
            supervisor: data.supervisor,
            entries: data.entries || [],
            metadata: {
              totalEntries: data.entries?.length || 0,
              savedAt: new Date().toISOString(),
              formVersion: templateMetadata.formVersion,
              templateMapping: templateMetadata.templateMapping,
              documentNumber: templateMetadata.documentNumber,
              usdaCompliant: templateMetadata.usdaCompliant,
              ccpRequired: templateMetadata.ccpRequired,
              isDraft: true
            }
          };
          break;

        case 'haccp-fully-cooked-nss':
          formData = {
            formType: normalizedFormType,
            submitterName: data.submitterName,
            submissionDate: data.submissionDate,
            facilityName: data.facilityName,
            productLine: data.productLine,
            shift: data.shift,
            supervisor: data.supervisor,
            entries: data.entries || [],
            metadata: {
              totalEntries: data.entries?.length || 0,
              savedAt: new Date().toISOString(),
              formVersion: templateMetadata.formVersion,
              templateMapping: templateMetadata.templateMapping,
              documentNumber: templateMetadata.documentNumber,
              usdaCompliant: templateMetadata.usdaCompliant,
              ccpRequired: templateMetadata.ccpRequired,
              isDraft: true
            }
          };
          break;

        case 'haccp-heat-treated-nfc':
          formData = {
            formType: normalizedFormType,
            submitterName: data.submitterName,
            submissionDate: data.submissionDate,
            facilityName: data.facilityName,
            productLine: data.productLine,
            shift: data.shift,
            supervisor: data.supervisor,
            entries: data.entries || [],
            metadata: {
              totalEntries: data.entries?.length || 0,
              savedAt: new Date().toISOString(),
              formVersion: templateMetadata.formVersion,
              templateMapping: templateMetadata.templateMapping,
              documentNumber: templateMetadata.documentNumber,
              usdaCompliant: templateMetadata.usdaCompliant,
              ccpRequired: templateMetadata.ccpRequired,
              isDraft: true
            }
          };
          break;

        default:
          throw new Error(`Unknown form type: ${normalizedFormType}`);
      }

      // Save draft with dynamically resolved template ID
      await onSaveDraft(formData, templateMetadata.templateId);
    } catch (error) {
      console.error('❌ SOP form draft save error:', error);
    }
  };

  // Render form based on YOUR original form types
  const renderFormContent = () => {
    const normalizedFormType = templateResolutionService.normalizeFormType(formType);

    switch (normalizedFormType) {
      case 'pest-control-log':
        return renderPestControlForm();
      case 'sop-check-1-species-verification':
        return renderSOPCheck1Form();
      case 'heat-pack-temperature-log':
        return renderHeatPackForm();
      case 'cooler-temperature-monitoring':
        return renderCoolerTemperatureForm();
      case 'product-receiving-temperature-log':
        return renderProductReceivingForm();
      case 'weight-formulation-record-log':
        return renderWeightFormulationForm();
      case 'haccp-process-verification-log':
        return renderHACCPProcessForm();
      case 'haccp-fully-cooked-nss':
        return renderHACCPFullyCookedForm();
      case 'haccp-heat-treated-nfc':
        return renderHACCPHeatTreatedForm();
      default:
        return <div>Form type not implemented: {normalizedFormType}</div>;
    }
  };

  /**
   * Pest Control Log - Meat Processing Establishment
   * Comprehensive pest control monitoring and documentation
   */
  const renderPestControlForm = () => {
    // Field arrays for each table section
    const { fields: weeklyFields, append: appendWeekly, remove: removeWeekly } = useFieldArray({
      control,
      name: "weeklyMonitoring"
    });

    const { fields: monthlyFields, append: appendMonthly, remove: removeMonthly } = useFieldArray({
      control,
      name: "monthlyService"
    });

    const { fields: sightingFields, append: appendSighting, remove: removeSighting } = useFieldArray({
      control,
      name: "pestSightings"
    });

    const { fields: qaFields, append: appendQA, remove: removeQA } = useFieldArray({
      control,
      name: "qaVerification"
    });

    // Initialize with default entries
    React.useEffect(() => {
      if (weeklyFields.length === 0) {
        for (let i = 0; i < 8; i++) {
          appendWeekly({
            date: '',
            areaInspected: '',
            deviceType: '',
            findingLocation: '',
            findings: '',
            actionTaken: '',
            inspectedBy: ''
          });
        }
      }
      if (monthlyFields.length === 0) {
        for (let i = 0; i < 4; i++) {
          appendMonthly({
            serviceDate: '',
            technicianName: '',
            areasTreated: '',
            pesticideUsed: '',
            issuesNoted: '',
            recommendations: ''
          });
        }
      }
      if (sightingFields.length === 0) {
        for (let i = 0; i < 5; i++) {
          appendSighting({
            date: '',
            time: '',
            location: '',
            pestType: '',
            description: '',
            reportedBy: '',
            correctiveAction: ''
          });
        }
      }
      if (qaFields.length === 0) {
        for (let i = 0; i < 4; i++) {
          appendQA({
            date: '',
            floorPlanReviewed: false,
            devicesChecked: false,
            findingsReviewed: false,
            correctiveActionsVerified: false
          });
        }
      }
    }, [weeklyFields.length, monthlyFields.length, sightingFields.length, qaFields.length, appendWeekly, appendMonthly, appendSighting, appendQA]);

    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-emerald-600 to-teal-700 px-6 py-4">
            <h2 className="text-xl font-bold text-white">Pest Control Log - Meat Processing Establishment</h2>
            <p className="text-emerald-100 text-sm mt-1">Comprehensive pest control monitoring and documentation for meat processing facilities</p>
          </div>
        </div>

        <div className="space-y-8">
          {/* Facility Information Section */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <i className="fas fa-building text-emerald-600 mr-2"></i>
              Facility Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <StyledInput
                formType="pest-control-log"
                label="Facility Name"
                required
                {...register('facilityName')}
                error={errors.facilityName?.message}
                placeholder="Enter facility name"
              />
              <StyledInput
                formType="pest-control-log"
                label="Location"
                required
                {...register('location')}
                error={errors.location?.message}
                placeholder="Enter location"
              />
              <StyledInput
                formType="pest-control-log"
                label="Month/Year"
                required
                {...register('monthYear')}
                error={errors.monthYear?.message}
                placeholder="MM/YYYY"
              />
              <StyledInput
                formType="pest-control-log"
                label="PCO Company"
                required
                {...register('pcoCompany')}
                error={errors.pcoCompany?.message}
                placeholder="Pest Control Company"
              />
              <StyledInput
                formType="pest-control-log"
                label="PCO Technician"
                required
                {...register('pcoTechnician')}
                error={errors.pcoTechnician?.message}
                placeholder="Technician name"
              />
              <StyledInput
                formType="pest-control-log"
                label="QA Supervisor"
                required
                {...register('qaSupervisor')}
                error={errors.qaSupervisor?.message}
                placeholder="QA Supervisor name"
              />
            </div>
          </div>

          {/* Weekly Pest Monitoring Record */}
          <div className="bg-white rounded-lg border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200 bg-emerald-50">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <i className="fas fa-calendar-week text-emerald-600 mr-2"></i>
                Weekly Pest Monitoring Record
              </h3>
              <p className="text-sm text-gray-600 mt-1">Weekly monitoring of pest control devices and findings</p>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[12%]">Date</th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">Area Inspected</th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[18%]">Device/Monitoring Type</th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">Finding ID/Location</th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">Findings</th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">Action Taken</th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[10%]">Inspected By</th>
                    <th className="px-3 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-16">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {weeklyFields.map((field, index) => (
                    <tr key={field.id} className="hover:bg-gray-50">
                      <td className="px-3 py-2">
                        <input
                          {...register(`weeklyMonitoring.${index}.date`)}
                          type="date"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          {...register(`weeklyMonitoring.${index}.areaInspected`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          placeholder="Area"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          {...register(`weeklyMonitoring.${index}.deviceType`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          placeholder="Device type"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          {...register(`weeklyMonitoring.${index}.findingLocation`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          placeholder="Location"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          {...register(`weeklyMonitoring.${index}.findings`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          placeholder="Findings"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          {...register(`weeklyMonitoring.${index}.actionTaken`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          placeholder="Action"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          {...register(`weeklyMonitoring.${index}.inspectedBy`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          placeholder="Initials"
                          maxLength={4}
                        />
                      </td>
                      <td className="px-3 py-2 text-center">
                        {weeklyFields.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeWeekly(index)}
                            className="text-red-600 hover:text-red-800 text-sm"
                            title="Remove entry"
                          >
                            <i className="fas fa-trash"></i>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
              <button
                type="button"
                onClick={() => appendWeekly({
                  date: '',
                  areaInspected: '',
                  deviceType: '',
                  findingLocation: '',
                  findings: '',
                  actionTaken: '',
                  inspectedBy: ''
                })}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
              >
                <i className="fas fa-plus mr-2"></i>
                Add Weekly Monitoring Entry
              </button>
            </div>
          </div>

          {/* Monthly Pest Control Service Summary */}
          <div className="bg-white rounded-lg border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200 bg-emerald-50">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <i className="fas fa-calendar-alt text-emerald-600 mr-2"></i>
                Monthly Pest Control Service Summary
              </h3>
              <p className="text-sm text-gray-600 mt-1">Monthly summary of pest control services</p>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">Service Date</th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[20%]">PCO Technician Name</th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">Areas Treated</th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[20%]">Pesticide Used (Name, EPA #)</th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">Issues Noted</th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">Recommendations</th>
                    <th className="px-3 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-16">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {monthlyFields.map((field, index) => (
                    <tr key={field.id} className="hover:bg-gray-50">
                      <td className="px-3 py-2">
                        <input
                          {...register(`monthlyService.${index}.serviceDate`)}
                          type="date"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          {...register(`monthlyService.${index}.technicianName`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          placeholder="Technician name"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          {...register(`monthlyService.${index}.areasTreated`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          placeholder="Areas"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          {...register(`monthlyService.${index}.pesticideUsed`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          placeholder="Pesticide & EPA #"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          {...register(`monthlyService.${index}.issuesNoted`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          placeholder="Issues"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          {...register(`monthlyService.${index}.recommendations`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          placeholder="Recommendations"
                        />
                      </td>
                      <td className="px-3 py-2 text-center">
                        {monthlyFields.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeMonthly(index)}
                            className="text-red-600 hover:text-red-800 text-sm"
                            title="Remove entry"
                          >
                            <i className="fas fa-trash"></i>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
              <button
                type="button"
                onClick={() => appendMonthly({
                  serviceDate: '',
                  technicianName: '',
                  areasTreated: '',
                  pesticideUsed: '',
                  issuesNoted: '',
                  recommendations: ''
                })}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
              >
                <i className="fas fa-plus mr-2"></i>
                Add Monthly Service Entry
              </button>
            </div>
          </div>

          {/* Pest Sighting Log (Employee Reports) */}
          <div className="bg-white rounded-lg border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200 bg-emerald-50">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <i className="fas fa-exclamation-triangle text-emerald-600 mr-2"></i>
                Pest Sighting Log (Employee Reports)
              </h3>
              <p className="text-sm text-gray-600 mt-1">Employee reports of pest sightings</p>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[12%]">Date</th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[10%]">Time</th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">Location</th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">Pest Type</th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[20%]">Description</th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">Reported By</th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[13%]">Corrective Action</th>
                    <th className="px-3 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-16">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {sightingFields.map((field, index) => (
                    <tr key={field.id} className="hover:bg-gray-50">
                      <td className="px-3 py-2">
                        <input
                          {...register(`pestSightings.${index}.date`)}
                          type="date"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          {...register(`pestSightings.${index}.time`)}
                          type="time"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          {...register(`pestSightings.${index}.location`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          placeholder="Location"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          {...register(`pestSightings.${index}.pestType`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          placeholder="Pest type"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          {...register(`pestSightings.${index}.description`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          placeholder="Description"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          {...register(`pestSightings.${index}.reportedBy`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          placeholder="Employee name"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          {...register(`pestSightings.${index}.correctiveAction`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          placeholder="Action taken"
                        />
                      </td>
                      <td className="px-3 py-2 text-center">
                        {sightingFields.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeSighting(index)}
                            className="text-red-600 hover:text-red-800 text-sm"
                            title="Remove entry"
                          >
                            <i className="fas fa-trash"></i>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
              <button
                type="button"
                onClick={() => appendSighting({
                  date: '',
                  time: '',
                  location: '',
                  pestType: '',
                  description: '',
                  reportedBy: '',
                  correctiveAction: ''
                })}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
              >
                <i className="fas fa-plus mr-2"></i>
                Add Pest Sighting Entry
              </button>
            </div>
          </div>

          {/* QA Weekly Verification Checklist */}
          <div className="bg-white rounded-lg border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200 bg-emerald-50">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <i className="fas fa-clipboard-check text-emerald-600 mr-2"></i>
                Verification Checklist (QA Weekly Review)
              </h3>
              <p className="text-sm text-gray-600 mt-1">QA weekly verification checklist</p>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">Date</th>
                    <th className="px-3 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-[20%]">Floor Plan Reviewed</th>
                    <th className="px-3 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-[20%]">Devices Checked</th>
                    <th className="px-3 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-[20%]">Findings Reviewed</th>
                    <th className="px-3 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-[25%]">Corrective Actions Verified</th>
                    <th className="px-3 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-16">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {qaFields.map((field, index) => (
                    <tr key={field.id} className="hover:bg-gray-50">
                      <td className="px-3 py-2">
                        <input
                          {...register(`qaVerification.${index}.date`)}
                          type="date"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </td>
                      <td className="px-3 py-2 text-center">
                        <input
                          {...register(`qaVerification.${index}.floorPlanReviewed`)}
                          type="checkbox"
                          className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                        />
                      </td>
                      <td className="px-3 py-2 text-center">
                        <input
                          {...register(`qaVerification.${index}.devicesChecked`)}
                          type="checkbox"
                          className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                        />
                      </td>
                      <td className="px-3 py-2 text-center">
                        <input
                          {...register(`qaVerification.${index}.findingsReviewed`)}
                          type="checkbox"
                          className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                        />
                      </td>
                      <td className="px-3 py-2 text-center">
                        <input
                          {...register(`qaVerification.${index}.correctiveActionsVerified`)}
                          type="checkbox"
                          className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                        />
                      </td>
                      <td className="px-3 py-2 text-center">
                        {qaFields.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeQA(index)}
                            className="text-red-600 hover:text-red-800 text-sm"
                            title="Remove entry"
                          >
                            <i className="fas fa-trash"></i>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
              <button
                type="button"
                onClick={() => appendQA({
                  date: '',
                  floorPlanReviewed: false,
                  devicesChecked: false,
                  findingsReviewed: false,
                  correctiveActionsVerified: false
                })}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
              >
                <i className="fas fa-plus mr-2"></i>
                Add QA Verification Entry
              </button>
            </div>
          </div>

          {/* Attachments Section */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <i className="fas fa-paperclip text-emerald-600 mr-2"></i>
              Attachments
            </h3>
            <p className="text-sm text-gray-600 mb-4">Required documentation attachments</p>
            <div className="space-y-4">
              <div className="flex items-center">
                <input
                  {...register('facilityMapAttached')}
                  type="checkbox"
                  className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                />
                <label className="ml-3 text-sm text-gray-700">
                  Pest Control Facility Map with Trap IDs
                </label>
              </div>
              <div className="flex items-center">
                <input
                  {...register('pcoLicensesAttached')}
                  type="checkbox"
                  className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                />
                <label className="ml-3 text-sm text-gray-700">
                  Copies of PCO licenses and certifications
                </label>
              </div>
              <div className="flex items-center">
                <input
                  {...register('msdsAttached')}
                  type="checkbox"
                  className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                />
                <label className="ml-3 text-sm text-gray-700">
                  MSDS for pesticides used
                </label>
              </div>
              <div className="flex items-center">
                <input
                  {...register('auditNotesAttached')}
                  type="checkbox"
                  className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                />
                <label className="ml-3 text-sm text-gray-700">
                  Audit or inspection notes (if applicable)
                </label>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Additional Notes
                </label>
                <textarea
                  {...register('additionalNotes')}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Any additional observations, concerns, or notes..."
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  /**
   * SOP Check 1 - Species Verification
   * YOUR ORIGINAL comprehensive species verification workflow preserved
   */
  const renderSOPCheck1Form = () => {
    const { fields, append, remove } = useFieldArray({
      control,
      name: "entries"
    });

    // Initialize with one empty entry for dynamic form
    React.useEffect(() => {
      if (fields.length === 0) {
        append({
          owner: '',
          species: '',
          over30Months: '',
          ztCCP1Status: '',
          ztCCP1Time: '',
          ztCCP1Initials: '',
          hotWaterTemp: '',
          hotWaterTime: '',
          acidCCP2Time: '',
          acidCCP2Initials: '',
          firstHalfWeight: '',
          secondHalfWeight: '',
          comments: ''
        });
      }
    }, [fields.length, append]);

    // Add new entry function
    const addNewEntry = () => {
      append({
        owner: '',
        species: '',
        over30Months: '',
        ztCCP1Status: '',
        ztCCP1Time: '',
        ztCCP1Initials: '',
        hotWaterTemp: '',
        hotWaterTime: '',
        acidCCP2Time: '',
        acidCCP2Initials: '',
        firstHalfWeight: '',
        secondHalfWeight: '',
        comments: ''
      });
    };

    // Remove entry function
    const removeEntry = (index: number) => {
      if (fields.length > 1) { // Keep at least one entry
        remove(index);
      }
    };

    const getSpeciesColor = (species: string) => {
      switch (species) {
        case 'swine': return 'bg-red-100 text-red-800';
        case 'buffalo': return 'bg-green-100 text-green-800';
        case 'beef': return 'bg-orange-100 text-orange-800';
        default: return 'bg-gray-100 text-gray-800';
      }
    };

    const getAgeColor = (age: string) => {
      switch (age) {
        case 'yes': return 'bg-green-100 text-green-800';
        case 'no': return 'bg-red-100 text-red-800';
        default: return 'bg-gray-100 text-gray-800';
      }
    };

    return (
      <div className="space-y-6">
        {/* Header - YOUR original styling */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-blue-800 px-6 py-4">
            <h2 className="text-xl font-bold text-white">SOP Check 1 - Species Verification</h2>
            <p className="text-blue-100 text-sm mt-1">Critical control point verification for species and age requirements</p>
          </div>

          <div className="p-6 space-y-6">
            {/* Submission Info - YOUR original metadata */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Submitted By
                </label>
                <input
                  {...register('submitterName')}
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={mode === 'view'}
                />
                {errors.submitterName && (
                  <p className="text-red-600 text-sm mt-1">{getErrorMessage(errors.submitterName)}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Submission Date
                </label>
                <input
                  {...register('submissionDate')}
                  type="date"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={mode === 'view'}
                />
                {errors.submissionDate && (
                  <p className="text-red-600 text-sm mt-1">{getErrorMessage(errors.submissionDate)}</p>
                )}
              </div>
            </div>

            {/* Dynamic Entry Controls */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-4">
                <h3 className="text-lg font-semibold text-gray-800">Species Verification Entries</h3>
                <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                  {fields.length} {fields.length === 1 ? 'Entry' : 'Entries'}
                </span>
              </div>
              <button
                type="button"
                onClick={addNewEntry}
                className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors duration-200"
                disabled={mode === 'view'}
              >
                <i className="fas fa-plus mr-2"></i>
                Add Entry
              </button>
            </div>

            {/* Species Verification Table - YOUR ORIGINAL COMPLEX TABLE (Now Dynamic) */}
            <div className="overflow-x-auto">
              <table className="min-w-full border border-gray-300">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">
                      #
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">
                      Owner
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">
                      Species
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">
                      &gt; 30 mon?
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">
                      Z T CCP1 (P/F, Time, Initials)
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">
                      Hot Water
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">
                      Acid CCP2
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">
                      Weights
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">
                      Comments
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-gray-300">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {fields.map((field, index) => (
                    <tr key={field.id} className="hover:bg-gray-50">
                      {/* Row Number */}
                      <td className="px-4 py-2 border-b border-r border-gray-300 text-center">
                        <span className="inline-flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-800 rounded-full text-sm font-semibold">
                          {index + 1}
                        </span>
                      </td>

                      {/* Owner */}
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.owner`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-blue-500 rounded"
                          placeholder="Owner name"
                          disabled={mode === 'view'}
                        />
                      </td>

                      {/* Species */}
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <select
                          {...register(`entries.${index}.species`)}
                          className={`w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-blue-500 rounded ${getSpeciesColor(watch(`entries.${index}.species`))}`}
                          disabled={mode === 'view'}
                        >
                          <option value="">--Select One--</option>
                          <option value="swine">Swine</option>
                          <option value="buffalo">Buffalo</option>
                          <option value="beef">Beef</option>
                        </select>
                      </td>

                      {/* Age Verification */}
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <select
                          {...register(`entries.${index}.over30Months`)}
                          className={`w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-blue-500 rounded ${getAgeColor(watch(`entries.${index}.over30Months`))}`}
                          disabled={mode === 'view'}
                        >
                          <option value="">--</option>
                          <option value="yes">Yes</option>
                          <option value="no">No</option>
                        </select>
                      </td>

                      {/* Z T CCP1 (Complex multi-field) */}
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <div className="space-y-1">
                          <select
                            {...register(`entries.${index}.ztCCP1Status`)}
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            disabled={mode === 'view'}
                          >
                            <option value="">P/F</option>
                            <option value="pass">P</option>
                            <option value="fail">F</option>
                          </select>
                          <input
                            {...register(`entries.${index}.ztCCP1Time`)}
                            type="text"
                            placeholder="Time:"
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            disabled={mode === 'view'}
                          />
                          <input
                            {...register(`entries.${index}.ztCCP1Initials`)}
                            type="text"
                            placeholder="Initials:"
                            maxLength={4}
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            disabled={mode === 'view'}
                          />
                        </div>
                      </td>

                      {/* Hot Water */}
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <div className="space-y-1">
                          <input
                            {...register(`entries.${index}.hotWaterTemp`)}
                            type="text"
                            placeholder="Temp°"
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            disabled={mode === 'view'}
                          />
                          <input
                            {...register(`entries.${index}.hotWaterTime`)}
                            type="text"
                            placeholder="Time:"
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            disabled={mode === 'view'}
                          />
                        </div>
                      </td>

                      {/* Acid CCP2 */}
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <div className="space-y-1">
                          <input
                            {...register(`entries.${index}.acidCCP2Time`)}
                            type="text"
                            placeholder="Time:"
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            disabled={mode === 'view'}
                          />
                          <input
                            {...register(`entries.${index}.acidCCP2Initials`)}
                            type="text"
                            placeholder="Initials:"
                            maxLength={4}
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            disabled={mode === 'view'}
                          />
                        </div>
                      </td>

                      {/* Weights */}
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <div className="space-y-1">
                          <input
                            {...register(`entries.${index}.firstHalfWeight`)}
                            type="text"
                            placeholder="1st Half"
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            disabled={mode === 'view'}
                          />
                          <input
                            {...register(`entries.${index}.secondHalfWeight`)}
                            type="text"
                            placeholder="2nd Half"
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            disabled={mode === 'view'}
                          />
                        </div>
                      </td>

                      {/* Comments */}
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <textarea
                          {...register(`entries.${index}.comments`)}
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                          rows={2}
                          placeholder="Comments..."
                          disabled={mode === 'view'}
                        />
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-2 border-b border-gray-300 text-center">
                        <div className="flex items-center justify-center space-x-2">
                          {fields.length > 1 && mode !== 'view' && (
                            <button
                              type="button"
                              onClick={() => removeEntry(index)}
                              className="inline-flex items-center justify-center w-8 h-8 bg-red-100 text-red-600 rounded-full hover:bg-red-200 transition-colors duration-200"
                              title="Remove this entry"
                            >
                              <i className="fas fa-trash text-xs"></i>
                            </button>
                          )}
                          {fields.length === 1 && (
                            <span className="inline-flex items-center justify-center w-8 h-8 bg-gray-100 text-gray-400 rounded-full" title="At least one entry required">
                              <i className="fas fa-lock text-xs"></i>
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Dynamic Form Info */}
            <div className="mt-4 p-4 bg-emerald-50 border border-green-200 rounded-lg">
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0">
                  <i className="fas fa-info-circle text-emerald-600 mt-0.5"></i>
                </div>
                <div className="flex-1">
                  <h4 className="text-green-800 font-semibold mb-1">Dynamic Entry System</h4>
                  <ul className="text-green-700 text-sm space-y-1">
                    <li>• <strong>Add entries as needed:</strong> Click "Add Entry" for each animal/batch to process</li>
                    <li>• <strong>Remove entries:</strong> Click the trash icon to remove unnecessary rows</li>
                    <li>• <strong>Minimum requirement:</strong> At least one entry must be present</li>
                    <li>• <strong>No maximum limit:</strong> Add as many entries as your operation requires</li>
                    <li>• <strong>Auto-numbering:</strong> Entries are automatically numbered for easy reference</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Quick Add Section */}
            {mode !== 'view' && (
              <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-blue-800 font-semibold mb-1">Quick Actions</h4>
                    <p className="text-blue-700 text-sm">Need to add multiple entries quickly?</p>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      type="button"
                      onClick={() => {
                        for (let i = 0; i < 5; i++) addNewEntry();
                      }}
                      className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors duration-200"
                    >
                      +5 Entries
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        for (let i = 0; i < 10; i++) addNewEntry();
                      }}
                      className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors duration-200"
                    >
                      +10 Entries
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  /**
   * Heat Pack Temperature Log
   * YOUR ORIGINAL temperature monitoring system with dynamic entries
   */
  const renderHeatPackForm = () => {
    const { fields, append, remove } = useFieldArray({
      control,
      name: "entries"
    });

    // Initialize with one empty entry for dynamic form
    React.useEffect(() => {
      if (fields.length === 0) {
        append({
          time: '',
          productType: '',
          batchNumber: '',
          targetTemp: '',
          actualTemp: '',
          heatPackTemp: '',
          packagingTemp: '',
          operatorInitials: '',
          corrective_action: '',
          notes: ''
        });
      }
    }, [fields.length, append]);

    // Add new entry function
    const addNewEntry = () => {
      append({
        time: '',
        productType: '',
        batchNumber: '',
        targetTemp: '',
        actualTemp: '',
        heatPackTemp: '',
        packagingTemp: '',
        operatorInitials: '',
        corrective_action: '',
        notes: ''
      });
    };

    // Remove entry function
    const removeEntry = (index: number) => {
      if (fields.length > 1) {
        remove(index);
      }
    };

    const getTempStatus = (target: string, actual: string) => {
      if (!target || !actual) return '';
      const targetNum = parseFloat(target);
      const actualNum = parseFloat(actual);
      const diff = Math.abs(targetNum - actualNum);

      if (diff <= 2) return 'bg-green-100 text-green-800';
      if (diff <= 5) return 'bg-yellow-100 text-yellow-800';
      return 'bg-red-100 text-red-800';
    };

    return (
      <div className="space-y-6">
        {/* Header - YOUR original styling */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-red-600 to-red-800 px-6 py-4">
            <h2 className="text-xl font-bold text-white">Heat Pack Temperature Log</h2>
            <p className="text-red-100 text-sm mt-1">Temperature monitoring for heat treatment and packaging processes</p>
          </div>

          <div className="p-6 space-y-6">
            {/* Submission Info - YOUR original metadata */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Submitted By
                </label>
                <input
                  {...register('submitterName')}
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                  disabled={mode === 'view'}
                />
                {errors.submitterName && (
                  <p className="text-red-600 text-sm mt-1">{getErrorMessage(errors.submitterName)}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Submission Date
                </label>
                <input
                  {...register('submissionDate')}
                  type="date"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                  disabled={mode === 'view'}
                />
                {errors.submissionDate && (
                  <p className="text-red-600 text-sm mt-1">{getErrorMessage(errors.submissionDate)}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Shift
                </label>
                <select
                  {...register('shift')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                  disabled={mode === 'view'}
                >
                  <option value="">Select shift</option>
                  <option value="day">Day</option>
                  <option value="night">Night</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Supervisor
                </label>
                <input
                  {...register('supervisor')}
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="Supervisor name"
                  disabled={mode === 'view'}
                />
              </div>
            </div>

            {/* Dynamic Entry Controls */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-4">
                <h3 className="text-lg font-semibold text-gray-800">Temperature Log Entries</h3>
                <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium">
                  {fields.length} {fields.length === 1 ? 'Entry' : 'Entries'}
                </span>
              </div>
              <button
                type="button"
                onClick={addNewEntry}
                className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors duration-200"
                disabled={mode === 'view'}
              >
                <i className="fas fa-plus mr-2"></i>
                Add Entry
              </button>
            </div>

            {/* Temperature Log Table - YOUR ORIGINAL COMPLEX TABLE (Now Dynamic) */}
            <div className="overflow-x-auto">
              <table className="min-w-full border border-gray-300">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">#</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Time</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Product Type</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Batch #</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Target Temp</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Actual Temp</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Heat Pack Temp</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Packaging Temp</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Operator</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Corrective Action</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Notes</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-gray-300">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {fields.map((field, index) => (
                    <tr key={field.id} className="hover:bg-gray-50">
                      {/* Row Number */}
                      <td className="px-4 py-2 border-b border-r border-gray-300 text-center">
                        <span className="inline-flex items-center justify-center w-8 h-8 bg-red-100 text-red-800 rounded-full text-sm font-semibold">
                          {index + 1}
                        </span>
                      </td>

                      {/* Time */}
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.time`)}
                          type="time"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-red-500 rounded"
                          disabled={mode === 'view'}
                        />
                      </td>

                      {/* Product Type */}
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.productType`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-red-500 rounded"
                          placeholder="Product"
                          disabled={mode === 'view'}
                        />
                      </td>

                      {/* Batch Number */}
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.batchNumber`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-red-500 rounded"
                          placeholder="Batch #"
                          disabled={mode === 'view'}
                        />
                      </td>

                      {/* Target Temperature */}
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.targetTemp`)}
                          type="number"
                          step="0.1"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-red-500 rounded"
                          placeholder="°F"
                          disabled={mode === 'view'}
                        />
                      </td>

                      {/* Actual Temperature */}
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.actualTemp`)}
                          type="number"
                          step="0.1"
                          className={`w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-red-500 rounded ${getTempStatus(watch(`entries.${index}.targetTemp`), watch(`entries.${index}.actualTemp`))}`}
                          placeholder="°F"
                          disabled={mode === 'view'}
                        />
                      </td>

                      {/* Heat Pack Temperature */}
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.heatPackTemp`)}
                          type="number"
                          step="0.1"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-red-500 rounded"
                          placeholder="°F"
                          disabled={mode === 'view'}
                        />
                      </td>

                      {/* Packaging Temperature */}
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.packagingTemp`)}
                          type="number"
                          step="0.1"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-red-500 rounded"
                          placeholder="°F"
                          disabled={mode === 'view'}
                        />
                      </td>

                      {/* Operator Initials */}
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.operatorInitials`)}
                          type="text"
                          maxLength={5}
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-red-500 rounded"
                          placeholder="Initials"
                          disabled={mode === 'view'}
                        />
                      </td>

                      {/* Corrective Action */}
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <textarea
                          {...register(`entries.${index}.corrective_action`)}
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-red-500 rounded"
                          rows={2}
                          placeholder="Action taken..."
                          disabled={mode === 'view'}
                        />
                      </td>

                      {/* Notes */}
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <textarea
                          {...register(`entries.${index}.notes`)}
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-red-500 rounded"
                          rows={2}
                          placeholder="Notes..."
                          disabled={mode === 'view'}
                        />
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-2 border-b border-gray-300 text-center">
                        <div className="flex items-center justify-center space-x-2">
                          {fields.length > 1 && mode !== 'view' && (
                            <button
                              type="button"
                              onClick={() => removeEntry(index)}
                              className="inline-flex items-center justify-center w-8 h-8 bg-red-100 text-red-600 rounded-full hover:bg-red-200 transition-colors duration-200"
                              title="Remove this entry"
                            >
                              <i className="fas fa-trash text-xs"></i>
                            </button>
                          )}
                          {fields.length === 1 && (
                            <span className="inline-flex items-center justify-center w-8 h-8 bg-gray-100 text-gray-400 rounded-full" title="At least one entry required">
                              <i className="fas fa-lock text-xs"></i>
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Quick Add Section */}
            {mode !== 'view' && (
              <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-blue-800 font-semibold mb-1">Quick Actions</h4>
                    <p className="text-blue-700 text-sm">Need to add multiple temperature readings quickly?</p>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      type="button"
                      onClick={() => {
                        for (let i = 0; i < 5; i++) addNewEntry();
                      }}
                      className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors duration-200"
                    >
                      +5 Entries
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        for (let i = 0; i < 10; i++) addNewEntry();
                      }}
                      className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors duration-200"
                    >
                      +10 Entries
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  /**
   * Cooler Temperature Monitoring
   * YOUR ORIGINAL continuous monitoring system with dynamic entries
   */
  const renderCoolerTemperatureForm = () => {
    const { fields, append, remove } = useFieldArray({
      control,
      name: "readings"
    });

    // Initialize with one empty reading for dynamic form
    React.useEffect(() => {
      if (fields.length === 0) {
        append({
          time: '',
          coolerLocation: '',
          targetTemp: '',
          actualTemp: '',
          humidity: '',
          alarmStatus: '',
          operatorInitials: '',
          corrective_action: '',
          notes: ''
        });
      }
    }, [fields.length, append]);

    const addNewReading = () => {
      append({
        time: '',
        coolerLocation: '',
        targetTemp: '',
        actualTemp: '',
        humidity: '',
        alarmStatus: '',
        operatorInitials: '',
        corrective_action: '',
        notes: ''
      });
    };

    const removeReading = (index: number) => {
      if (fields.length > 1) {
        remove(index);
      }
    };

    return (
      <div className="space-y-6">
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-green-600 to-green-800 px-6 py-4">
            <h2 className="text-xl font-bold text-white">Cooler Temperature Monitoring</h2>
            <p className="text-green-100 text-sm mt-1">Continuous temperature monitoring for storage coolers</p>
          </div>

          <div className="p-6 space-y-6">
            {/* Submission Info */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Submitted By</label>
                <input
                  {...register('submitterName')}
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  disabled={mode === 'view'}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Submission Date</label>
                <input
                  {...register('submissionDate')}
                  type="date"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  disabled={mode === 'view'}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Facility</label>
                <input
                  {...register('facility')}
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Facility name"
                  disabled={mode === 'view'}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Weather Conditions</label>
                <input
                  {...register('weatherConditions')}
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Weather conditions"
                  disabled={mode === 'view'}
                />
              </div>
            </div>

            {/* Dynamic Entry Controls */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-4">
                <h3 className="text-lg font-semibold text-gray-800">Temperature Readings</h3>
                <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                  {fields.length} {fields.length === 1 ? 'Reading' : 'Readings'}
                </span>
              </div>
              <button
                type="button"
                onClick={addNewReading}
                className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors duration-200"
                disabled={mode === 'view'}
              >
                <i className="fas fa-plus mr-2"></i>Add Reading
              </button>
            </div>

            {/* Temperature Readings Table */}
            <div className="overflow-x-auto">
              <table className="min-w-full border border-gray-300">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">#</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Time</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Location</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Target Temp</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Actual Temp</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Humidity</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Alarm Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Operator</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Corrective Action</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Notes</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-gray-300">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {fields.map((field, index) => (
                    <tr key={field.id} className="hover:bg-gray-50">
                      <td className="px-4 py-2 border-b border-r border-gray-300 text-center">
                        <span className="inline-flex items-center justify-center w-8 h-8 bg-green-100 text-green-800 rounded-full text-sm font-semibold">
                          {index + 1}
                        </span>
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`readings.${index}.time`)}
                          type="time"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded"
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <select
                          {...register(`readings.${index}.coolerLocation`)}
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded"
                          disabled={mode === 'view'}
                        >
                          <option value="">Select location</option>
                          <option value="main-cooler">Main Cooler</option>
                          <option value="secondary-cooler">Secondary Cooler</option>
                          <option value="aging-room">Aging Room</option>
                        </select>
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`readings.${index}.targetTemp`)}
                          type="number"
                          step="0.1"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded"
                          placeholder="°F"
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`readings.${index}.actualTemp`)}
                          type="number"
                          step="0.1"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded"
                          placeholder="°F"
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`readings.${index}.humidity`)}
                          type="number"
                          step="0.1"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded"
                          placeholder="%"
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <select
                          {...register(`readings.${index}.alarmStatus`)}
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded"
                          disabled={mode === 'view'}
                        >
                          <option value="">Status</option>
                          <option value="normal">Normal</option>
                          <option value="warning">Warning</option>
                          <option value="critical">Critical</option>
                        </select>
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`readings.${index}.operatorInitials`)}
                          type="text"
                          maxLength={5}
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded"
                          placeholder="Initials"
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <textarea
                          {...register(`readings.${index}.corrective_action`)}
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded"
                          rows={2}
                          placeholder="Action taken..."
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <textarea
                          {...register(`readings.${index}.notes`)}
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded"
                          rows={2}
                          placeholder="Notes..."
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-gray-300 text-center">
                        <div className="flex items-center justify-center space-x-2">
                          {fields.length > 1 && mode !== 'view' && (
                            <button
                              type="button"
                              onClick={() => removeReading(index)}
                              className="inline-flex items-center justify-center w-8 h-8 bg-red-100 text-red-600 rounded-full hover:bg-red-200 transition-colors duration-200"
                              title="Remove this reading"
                            >
                              <i className="fas fa-trash text-xs"></i>
                            </button>
                          )}
                          {fields.length === 1 && (
                            <span className="inline-flex items-center justify-center w-8 h-8 bg-gray-100 text-gray-400 rounded-full" title="At least one reading required">
                              <i className="fas fa-lock text-xs"></i>
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  };

  /**
   * Product Receiving Temperature Log
   * YOUR ORIGINAL receiving workflow with dynamic entries
   */
  const renderProductReceivingForm = () => {
    const { fields, append, remove } = useFieldArray({
      control,
      name: "entries"
    });

    // Initialize with one empty entry for dynamic form
    React.useEffect(() => {
      if (fields.length === 0) {
        append({
          time: '',
          supplier: '',
          productType: '',
          lotNumber: '',
          vehicleTemp: '',
          productTemp: '',
          targetTemp: '',
          acceptReject: '',
          receivedBy: '',
          corrective_action: '',
          notes: ''
        });
      }
    }, [fields.length, append]);

    const addNewEntry = () => {
      append({
        time: '',
        supplier: '',
        productType: '',
        lotNumber: '',
        vehicleTemp: '',
        productTemp: '',
        targetTemp: '',
        acceptReject: '',
        receivedBy: '',
        corrective_action: '',
        notes: ''
      });
    };

    const removeEntry = (index: number) => {
      if (fields.length > 1) {
        remove(index);
      }
    };

    const getAcceptanceColor = (status: string) => {
      switch (status) {
        case 'accept': return 'bg-green-100 text-green-800';
        case 'reject': return 'bg-red-100 text-red-800';
        default: return 'bg-gray-100 text-gray-800';
      }
    };

    return (
      <div className="space-y-6">
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-purple-600 to-purple-800 px-6 py-4">
            <h2 className="text-xl font-bold text-white">Product Receiving Temperature Log</h2>
            <p className="text-purple-100 text-sm mt-1">Temperature verification for incoming products</p>
          </div>

          <div className="p-6 space-y-6">
            {/* Submission Info */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Submitted By</label>
                <input
                  {...register('submitterName')}
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  disabled={mode === 'view'}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Submission Date</label>
                <input
                  {...register('submissionDate')}
                  type="date"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  disabled={mode === 'view'}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Receiving Dock</label>
                <select
                  {...register('receivingDock')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  disabled={mode === 'view'}
                >
                  <option value="">Select dock</option>
                  <option value="dock-1">Dock 1</option>
                  <option value="dock-2">Dock 2</option>
                  <option value="dock-3">Dock 3</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Ambient Temperature</label>
                <input
                  {...register('ambientTemp')}
                  type="number"
                  step="0.1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="°F"
                  disabled={mode === 'view'}
                />
              </div>
            </div>

            {/* Dynamic Entry Controls */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-4">
                <h3 className="text-lg font-semibold text-gray-800">Receiving Entries</h3>
                <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-medium">
                  {fields.length} {fields.length === 1 ? 'Entry' : 'Entries'}
                </span>
              </div>
              <button
                type="button"
                onClick={addNewEntry}
                className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors duration-200"
                disabled={mode === 'view'}
              >
                <i className="fas fa-plus mr-2"></i>Add Entry
              </button>
            </div>

            {/* Product Receiving Table */}
            <div className="overflow-x-auto">
              <table className="min-w-full border border-gray-300">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">#</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Time</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Supplier</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Product Type</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Lot Number</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Vehicle Temp</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Product Temp</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Target Temp</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Accept/Reject</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Received By</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Corrective Action</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Notes</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-gray-300">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {fields.map((field, index) => (
                    <tr key={field.id} className="hover:bg-gray-50">
                      <td className="px-4 py-2 border-b border-r border-gray-300 text-center">
                        <span className="inline-flex items-center justify-center w-8 h-8 bg-purple-100 text-purple-800 rounded-full text-sm font-semibold">
                          {index + 1}
                        </span>
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.time`)}
                          type="time"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-purple-500 rounded"
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.supplier`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-purple-500 rounded"
                          placeholder="Supplier name"
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <select
                          {...register(`entries.${index}.productType`)}
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-purple-500 rounded"
                          disabled={mode === 'view'}
                        >
                          <option value="">Select type</option>
                          <option value="beef">Beef</option>
                          <option value="pork">Pork</option>
                          <option value="lamb">Lamb</option>
                          <option value="goat">Goat</option>
                          <option value="poultry">Poultry</option>
                        </select>
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.lotNumber`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-purple-500 rounded"
                          placeholder="Lot #"
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.vehicleTemp`)}
                          type="number"
                          step="0.1"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-purple-500 rounded"
                          placeholder="°F"
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.productTemp`)}
                          type="number"
                          step="0.1"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-purple-500 rounded"
                          placeholder="°F"
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.targetTemp`)}
                          type="number"
                          step="0.1"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-purple-500 rounded"
                          placeholder="°F"
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <select
                          {...register(`entries.${index}.acceptReject`)}
                          className={`w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-purple-500 rounded ${getAcceptanceColor(watch(`entries.${index}.acceptReject`))}`}
                          disabled={mode === 'view'}
                        >
                          <option value="">Select</option>
                          <option value="accept">Accept</option>
                          <option value="reject">Reject</option>
                        </select>
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.receivedBy`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-purple-500 rounded"
                          placeholder="Initials"
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <textarea
                          {...register(`entries.${index}.corrective_action`)}
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-purple-500 rounded"
                          rows={2}
                          placeholder="Action taken..."
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <textarea
                          {...register(`entries.${index}.notes`)}
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-purple-500 rounded"
                          rows={2}
                          placeholder="Notes..."
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-gray-300 text-center">
                        <div className="flex items-center justify-center space-x-2">
                          {fields.length > 1 && mode !== 'view' && (
                            <button
                              type="button"
                              onClick={() => removeEntry(index)}
                              className="inline-flex items-center justify-center w-8 h-8 bg-red-100 text-red-600 rounded-full hover:bg-red-200 transition-colors duration-200"
                              title="Remove this entry"
                            >
                              <i className="fas fa-trash text-xs"></i>
                            </button>
                          )}
                          {fields.length === 1 && (
                            <span className="inline-flex items-center justify-center w-8 h-8 bg-gray-100 text-gray-400 rounded-full" title="At least one entry required">
                              <i className="fas fa-lock text-xs"></i>
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  };

  /**
   * Weight Formulation Record
   * YOUR ORIGINAL recipe and batch tracking system with dynamic entries
   */
  const renderWeightFormulationForm = () => {
    const { fields, append, remove } = useFieldArray({
      control,
      name: "entries"
    });

    // Initialize with one empty entry for dynamic form
    React.useEffect(() => {
      if (fields.length === 0) {
        append({
          date: '',
          bellyWeight: '',
          cureWeight: '',
          lotNumber: '',
          monitorInitials: '',
          deviationCorrectiveAction: '',
          verificationInitials: ''
        });
      }
    }, [fields.length, append]);

    const addNewEntry = () => {
      append({
        date: '',
        bellyWeight: '',
        cureWeight: '',
        lotNumber: '',
        monitorInitials: '',
        deviationCorrectiveAction: '',
        verificationInitials: ''
      });
    };

    const removeEntry = (index: number) => {
      if (fields.length > 1) {
        remove(index);
      }
    };

    const getWeightVariance = (belly: string, cure: string) => {
      if (!belly || !cure) return '';
      const bellyNum = parseFloat(belly);
      const cureNum = parseFloat(cure);
      const variance = ((cureNum - bellyNum) / bellyNum * 100);

      if (Math.abs(variance) <= 2) return 'bg-green-100 text-green-800';
      if (Math.abs(variance) <= 5) return 'bg-yellow-100 text-yellow-800';
      return 'bg-red-100 text-red-800';
    };

    return (
      <div className="space-y-6">
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-orange-600 to-orange-800 px-6 py-4">
            <h2 className="text-xl font-bold text-white">Weight Formulation Record</h2>
            <p className="text-orange-100 text-sm mt-1">Weight and formulation tracking for processed products</p>
          </div>

          <div className="p-6 space-y-6">
            {/* Submission Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Submitted By</label>
                <input
                  {...register('submitterName')}
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
                  disabled={mode === 'view'}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Submission Date</label>
                <input
                  {...register('submissionDate')}
                  type="date"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
                  disabled={mode === 'view'}
                />
              </div>
            </div>

            {/* Dynamic Entry Controls */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-4">
                <h3 className="text-lg font-semibold text-gray-800">Weight Formulation Entries</h3>
                <span className="px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-sm font-medium">
                  {fields.length} {fields.length === 1 ? 'Entry' : 'Entries'}
                </span>
              </div>
              <button
                type="button"
                onClick={addNewEntry}
                className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors duration-200"
                disabled={mode === 'view'}
              >
                <i className="fas fa-plus mr-2"></i>Add Entry
              </button>
            </div>

            {/* Weight Formulation Table */}
            <div className="overflow-x-auto">
              <table className="min-w-full border border-gray-300">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">#</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Date</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Belly Weight (lbs)</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Cure Weight (lbs)</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Lot Number</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Monitor Initials</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Deviation/Corrective Action</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300">Verification Initials</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-gray-300">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {fields.map((field, index) => (
                    <tr key={field.id} className="hover:bg-gray-50">
                      <td className="px-4 py-2 border-b border-r border-gray-300 text-center">
                        <span className="inline-flex items-center justify-center w-8 h-8 bg-orange-100 text-orange-800 rounded-full text-sm font-semibold">
                          {index + 1}
                        </span>
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.date`)}
                          type="date"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-orange-500 rounded"
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.bellyWeight`)}
                          type="number"
                          step="0.01"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-orange-500 rounded"
                          placeholder="0.00"
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.cureWeight`)}
                          type="number"
                          step="0.01"
                          className={`w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-orange-500 rounded ${getWeightVariance(watch(`entries.${index}.bellyWeight`), watch(`entries.${index}.cureWeight`))}`}
                          placeholder="0.00"
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.lotNumber`)}
                          type="text"
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-orange-500 rounded"
                          placeholder="Lot #"
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.monitorInitials`)}
                          type="text"
                          maxLength={5}
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-orange-500 rounded"
                          placeholder="Initials"
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <textarea
                          {...register(`entries.${index}.deviationCorrectiveAction`)}
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-orange-500 rounded"
                          rows={2}
                          placeholder="Deviation/Action..."
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-r border-gray-300">
                        <input
                          {...register(`entries.${index}.verificationInitials`)}
                          type="text"
                          maxLength={5}
                          className="w-full px-2 py-1 text-sm border-0 focus:outline-none focus:ring-1 focus:ring-orange-500 rounded"
                          placeholder="Initials"
                          disabled={mode === 'view'}
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-gray-300 text-center">
                        <div className="flex items-center justify-center space-x-2">
                          {fields.length > 1 && mode !== 'view' && (
                            <button
                              type="button"
                              onClick={() => removeEntry(index)}
                              className="inline-flex items-center justify-center w-8 h-8 bg-red-100 text-red-600 rounded-full hover:bg-red-200 transition-colors duration-200"
                              title="Remove this entry"
                            >
                              <i className="fas fa-trash text-xs"></i>
                            </button>
                          )}
                          {fields.length === 1 && (
                            <span className="inline-flex items-center justify-center w-8 h-8 bg-gray-100 text-gray-400 rounded-full" title="At least one entry required">
                              <i className="fas fa-lock text-xs"></i>
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Weight Variance Legend */}
            <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <h4 className="text-gray-800 font-semibold mb-2">Weight Variance Indicators</h4>
              <div className="flex flex-wrap gap-4 text-sm">
                <div className="flex items-center">
                  <span className="w-4 h-4 bg-green-100 border border-green-300 rounded mr-2"></span>
                  <span className="text-gray-700">≤2% variance (Acceptable)</span>
                </div>
                <div className="flex items-center">
                  <span className="w-4 h-4 bg-yellow-100 border border-yellow-300 rounded mr-2"></span>
                  <span className="text-gray-700">2-5% variance (Monitor)</span>
                </div>
                <div className="flex items-center">
                  <span className="w-4 h-4 bg-red-100 border border-red-300 rounded mr-2"></span>
                  <span className="text-gray-700">&gt;5% variance (Action Required)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  /**
   * HACCP Process Verification Form
   * Critical control point verification and monitoring system
   */
  const renderHACCPProcessForm = () => {
    const { fields, append, remove } = useFieldArray({
      control,
      name: "entries"
    });

    // Initialize with one empty entry for dynamic form
    React.useEffect(() => {
      if (fields.length === 0) {
        append({
          time: '',
          processStep: '',
          productType: '',
          batchNumber: '',
          criticalLimit: '',
          actualValue: '',
          monitoringMethod: '',
          temperature: '',
          withinLimits: '',
          operatorInitials: '',
          corrective_action: '',
          notes: ''
        });
      }
    }, [fields.length, append]);

    return (
      <div className="space-y-6">
        {/* Header */}
        <FormHeader formType="haccp-process-verification-log">
          <div className="flex items-center space-x-3">
            <i className="fas fa-shield-alt text-orange-600"></i>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">HACCP Process Verification Log</h2>
              <p className="text-gray-600">Critical Control Point Monitoring and Verification</p>
            </div>
          </div>
        </FormHeader>

        {/* Form Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <StyledInput
            formType="haccp-process-verification-log"
            label="QA Inspector"
            required
            {...register('submitterName')}
            error={errors.submitterName?.message}
          />
          <StyledInput
            formType="haccp-process-verification-log"
            label="Inspection Date"
            type="date"
            required
            {...register('submissionDate')}
            error={errors.submissionDate?.message}
          />
          <StyledInput
            formType="haccp-process-verification-log"
            label="Process Type"
            {...register('processType')}
            placeholder="e.g., RTE Fully Cooked NSS"
          />
          <StyledInput
            formType="haccp-process-verification-log"
            label="Product Name"
            {...register('productName')}
            placeholder="e.g., Hickory Smoked Ham"
          />
          <StyledInput
            formType="haccp-process-verification-log"
            label="Shift"
            {...register('shift')}
            placeholder="e.g., Day Shift"
          />
          <StyledInput
            formType="haccp-process-verification-log"
            label="Supervisor"
            {...register('supervisor')}
            placeholder="Supervisor name"
          />
        </div>

        {/* Dynamic Entries Table */}
        <div className="bg-white rounded-lg border border-orange-200">
          <div className="px-6 py-4 border-b border-orange-200 bg-gradient-to-r from-orange-50 to-amber-50">
            <h3 className="text-lg font-semibold text-orange-800 flex items-center">
              <i className="fas fa-clipboard-check mr-2"></i>
              Critical Control Point Verification Entries
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-orange-50">
                <tr>
                  <th className="px-3 py-3 text-left text-xs font-medium text-orange-700 uppercase tracking-wider">Time</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-orange-700 uppercase tracking-wider">Process Step</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-orange-700 uppercase tracking-wider">Product Type</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-orange-700 uppercase tracking-wider">Batch #</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-orange-700 uppercase tracking-wider">Critical Limit</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-orange-700 uppercase tracking-wider">Actual Value</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-orange-700 uppercase tracking-wider">Monitoring Method</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-orange-700 uppercase tracking-wider">Temp (°F)</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-orange-700 uppercase tracking-wider">Within Limits</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-orange-700 uppercase tracking-wider">Operator</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-orange-700 uppercase tracking-wider">Corrective Action</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-orange-700 uppercase tracking-wider">Notes</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-orange-700 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {fields.map((field, index) => (
                  <tr key={field.id} className="hover:bg-orange-50">
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="time"
                        {...register(`entries.${index}.time`)}
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-orange-500 focus:border-orange-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.processStep`)}
                        placeholder="e.g., Cooking"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-orange-500 focus:border-orange-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.productType`)}
                        placeholder="Product type"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-orange-500 focus:border-orange-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.batchNumber`)}
                        placeholder="Batch #"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-orange-500 focus:border-orange-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.criticalLimit`)}
                        placeholder="e.g., ≥160°F"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-orange-500 focus:border-orange-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.actualValue`)}
                        placeholder="Actual value"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-orange-500 focus:border-orange-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.monitoringMethod`)}
                        placeholder="e.g., Thermometer"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-orange-500 focus:border-orange-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.temperature`)}
                        placeholder="Temp"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-orange-500 focus:border-orange-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <select
                        {...register(`entries.${index}.withinLimits`)}
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-orange-500 focus:border-orange-500 text-sm"
                      >
                        <option value="">Select</option>
                        <option value="yes">Yes</option>
                        <option value="no">No</option>
                      </select>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.operatorInitials`)}
                        placeholder="Initials"
                        maxLength={5}
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-orange-500 focus:border-orange-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.corrective_action`)}
                        placeholder="Action taken"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-orange-500 focus:border-orange-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.notes`)}
                        placeholder="Notes"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-orange-500 focus:border-orange-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        className="text-red-600 hover:text-red-800 disabled:opacity-50"
                        disabled={fields.length <= 1}
                        title="Remove entry"
                      >
                        <i className="fas fa-trash text-sm"></i>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add Entry Button */}
          <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
            <button
              type="button"
              onClick={() => append({
                time: '',
                processStep: '',
                productType: '',
                batchNumber: '',
                criticalLimit: '',
                actualValue: '',
                monitoringMethod: '',
                temperature: '',
                withinLimits: '',
                operatorInitials: '',
                corrective_action: '',
                notes: ''
              })}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-orange-600 hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
            >
              <i className="fas fa-plus mr-2"></i>
              Add Verification Entry
            </button>
          </div>
        </div>
      </div>
    );
  };

  /**
   * HACCP Fully Cooked NSS Form
   * Ready-To-Eat Fully Cooked Not Shelf Stable Product Classification
   */
  const renderHACCPFullyCookedForm = () => {
    const { fields, append, remove } = useFieldArray({
      control,
      name: "entries"
    });

    // Initialize with one empty entry for dynamic form
    React.useEffect(() => {
      if (fields.length === 0) {
        append({
          productName: '',
          processType: '',
          usdaCategory: '',
          cookingTemp: '',
          cookingTime: '',
          coolingMethod: '',
          monitoringFrequency: '',
          operatorInitials: '',
          verificationDate: '',
          corrective_action: '',
          notes: ''
        });
      }
    }, [fields.length, append]);

    return (
      <div className="space-y-6">
        {/* Header */}
        <FormHeader formType="haccp-fully-cooked-nss">
          <div className="flex items-center space-x-3">
            <i className="fas fa-fire text-teal-600"></i>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">HACCP Fully Cooked NSS</h2>
              <p className="text-gray-600">Ready-To-Eat Fully Cooked Not Shelf Stable Product Classification</p>
            </div>
          </div>
        </FormHeader>

        {/* Form Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <StyledInput
            formType="haccp-fully-cooked-nss"
            label="QA Inspector"
            required
            {...register('submitterName')}
            error={errors.submitterName?.message}
          />
          <StyledInput
            formType="haccp-fully-cooked-nss"
            label="Inspection Date"
            type="date"
            required
            {...register('submissionDate')}
            error={errors.submissionDate?.message}
          />
          <StyledInput
            formType="haccp-fully-cooked-nss"
            label="Facility Name"
            {...register('facilityName')}
            placeholder="Facility name"
          />
          <StyledInput
            formType="haccp-fully-cooked-nss"
            label="Product Line"
            {...register('productLine')}
            placeholder="Product line"
          />
          <StyledInput
            formType="haccp-fully-cooked-nss"
            label="Shift"
            {...register('shift')}
            placeholder="e.g., Day Shift"
          />
          <StyledInput
            formType="haccp-fully-cooked-nss"
            label="Supervisor"
            {...register('supervisor')}
            placeholder="Supervisor name"
          />
        </div>

        {/* Dynamic Entries Table */}
        <div className="bg-white rounded-lg border border-teal-200">
          <div className="px-6 py-4 border-b border-teal-200 bg-gradient-to-r from-teal-50 to-cyan-50">
            <h3 className="text-lg font-semibold text-teal-800 flex items-center">
              <i className="fas fa-fire mr-2"></i>
              Fully Cooked Product Classification Entries
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-teal-50">
                <tr>
                  <th className="px-3 py-3 text-left text-xs font-medium text-teal-700 uppercase tracking-wider">Product Name</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-teal-700 uppercase tracking-wider">Process Type</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-teal-700 uppercase tracking-wider">USDA Category</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-teal-700 uppercase tracking-wider">Cooking Temp (°F)</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-teal-700 uppercase tracking-wider">Cooking Time</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-teal-700 uppercase tracking-wider">Cooling Method</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-teal-700 uppercase tracking-wider">Monitoring Freq</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-teal-700 uppercase tracking-wider">Operator</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-teal-700 uppercase tracking-wider">Verification Date</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-teal-700 uppercase tracking-wider">Corrective Action</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-teal-700 uppercase tracking-wider">Notes</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-teal-700 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {fields.map((field, index) => (
                  <tr key={field.id} className="hover:bg-teal-50">
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.productName`)}
                        placeholder="Product name"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-teal-500 focus:border-teal-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <select
                        {...register(`entries.${index}.processType`)}
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-teal-500 focus:border-teal-500 text-sm"
                      >
                        <option value="">Select</option>
                        <option value="rte-fully-cooked-nss">RTE - Fully Cooked, NSS</option>
                        <option value="rte-heat-treated-ss">RTE - Heat Treated, SS</option>
                        <option value="heat-treated-nfc">Heat Treated, NFC</option>
                      </select>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <select
                        {...register(`entries.${index}.usdaCategory`)}
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-teal-500 focus:border-teal-500 text-sm"
                      >
                        <option value="">Select</option>
                        <option value="cat1-rte-nss">Category 1 - RTE, NSS</option>
                        <option value="cat2-rte-ss">Category 2 - RTE, SS</option>
                        <option value="cat3-nrte">Category 3 - NRTE</option>
                      </select>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.cookingTemp`)}
                        placeholder="°F"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-teal-500 focus:border-teal-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.cookingTime`)}
                        placeholder="Minutes"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-teal-500 focus:border-teal-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.coolingMethod`)}
                        placeholder="Method"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-teal-500 focus:border-teal-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.monitoringFrequency`)}
                        placeholder="Frequency"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-teal-500 focus:border-teal-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.operatorInitials`)}
                        placeholder="Initials"
                        maxLength={5}
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-teal-500 focus:border-teal-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="date"
                        {...register(`entries.${index}.verificationDate`)}
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-teal-500 focus:border-teal-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.corrective_action`)}
                        placeholder="Action taken"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-teal-500 focus:border-teal-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.notes`)}
                        placeholder="Notes"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-teal-500 focus:border-teal-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        className="text-red-600 hover:text-red-800 disabled:opacity-50"
                        disabled={fields.length <= 1}
                        title="Remove entry"
                      >
                        <i className="fas fa-trash text-sm"></i>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add Entry Button */}
          <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
            <button
              type="button"
              onClick={() => append({
                productName: '',
                processType: '',
                usdaCategory: '',
                cookingTemp: '',
                cookingTime: '',
                coolingMethod: '',
                monitoringFrequency: '',
                operatorInitials: '',
                verificationDate: '',
                corrective_action: '',
                notes: ''
              })}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
            >
              <i className="fas fa-plus mr-2"></i>
              Add Classification Entry
            </button>
          </div>
        </div>
      </div>
    );
  };

  /**
   * HACCP Heat Treated NFC Form
   * Heat Treated Not Fully Cooked Product Classification
   */
  const renderHACCPHeatTreatedForm = () => {
    const { fields, append, remove } = useFieldArray({
      control,
      name: "entries"
    });

    // Initialize with one empty entry for dynamic form
    React.useEffect(() => {
      if (fields.length === 0) {
        append({
          productName: '',
          processType: '',
          heatTreatmentMethod: '',
          targetInternalTemp: '',
          actualTemp: '',
          treatmentTime: '',
          smokingTemp: '',
          curingTime: '',
          operatorInitials: '',
          verificationDate: '',
          corrective_action: '',
          notes: ''
        });
      }
    }, [fields.length, append]);

    return (
      <div className="space-y-6">
        {/* Header */}
        <FormHeader formType="haccp-heat-treated-nfc">
          <div className="flex items-center space-x-3">
            <i className="fas fa-temperature-high text-indigo-600"></i>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">HACCP Heat Treated NFC</h2>
              <p className="text-gray-600">Heat Treated Not Fully Cooked Product Classification</p>
            </div>
          </div>
        </FormHeader>

        {/* Form Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <StyledInput
            formType="haccp-heat-treated-nfc"
            label="QA Inspector"
            required
            {...register('submitterName')}
            error={errors.submitterName?.message}
          />
          <StyledInput
            formType="haccp-heat-treated-nfc"
            label="Inspection Date"
            type="date"
            required
            {...register('submissionDate')}
            error={errors.submissionDate?.message}
          />
          <StyledInput
            formType="haccp-heat-treated-nfc"
            label="Facility Name"
            {...register('facilityName')}
            placeholder="Facility name"
          />
          <StyledInput
            formType="haccp-heat-treated-nfc"
            label="Product Line"
            {...register('productLine')}
            placeholder="Product line"
          />
          <StyledInput
            formType="haccp-heat-treated-nfc"
            label="Shift"
            {...register('shift')}
            placeholder="e.g., Day Shift"
          />
          <StyledInput
            formType="haccp-heat-treated-nfc"
            label="Supervisor"
            {...register('supervisor')}
            placeholder="Supervisor name"
          />
        </div>

        {/* Dynamic Entries Table */}
        <div className="bg-white rounded-lg border border-indigo-200">
          <div className="px-6 py-4 border-b border-indigo-200 bg-gradient-to-r from-indigo-50 to-purple-50">
            <h3 className="text-lg font-semibold text-indigo-800 flex items-center">
              <i className="fas fa-temperature-high mr-2"></i>
              Heat Treated Product Classification Entries
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-indigo-50">
                <tr>
                  <th className="px-3 py-3 text-left text-xs font-medium text-indigo-700 uppercase tracking-wider">Product Name</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-indigo-700 uppercase tracking-wider">Process Type</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-indigo-700 uppercase tracking-wider">Heat Treatment</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-indigo-700 uppercase tracking-wider">Target Temp (°F)</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-indigo-700 uppercase tracking-wider">Actual Temp (°F)</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-indigo-700 uppercase tracking-wider">Treatment Time</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-indigo-700 uppercase tracking-wider">Smoking Temp (°F)</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-indigo-700 uppercase tracking-wider">Curing Time</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-indigo-700 uppercase tracking-wider">Operator</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-indigo-700 uppercase tracking-wider">Verification Date</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-indigo-700 uppercase tracking-wider">Corrective Action</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-indigo-700 uppercase tracking-wider">Notes</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-indigo-700 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {fields.map((field, index) => (
                  <tr key={field.id} className="hover:bg-indigo-50">
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.productName`)}
                        placeholder="Product name"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <select
                        {...register(`entries.${index}.processType`)}
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                      >
                        <option value="">Select</option>
                        <option value="ht-nfc-nss-bacon">HT, NFC, NSS - Bacon</option>
                        <option value="ht-nfc-nss-ham">HT, NFC, NSS - Ham</option>
                        <option value="ht-nfc-nss-sausage">HT, NFC, NSS - Sausage</option>
                      </select>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <select
                        {...register(`entries.${index}.heatTreatmentMethod`)}
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                      >
                        <option value="">Select</option>
                        <option value="smoking">Smoking</option>
                        <option value="cooking">Cooking</option>
                        <option value="curing">Curing</option>
                        <option value="combination">Combination</option>
                      </select>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.targetInternalTemp`)}
                        placeholder="°F"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.actualTemp`)}
                        placeholder="°F"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.treatmentTime`)}
                        placeholder="Minutes"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.smokingTemp`)}
                        placeholder="°F"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.curingTime`)}
                        placeholder="Hours"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.operatorInitials`)}
                        placeholder="Initials"
                        maxLength={5}
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="date"
                        {...register(`entries.${index}.verificationDate`)}
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.corrective_action`)}
                        placeholder="Action taken"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="text"
                        {...register(`entries.${index}.notes`)}
                        placeholder="Notes"
                        className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                      />
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        className="text-red-600 hover:text-red-800 disabled:opacity-50"
                        disabled={fields.length <= 1}
                        title="Remove entry"
                      >
                        <i className="fas fa-trash text-sm"></i>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add Entry Button */}
          <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
            <button
              type="button"
              onClick={() => append({
                productName: '',
                processType: '',
                heatTreatmentMethod: '',
                targetInternalTemp: '',
                actualTemp: '',
                treatmentTime: '',
                smokingTemp: '',
                curingTime: '',
                operatorInitials: '',
                verificationDate: '',
                corrective_action: '',
                notes: ''
              })}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              <i className="fas fa-plus mr-2"></i>
              Add Heat Treatment Entry
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`modern-sop-form ${className}`}>
      <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6">
        {renderFormContent()}

        {/* Form Actions */}
        {mode !== 'view' && (
          <div className="flex justify-between items-center pt-6 border-t border-gray-200">
            <div className="flex space-x-4">
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
              )}
            </div>

            <div className="flex space-x-4">
              {/* Save Draft Button */}
              {onSaveDraft && (
                <button
                  type="button"
                  onClick={handleSubmit(onSaveDraftSubmit)}
                  className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 disabled:opacity-50 flex items-center"
                  disabled={isSubmitting}
                >
                  <i className="fas fa-save mr-2"></i>
                  Save Draft
                </button>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center"
                disabled={isSubmitting}
              >
                <i className="fas fa-paper-plane mr-2"></i>
                {isSubmitting ? 'Submitting...' : mode === 'edit' ? 'Update SOP' : 'Submit SOP'}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};

export default ModernSOPForm;
