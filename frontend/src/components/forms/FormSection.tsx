import React from 'react';
import type { Section } from '../../types/sop.types';
import FormField from './FormField';
import FormTable from './FormTable';

interface FormSectionProps {
  section: Section;
  formData: any;
  onChange: (name: string, value: any) => void;
  onBlur?: (name: string) => void;
  errors?: Record<string, string>;
  disabled?: boolean;
}

const FormSection: React.FC<FormSectionProps> = ({
  section,
  formData,
  onChange,
  onBlur,
  errors = {},
  disabled = false
}) => {
  // Generate CSS classes based on section style
  const getSectionClasses = () => {
    const baseClasses = 'mb-8 p-4 border border-gray-200 rounded-lg';

    // Add layout-specific classes
    let layoutClasses = '';
    switch (section.layout) {
      case 'grid':
        layoutClasses = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4';
        break;
      case 'columns':
        layoutClasses = `grid grid-cols-1 md:grid-cols-${section.columns || 2} gap-4`;
        break;
      case 'table':
        layoutClasses = '';
        break;
      default:
        layoutClasses = '';
    }

    // Add custom classes from section style if available
    const customClass = section.style?.customClass || '';

    return `${baseClasses} ${layoutClasses} ${customClass}`.trim();
  };

  // Generate inline styles based on section style
  const getInlineStyles = () => {
    if (!section.style) return {};

    const styles: React.CSSProperties = {};

    if (section.style.backgroundColor) styles.backgroundColor = section.style.backgroundColor;
    if (section.style.textColor) styles.color = section.style.textColor;
    if (section.style.border) styles.border = section.style.border;
    if (section.style.padding) styles.padding = section.style.padding;

    return styles;
  };

  // Check if section should be displayed based on conditional logic
  const shouldDisplay = () => {
    if (!section.conditionalDisplay) return true;

    // Implement conditional display logic here
    // This is a simplified example - you would need to implement a more robust solution
    const { field, operator, value } = section.conditionalDisplay;

    if (!field || !operator) return true;

    const fieldValue = formData[field];

    switch (operator) {
      case 'equals':
        return fieldValue === value;
      case 'notEquals':
        return fieldValue !== value;
      case 'contains':
        return fieldValue?.includes(value);
      case 'greaterThan':
        return fieldValue > value;
      case 'lessThan':
        return fieldValue < value;
      default:
        return true;
    }
  };

  // If section shouldn't be displayed, return null
  if (!shouldDisplay()) {
    return null;
  }

  // Render table layout
  if (section.layout === 'table' && section.table) {
    return (
      <div className="mb-8">
        <h3 className="text-lg font-medium text-gray-900 mb-2">{section.title}</h3>
        {section.description && (
          <p className="text-sm text-gray-500 mb-4">{section.description}</p>
        )}
        <FormTable
          table={section.table}
          formData={formData}
          onChange={onChange}
          onBlur={onBlur}
          errors={errors}
          disabled={disabled}
        />
      </div>
    );
  }

  return (
    <div className={getSectionClasses()} style={getInlineStyles()}>
      <h3 className="text-lg font-medium text-gray-900 mb-2">{section.title}</h3>
      {section.description && (
        <p className="text-sm text-gray-500 mb-4">{section.description}</p>
      )}

      <div className={section.layout === 'standard' ? '' : 'contents'}>
        {section.fields.map((field) => (
          <FormField
            key={field._id || field.name}
            field={field}
            value={formData[field.name]}
            onChange={onChange}
            onBlur={onBlur}
            error={errors[field.name]}
            disabled={disabled}
          />
        ))}
      </div>
    </div>
  );
};

export default FormSection;
