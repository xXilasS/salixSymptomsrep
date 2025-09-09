import React, { useState, useEffect } from 'react';
import correctionValidationService from '../services/correctionValidation.service';

interface SOPFormRendererProps {
  formType: string;
  initialData: any;
  onDataChange: (data: any) => void;
  mode?: 'edit' | 'view';
  className?: string;
}

const SOPFormRenderer: React.FC<SOPFormRendererProps> = ({
  formType,
  initialData,
  onDataChange,
  mode = 'edit',
  className = ''
}) => {
  const [formData, setFormData] = useState(initialData || {});
  const [validationResult, setValidationResult] = useState<any>(null);

  useEffect(() => {
    console.log('SOPFormRenderer: Received initial data:', initialData);
    setFormData(initialData || {});

    // Validate data when it changes
    if (mode === 'edit' && initialData) {
      const result = correctionValidationService.validateFormData(initialData, formType);
      setValidationResult(result);
    }
  }, [initialData, formType, mode]);

  const handleDataChange = (newData: any) => {
    console.log('SOPFormRenderer: Data changed:', newData);
    setFormData(newData);
    onDataChange(newData);

    // Re-validate when data changes
    if (mode === 'edit') {
      const result = correctionValidationService.validateFormData(newData, formType);
      setValidationResult(result);
    }
  };

  const handleInputChange = (field: string, value: any) => {
    const updatedData = { ...formData, [field]: value };
    handleDataChange(updatedData);
  };

  const handleEntryChange = (index: number, field: string, value: any) => {
    const entries = [...(formData.entries || [])];
    entries[index] = { ...entries[index], [field]: value };
    const updatedData = { ...formData, entries };
    handleDataChange(updatedData);
  };

  const addEntry = (template: any = {}) => {
    const entries = [...(formData.entries || [])];
    entries.push({ ...template, id: Date.now().toString() });
    const updatedData = { ...formData, entries };
    handleDataChange(updatedData);
  };

  const removeEntry = (index: number) => {
    const entries = [...(formData.entries || [])];
    entries.splice(index, 1);
    const updatedData = { ...formData, entries };
    handleDataChange(updatedData);
  };

  const renderCoolerTemperatureForm = () => (
    <div className={`space-y-6 ${className}`}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
          <input
            type="date"
            value={formData.formData?.date || ''}
            onChange={(e) => handleInputChange('formData', { ...formData.formData, date: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={mode === 'view'}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Shift</label>
          <select
            value={formData.formData?.shift || ''}
            onChange={(e) => handleInputChange('formData', { ...formData.formData, shift: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={mode === 'view'}
          >
            <option value="">Select Shift</option>
            <option value="morning">Morning</option>
            <option value="afternoon">Afternoon</option>
            <option value="night">Night</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Inspector</label>
          <input
            type="text"
            value={formData.formData?.inspector || ''}
            onChange={(e) => handleInputChange('formData', { ...formData.formData, inspector: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={mode === 'view'}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
          <input
            type="text"
            value={formData.formData?.location || ''}
            onChange={(e) => handleInputChange('formData', { ...formData.formData, location: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={mode === 'view'}
          />
        </div>
      </div>

      <div>
        <div className="flex justify-between items-center mb-4">
          <h4 className="text-lg font-medium text-gray-900">Temperature Readings</h4>
          {mode === 'edit' && (
            <button
              type="button"
              onClick={() => addEntry({ date: '', time: '', temperature: '', initials: '', notes: '' })}
              className="bg-blue-600 text-white px-3 py-1 rounded-md text-sm hover:bg-blue-700"
            >
              <i className="fas fa-plus mr-1"></i>Add Reading
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full border border-gray-300">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 border-b text-left text-sm font-medium text-gray-700">Date</th>
                <th className="px-4 py-2 border-b text-left text-sm font-medium text-gray-700">Time</th>
                <th className="px-4 py-2 border-b text-left text-sm font-medium text-gray-700">Temperature (°F)</th>
                <th className="px-4 py-2 border-b text-left text-sm font-medium text-gray-700">Initials</th>
                <th className="px-4 py-2 border-b text-left text-sm font-medium text-gray-700">Notes</th>
                {mode === 'edit' && <th className="px-4 py-2 border-b text-left text-sm font-medium text-gray-700">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {(formData.entries || []).map((entry: any, index: number) => (
                <tr key={entry.id || index} className="hover:bg-gray-50">
                  <td className="px-4 py-2 border-b">
                    <input
                      type="date"
                      value={entry.date || ''}
                      onChange={(e) => handleEntryChange(index, 'date', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  <td className="px-4 py-2 border-b">
                    <input
                      type="time"
                      value={entry.time || ''}
                      onChange={(e) => handleEntryChange(index, 'time', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  <td className="px-4 py-2 border-b">
                    <input
                      type="number"
                      value={entry.temperature || ''}
                      onChange={(e) => handleEntryChange(index, 'temperature', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      placeholder="32-40°F"
                      disabled={mode === 'view'}
                    />
                  </td>
                  <td className="px-4 py-2 border-b">
                    <input
                      type="text"
                      value={entry.initials || ''}
                      onChange={(e) => handleEntryChange(index, 'initials', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  <td className="px-4 py-2 border-b">
                    <input
                      type="text"
                      value={entry.notes || ''}
                      onChange={(e) => handleEntryChange(index, 'notes', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  {mode === 'edit' && (
                    <td className="px-4 py-2 border-b">
                      <button
                        type="button"
                        onClick={() => removeEntry(index)}
                        className="text-red-600 hover:text-red-800 text-sm"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderProductReceivingForm = () => (
    <div className={`space-y-6 ${className}`}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
          <input
            type="date"
            value={formData.formData?.date || ''}
            onChange={(e) => handleInputChange('formData', { ...formData.formData, date: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={mode === 'view'}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Inspector</label>
          <input
            type="text"
            value={formData.formData?.inspector || ''}
            onChange={(e) => handleInputChange('formData', { ...formData.formData, inspector: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={mode === 'view'}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Shift</label>
          <select
            value={formData.formData?.shift || ''}
            onChange={(e) => handleInputChange('formData', { ...formData.formData, shift: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={mode === 'view'}
          >
            <option value="">Select Shift</option>
            <option value="morning">Morning</option>
            <option value="afternoon">Afternoon</option>
            <option value="night">Night</option>
          </select>
        </div>
      </div>

      <div>
        <div className="flex justify-between items-center mb-4">
          <h4 className="text-lg font-medium text-gray-900">Product Receiving Log</h4>
          {mode === 'edit' && (
            <button
              type="button"
              onClick={() => addEntry({ time: '', supplier: '', product: '', lotNumber: '', temperature: '', acceptable: '', corrective: '', initials: '' })}
              className="bg-blue-600 text-white px-3 py-1 rounded-md text-sm hover:bg-blue-700"
            >
              <i className="fas fa-plus mr-1"></i>Add Entry
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full border border-gray-300">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2 border-b text-left text-sm font-medium text-gray-700">Time</th>
                <th className="px-3 py-2 border-b text-left text-sm font-medium text-gray-700">Supplier</th>
                <th className="px-3 py-2 border-b text-left text-sm font-medium text-gray-700">Product</th>
                <th className="px-3 py-2 border-b text-left text-sm font-medium text-gray-700">Lot #</th>
                <th className="px-3 py-2 border-b text-left text-sm font-medium text-gray-700">Temp (°F)</th>
                <th className="px-3 py-2 border-b text-left text-sm font-medium text-gray-700">Acceptable</th>
                <th className="px-3 py-2 border-b text-left text-sm font-medium text-gray-700">Corrective Action</th>
                <th className="px-3 py-2 border-b text-left text-sm font-medium text-gray-700">Initials</th>
                {mode === 'edit' && <th className="px-3 py-2 border-b text-left text-sm font-medium text-gray-700">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {(formData.entries || []).map((entry: any, index: number) => (
                <tr key={entry.id || index} className="hover:bg-gray-50">
                  <td className="px-3 py-2 border-b">
                    <input
                      type="time"
                      value={entry.time || ''}
                      onChange={(e) => handleEntryChange(index, 'time', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  <td className="px-3 py-2 border-b">
                    <input
                      type="text"
                      value={entry.supplier || ''}
                      onChange={(e) => handleEntryChange(index, 'supplier', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  <td className="px-3 py-2 border-b">
                    <input
                      type="text"
                      value={entry.product || ''}
                      onChange={(e) => handleEntryChange(index, 'product', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  <td className="px-3 py-2 border-b">
                    <input
                      type="text"
                      value={entry.lotNumber || ''}
                      onChange={(e) => handleEntryChange(index, 'lotNumber', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  <td className="px-3 py-2 border-b">
                    <input
                      type="number"
                      value={entry.temperature || ''}
                      onChange={(e) => handleEntryChange(index, 'temperature', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  <td className="px-3 py-2 border-b">
                    <select
                      value={entry.acceptable || ''}
                      onChange={(e) => handleEntryChange(index, 'acceptable', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    >
                      <option value="">Select</option>
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </td>
                  <td className="px-3 py-2 border-b">
                    <input
                      type="text"
                      value={entry.corrective || ''}
                      onChange={(e) => handleEntryChange(index, 'corrective', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  <td className="px-3 py-2 border-b">
                    <input
                      type="text"
                      value={entry.initials || ''}
                      onChange={(e) => handleEntryChange(index, 'initials', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  {mode === 'edit' && (
                    <td className="px-3 py-2 border-b">
                      <button
                        type="button"
                        onClick={() => removeEntry(index)}
                        className="text-red-600 hover:text-red-800 text-sm"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderWeightFormulationForm = () => (
    <div className={`space-y-6 ${className}`}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Submitter Name</label>
          <input
            type="text"
            value={formData.submitterName || ''}
            onChange={(e) => handleInputChange('submitterName', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={mode === 'view'}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Submission Date</label>
          <input
            type="date"
            value={formData.submissionDate || ''}
            onChange={(e) => handleInputChange('submissionDate', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={mode === 'view'}
          />
        </div>
      </div>

      <div>
        <div className="flex justify-between items-center mb-4">
          <h4 className="text-lg font-medium text-gray-900">Weight Formulation Records</h4>
          {mode === 'edit' && (
            <button
              type="button"
              onClick={() => addEntry({ date: '', bellyWeight: '', cureWeight: '', lotNumber: '', monitorInitials: '', deviationCorrectiveAction: '', verificationInitials: '' })}
              className="bg-blue-600 text-white px-3 py-1 rounded-md text-sm hover:bg-blue-700"
            >
              <i className="fas fa-plus mr-1"></i>Add Record
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full border border-gray-300">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2 border-b text-left text-sm font-medium text-gray-700">Date</th>
                <th className="px-3 py-2 border-b text-left text-sm font-medium text-gray-700">Belly Weight</th>
                <th className="px-3 py-2 border-b text-left text-sm font-medium text-gray-700">Cure Weight</th>
                <th className="px-3 py-2 border-b text-left text-sm font-medium text-gray-700">Lot Number</th>
                <th className="px-3 py-2 border-b text-left text-sm font-medium text-gray-700">Monitor Initials</th>
                <th className="px-3 py-2 border-b text-left text-sm font-medium text-gray-700">Deviation/Corrective Action</th>
                <th className="px-3 py-2 border-b text-left text-sm font-medium text-gray-700">Verification Initials</th>
                {mode === 'edit' && <th className="px-3 py-2 border-b text-left text-sm font-medium text-gray-700">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {(formData.entries || []).map((entry: any, index: number) => (
                <tr key={entry.id || index} className="hover:bg-gray-50">
                  <td className="px-3 py-2 border-b">
                    <input
                      type="date"
                      value={entry.date || ''}
                      onChange={(e) => handleEntryChange(index, 'date', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  <td className="px-3 py-2 border-b">
                    <input
                      type="number"
                      value={entry.bellyWeight || ''}
                      onChange={(e) => handleEntryChange(index, 'bellyWeight', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  <td className="px-3 py-2 border-b">
                    <input
                      type="number"
                      value={entry.cureWeight || ''}
                      onChange={(e) => handleEntryChange(index, 'cureWeight', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  <td className="px-3 py-2 border-b">
                    <input
                      type="text"
                      value={entry.lotNumber || ''}
                      onChange={(e) => handleEntryChange(index, 'lotNumber', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  <td className="px-3 py-2 border-b">
                    <input
                      type="text"
                      value={entry.monitorInitials || ''}
                      onChange={(e) => handleEntryChange(index, 'monitorInitials', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  <td className="px-3 py-2 border-b">
                    <input
                      type="text"
                      value={entry.deviationCorrectiveAction || ''}
                      onChange={(e) => handleEntryChange(index, 'deviationCorrectiveAction', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  <td className="px-3 py-2 border-b">
                    <input
                      type="text"
                      value={entry.verificationInitials || ''}
                      onChange={(e) => handleEntryChange(index, 'verificationInitials', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  {mode === 'edit' && (
                    <td className="px-3 py-2 border-b">
                      <button
                        type="button"
                        onClick={() => removeEntry(index)}
                        className="text-red-600 hover:text-red-800 text-sm"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderGenericForm = () => {
    // Helper function to determine field type based on value and key
    const getFieldType = (key: string, value: any) => {
      if (typeof value === 'boolean') return 'checkbox';
      if (typeof value === 'number') return 'number';
      if (key.toLowerCase().includes('date')) return 'date';
      if (key.toLowerCase().includes('time')) return 'time';
      if (key.toLowerCase().includes('email')) return 'email';
      if (key.toLowerCase().includes('phone')) return 'tel';
      if (key.toLowerCase().includes('weight') || key.toLowerCase().includes('temperature')) return 'number';
      if (typeof value === 'string' && value.length > 50) return 'textarea';
      return 'text';
    };

    // Helper function to format field labels
    const formatLabel = (key: string) => {
      return key
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, str => str.toUpperCase())
        .replace(/_/g, ' ')
        .trim();
    };

    // Helper function to get validation rules
    const getValidationRules = (key: string, value: any) => {
      const rules: any = {};

      if (key.toLowerCase().includes('weight') || key.toLowerCase().includes('temperature')) {
        rules.min = 0;
        if (key.toLowerCase().includes('temperature')) {
          rules.max = 300; // Reasonable max for food temperatures
        }
      }

      if (key.toLowerCase().includes('email')) {
        rules.pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      }

      return rules;
    };

    // Filter out metadata fields and render form fields
    const renderableFields = Object.entries(formData || {}).filter(([key, value]) => {
      // Skip metadata fields
      const skipFields = ['formType', '_id', 'id', 'createdAt', 'updatedAt', '__v'];
      return !skipFields.includes(key) && value !== null && value !== undefined;
    });

    // Get field-specific validation errors
    const getFieldError = (fieldName: string) => {
      return validationResult?.errors?.find((error: any) =>
        error.field === fieldName ||
        error.field.replace('_', '') === fieldName.replace('_', '')
      );
    };

    const getFieldWarning = (fieldName: string) => {
      return validationResult?.warnings?.find((warning: any) =>
        warning.field === fieldName ||
        warning.field.replace('_', '') === fieldName.replace('_', '')
      );
    };

    return (
      <div className={`space-y-4 ${className}`}>
        {/* Validation Summary */}
        {validationResult && mode === 'edit' && (
          <div className="space-y-3">
            {validationResult.errors?.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-center mb-2">
                  <i className="fas fa-exclamation-circle text-red-600 mr-2"></i>
                  <span className="text-red-800 font-medium text-sm">
                    {validationResult.errors.length} Error{validationResult.errors.length > 1 ? 's' : ''} Found
                  </span>
                </div>
                <ul className="text-sm text-red-700 space-y-1">
                  {validationResult.errors.map((error: any, index: number) => (
                    <li key={index} className="flex items-start">
                      <span className="mr-2">•</span>
                      <span>{error.message}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {validationResult.warnings?.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex items-center mb-2">
                  <i className="fas fa-exclamation-triangle text-yellow-600 mr-2"></i>
                  <span className="text-yellow-800 font-medium text-sm">
                    {validationResult.warnings.length} Warning{validationResult.warnings.length > 1 ? 's' : ''}
                  </span>
                </div>
                <ul className="text-sm text-yellow-700 space-y-1">
                  {validationResult.warnings.map((warning: any, index: number) => (
                    <li key={index} className="flex items-start">
                      <span className="mr-2">•</span>
                      <span>{warning.message}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {validationResult.suggestions?.length > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center mb-2">
                  <i className="fas fa-lightbulb text-blue-600 mr-2"></i>
                  <span className="text-blue-800 font-medium text-sm">Suggestions</span>
                </div>
                <ul className="text-sm text-blue-700 space-y-1">
                  {validationResult.suggestions.map((suggestion: string, index: number) => (
                    <li key={index} className="flex items-start">
                      <span className="mr-2">{suggestion.charAt(0)}</span>
                      <span>{suggestion.slice(1)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center">
            <i className="fas fa-edit text-blue-600 mr-2"></i>
            <span className="text-blue-800 text-sm">
              Dynamic form for "{formType}" - Edit the fields below to make corrections.
            </span>
          </div>
        </div>

        {renderableFields.length === 0 ? (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-center">
            <i className="fas fa-exclamation-circle text-gray-400 text-2xl mb-2"></i>
            <p className="text-gray-600">No editable fields found in form data</p>
          </div>
        ) : (
          <div className="space-y-4">
            {renderableFields.map(([key, value]) => {
              const fieldType = getFieldType(key, value);
              const label = formatLabel(key);
              const validationRules = getValidationRules(key, value);
              const fieldError = getFieldError(key);
              const fieldWarning = getFieldWarning(key);
              const helpText = correctionValidationService.getFieldHelpText(key, formType);

              // Determine field styling based on validation state
              const getFieldClasses = () => {
                let baseClasses = "w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2";

                if (fieldError) {
                  return `${baseClasses} border-red-300 focus:ring-red-500 focus:border-red-500 bg-red-50`;
                } else if (fieldWarning) {
                  return `${baseClasses} border-yellow-300 focus:ring-yellow-500 focus:border-yellow-500 bg-yellow-50`;
                } else {
                  return `${baseClasses} border-gray-300 focus:ring-blue-500 focus:border-blue-500`;
                }
              };

              return (
                <div key={key} className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    <div className="flex items-center">
                      {label}
                      {(key.toLowerCase().includes('required') || fieldError) && (
                        <span className="text-red-500 ml-1">*</span>
                      )}
                      {fieldError && (
                        <i className="fas fa-exclamation-circle text-red-500 ml-2" title={fieldError.message}></i>
                      )}
                      {fieldWarning && !fieldError && (
                        <i className="fas fa-exclamation-triangle text-yellow-500 ml-2" title={fieldWarning.message}></i>
                      )}
                    </div>
                  </label>

                  {fieldType === 'textarea' ? (
                    <textarea
                      value={value || ''}
                      onChange={(e) => handleInputChange(key, e.target.value)}
                      rows={3}
                      className={getFieldClasses()}
                      disabled={mode === 'view'}
                      placeholder={helpText}
                    />
                  ) : fieldType === 'checkbox' ? (
                    <div className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        checked={Boolean(value)}
                        onChange={(e) => handleInputChange(key, e.target.checked)}
                        className={`h-4 w-4 text-blue-600 focus:ring-blue-500 rounded ${
                          fieldError ? 'border-red-300' : fieldWarning ? 'border-yellow-300' : 'border-gray-300'
                        }`}
                        disabled={mode === 'view'}
                      />
                      <span className={`text-sm ${
                        fieldError ? 'text-red-700' : fieldWarning ? 'text-yellow-700' : 'text-gray-600'
                      }`}>
                        {value ? 'Yes' : 'No'}
                      </span>
                    </div>
                  ) : (
                    <input
                      type={fieldType}
                      value={value || ''}
                      onChange={(e) => {
                        const newValue = fieldType === 'number' ?
                          (e.target.value === '' ? '' : Number(e.target.value)) :
                          e.target.value;
                        handleInputChange(key, newValue);
                      }}
                      className={getFieldClasses()}
                      disabled={mode === 'view'}
                      placeholder={helpText}
                      {...validationRules}
                    />
                  )}

                  {/* Validation messages */}
                  {fieldError && (
                    <div className="flex items-start space-x-2 text-sm text-red-600">
                      <i className="fas fa-times-circle mt-0.5 flex-shrink-0"></i>
                      <span>{fieldError.message}</span>
                    </div>
                  )}

                  {fieldWarning && !fieldError && (
                    <div className="flex items-start space-x-2 text-sm text-yellow-600">
                      <i className="fas fa-exclamation-triangle mt-0.5 flex-shrink-0"></i>
                      <span>{fieldWarning.message}</span>
                    </div>
                  )}

                  {/* Field-specific help text */}
                  {!fieldError && !fieldWarning && (
                    <>
                      {key.toLowerCase().includes('temperature') && (
                        <p className="text-xs text-gray-500">
                          <i className="fas fa-thermometer-half mr-1"></i>
                          Temperature in Fahrenheit
                        </p>
                      )}
                      {key.toLowerCase().includes('weight') && (
                        <p className="text-xs text-gray-500">
                          <i className="fas fa-weight mr-1"></i>
                          Weight in pounds or specified unit
                        </p>
                      )}
                      {key.toLowerCase().includes('date') && (
                        <p className="text-xs text-gray-500">
                          <i className="fas fa-calendar mr-1"></i>
                          Select the appropriate date
                        </p>
                      )}
                      {key.toLowerCase().includes('batch') && (
                        <p className="text-xs text-gray-500">
                          <i className="fas fa-barcode mr-1"></i>
                          Unique identifier for traceability
                        </p>
                      )}
                      {key.toLowerCase().includes('operator') && (
                        <p className="text-xs text-gray-500">
                          <i className="fas fa-user mr-1"></i>
                          Name of person performing this operation
                        </p>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderHeatPackTemperatureForm = () => (
    <div className={`space-y-6 ${className}`}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Submitter Name</label>
          <input
            type="text"
            value={formData.submitterName || ''}
            onChange={(e) => handleInputChange('submitterName', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={mode === 'view'}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Submission Date</label>
          <input
            type="date"
            value={formData.submissionDate || ''}
            onChange={(e) => handleInputChange('submissionDate', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={mode === 'view'}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Shift</label>
          <select
            value={formData.shift || ''}
            onChange={(e) => handleInputChange('shift', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={mode === 'view'}
          >
            <option value="">Select Shift</option>
            <option value="day">Day</option>
            <option value="night">Night</option>
          </select>
        </div>
      </div>

      <div>
        <div className="flex justify-between items-center mb-4">
          <h4 className="text-lg font-medium text-gray-900">Heat Pack Temperature Log</h4>
          {mode === 'edit' && (
            <button
              type="button"
              onClick={() => addEntry({ time: '', product: '', temperature: '', initials: '', notes: '' })}
              className="bg-blue-600 text-white px-3 py-1 rounded-md text-sm hover:bg-blue-700"
            >
              <i className="fas fa-plus mr-1"></i>Add Entry
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full border border-gray-300">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 border-b text-left text-sm font-medium text-gray-700">Time</th>
                <th className="px-4 py-2 border-b text-left text-sm font-medium text-gray-700">Product</th>
                <th className="px-4 py-2 border-b text-left text-sm font-medium text-gray-700">Temperature (°F)</th>
                <th className="px-4 py-2 border-b text-left text-sm font-medium text-gray-700">Initials</th>
                <th className="px-4 py-2 border-b text-left text-sm font-medium text-gray-700">Notes</th>
                {mode === 'edit' && <th className="px-4 py-2 border-b text-left text-sm font-medium text-gray-700">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {(formData.entries || []).map((entry: any, index: number) => (
                <tr key={entry.id || index} className="hover:bg-gray-50">
                  <td className="px-4 py-2 border-b">
                    <input
                      type="time"
                      value={entry.time || ''}
                      onChange={(e) => handleEntryChange(index, 'time', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  <td className="px-4 py-2 border-b">
                    <input
                      type="text"
                      value={entry.product || ''}
                      onChange={(e) => handleEntryChange(index, 'product', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  <td className="px-4 py-2 border-b">
                    <input
                      type="number"
                      value={entry.temperature || ''}
                      onChange={(e) => handleEntryChange(index, 'temperature', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      placeholder="≥180°F"
                      disabled={mode === 'view'}
                    />
                  </td>
                  <td className="px-4 py-2 border-b">
                    <input
                      type="text"
                      value={entry.initials || ''}
                      onChange={(e) => handleEntryChange(index, 'initials', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  <td className="px-4 py-2 border-b">
                    <input
                      type="text"
                      value={entry.notes || ''}
                      onChange={(e) => handleEntryChange(index, 'notes', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={mode === 'view'}
                    />
                  </td>
                  {mode === 'edit' && (
                    <td className="px-4 py-2 border-b">
                      <button
                        type="button"
                        onClick={() => removeEntry(index)}
                        className="text-red-600 hover:text-red-800 text-sm"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderSOPCheckForm = () => (
    <div className={`space-y-6 ${className}`}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
          <input
            type="date"
            value={formData.date || ''}
            onChange={(e) => handleInputChange('date', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={mode === 'view'}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Inspector</label>
          <input
            type="text"
            value={formData.inspector || ''}
            onChange={(e) => handleInputChange('inspector', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={mode === 'view'}
          />
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="text-lg font-medium text-gray-900">SOP Checklist</h4>

        {[
          'Equipment cleaned and sanitized',
          'Temperature logs reviewed',
          'HACCP procedures followed',
          'Documentation complete',
          'Safety protocols observed'
        ].map((item, index) => (
          <div key={index} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
            <input
              type="checkbox"
              checked={formData.checklist?.[index] || false}
              onChange={(e) => {
                const checklist = [...(formData.checklist || [])];
                checklist[index] = e.target.checked;
                handleInputChange('checklist', checklist);
              }}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              disabled={mode === 'view'}
            />
            <label className="text-sm text-gray-700">{item}</label>
          </div>
        ))}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Additional Notes</label>
        <textarea
          value={formData.notes || ''}
          onChange={(e) => handleInputChange('notes', e.target.value)}
          rows={4}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          disabled={mode === 'view'}
        />
      </div>
    </div>
  );

  const getFormRenderer = () => {
    switch (formType) {
      case 'cooler-temperature':
      case 'cooler-temperature-monitoring':
        return renderCoolerTemperatureForm();
      case 'product-receiving':
        return renderProductReceivingForm();
      case 'weight-formulation-record-log':
        return renderWeightFormulationForm();
      case 'heat-pack-temperature-log':
        return renderHeatPackTemperatureForm();
      case 'sop-check-1':
        return renderSOPCheckForm();
      default:
        return renderGenericForm();
    }
  };

  return (
    <div className="sop-form-renderer">
      {getFormRenderer()}
    </div>
  );
};

export default SOPFormRenderer;
