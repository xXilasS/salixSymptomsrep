import React, { useState, useEffect } from 'react';
import type { SOPTemplate, SOPSubmission } from '../../types/sop.types';
import FormSection from './FormSection';

interface SOPFormProps {
  template: SOPTemplate;
  initialData?: any;
  onSubmit: (formData: any) => void;
  onSaveDraft?: (formData: any) => void;
  readOnly?: boolean;
  status?: SOPSubmission['status'];
}

const SOPForm: React.FC<SOPFormProps> = ({
  template,
  initialData = {},
  onSubmit,
  onSaveDraft,
  readOnly = false,
  status = 'draft'
}) => {
  // State for form data
  const [formData, setFormData] = useState<any>(initialData);

  // State for validation errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  // State for form submission
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Update form data when initialData changes
  useEffect(() => {
    setFormData(initialData);
  }, [initialData]);

  // Handle field change
  const handleChange = (name: string, value: any) => {
    setFormData((prevData: any) => ({
      ...prevData,
      [name]: value
    }));

    // Clear error for this field
    if (errors[name]) {
      setErrors((prevErrors) => {
        const newErrors = { ...prevErrors };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  // Handle field blur (for validation)
  const handleBlur = (name: string) => {
    validateField(name);
  };

  // Validate a single field
  const validateField = (name: string) => {
    // Find the field in the template
    let field = null;
    for (const section of template.sections) {
      const foundField = section.fields.find(f => f.name === name);
      if (foundField) {
        field = foundField;
        break;
      }
    }

    if (!field) return;

    // Check required fields
    if (field.required && (formData[name] === undefined || formData[name] === null || formData[name] === '')) {
      setErrors(prev => ({
        ...prev,
        [name]: `${field.label} is required`
      }));
      return false;
    }

    // Check validation rules
    if (field.validation && field.validation.length > 0) {
      for (const rule of field.validation) {
        // Skip validation if there's a condition that isn't met
        if (rule.condition) {
          const { field: conditionField, operator, value } = rule.condition;
          const conditionValue = formData[conditionField];

          let conditionMet = false;
          switch (operator) {
            case 'equals':
              conditionMet = conditionValue === value;
              break;
            case 'notEquals':
              conditionMet = conditionValue !== value;
              break;
            case 'contains':
              conditionMet = conditionValue?.includes(value);
              break;
            default:
              conditionMet = true;
          }

          if (!conditionMet) continue;
        }

        // Validate based on rule type
        switch (rule.type) {
          case 'required':
            if (!formData[name]) {
              setErrors(prev => ({
                ...prev,
                [name]: rule.message || `${field.label} is required`
              }));
              return false;
            }
            break;

          case 'min':
            if (typeof formData[name] === 'number' && formData[name] < rule.value) {
              setErrors(prev => ({
                ...prev,
                [name]: rule.message || `${field.label} must be at least ${rule.value}`
              }));
              return false;
            } else if (typeof formData[name] === 'string' && formData[name].length < rule.value) {
              setErrors(prev => ({
                ...prev,
                [name]: rule.message || `${field.label} must be at least ${rule.value} characters`
              }));
              return false;
            }
            break;

          case 'max':
            if (typeof formData[name] === 'number' && formData[name] > rule.value) {
              setErrors(prev => ({
                ...prev,
                [name]: rule.message || `${field.label} must be at most ${rule.value}`
              }));
              return false;
            } else if (typeof formData[name] === 'string' && formData[name].length > rule.value) {
              setErrors(prev => ({
                ...prev,
                [name]: rule.message || `${field.label} must be at most ${rule.value} characters`
              }));
              return false;
            }
            break;

          case 'pattern':
            if (typeof formData[name] === 'string' && !new RegExp(rule.value).test(formData[name])) {
              setErrors(prev => ({
                ...prev,
                [name]: rule.message || `${field.label} is not in the correct format`
              }));
              return false;
            }
            break;

          case 'custom':
            // Custom validation would be implemented here
            break;
        }
      }
    }

    return true;
  };

  // Validate all fields
  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    let isValid = true;

    // Validate each field in each section
    template.sections.forEach(section => {
      section.fields.forEach(field => {
        // Skip validation for non-required fields that are empty
        if (!field.required && (formData[field.name] === undefined || formData[field.name] === null || formData[field.name] === '')) {
          return;
        }

        if (!validateField(field.name)) {
          isValid = false;
          // Copy the error from the errors state
          if (errors[field.name]) {
            newErrors[field.name] = errors[field.name];
          }
        }
      });
    });

    setErrors(newErrors);
    return isValid;
  };

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (readOnly) return;

    if (validateForm()) {
      setIsSubmitting(true);
      onSubmit(formData);
      setIsSubmitting(false);
    }
  };

  // Handle saving draft
  const handleSaveDraft = () => {
    if (readOnly || !onSaveDraft) return;

    setIsSaving(true);
    onSaveDraft(formData);
    setIsSaving(false);
  };

  return (
    <div className="bg-white shadow-md rounded-lg p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">{template.title}</h2>
        <p className="text-sm text-gray-500">
          Document #: {template.documentNumber} | Version: {template.version}
        </p>
        {template.description && (
          <p className="mt-2 text-gray-700">{template.description}</p>
        )}
      </div>

      <form onSubmit={handleSubmit}>
        {template.sections.map((section) => (
          <FormSection
            key={section._id || section.title}
            section={section}
            formData={formData}
            onChange={handleChange}
            onBlur={handleBlur}
            errors={errors}
            disabled={readOnly}
          />
        ))}

        {!readOnly && (
          <div className="mt-8 flex justify-end space-x-4">
            {onSaveDraft && status === 'draft' && (
              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={isSaving}
                className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                {isSaving ? 'Saving...' : 'Save Draft'}
              </button>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              {isSubmitting ? 'Submitting...' : status === 'draft' ? 'Submit' : 'Update'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
};

export default SOPForm;
