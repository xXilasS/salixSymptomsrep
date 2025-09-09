import React from 'react';
import type { Field, FieldOption } from '../../types/sop.types';

interface FormFieldProps {
  field: Field;
  value: any;
  onChange: (name: string, value: any) => void;
  onBlur?: (name: string) => void;
  error?: string;
  disabled?: boolean;
}

const FormField: React.FC<FormFieldProps> = ({
  field,
  value,
  onChange,
  onBlur,
  error,
  disabled = false
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value: newValue, type } = e.target as HTMLInputElement;

    if (type === 'checkbox') {
      onChange(name, (e.target as HTMLInputElement).checked);
    } else {
      onChange(name, newValue);
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    if (onBlur) {
      onBlur(e.target.name);
    }
  };

  // Generate CSS classes based on field style
  const getStyleClasses = () => {
    const baseClasses = 'border rounded px-3 py-2 w-full focus:outline-none focus:ring-2 focus:ring-blue-500';
    const errorClasses = error ? 'border-red-500' : 'border-gray-300';
    const disabledClasses = disabled ? 'bg-gray-100 text-gray-500' : '';

    // Add custom classes from field style if available
    const customClass = field.style?.customClass || '';

    return `${baseClasses} ${errorClasses} ${disabledClasses} ${customClass}`.trim();
  };

  // Generate inline styles based on field style
  const getInlineStyles = () => {
    if (!field.style) return {};

    const styles: React.CSSProperties = {};

    if (field.style.backgroundColor) styles.backgroundColor = field.style.backgroundColor;
    if (field.style.textColor) styles.color = field.style.textColor;
    if (field.style.fontWeight) styles.fontWeight = field.style.fontWeight as any;
    if (field.style.fontSize) styles.fontSize = field.style.fontSize;
    if (field.style.border) styles.border = field.style.border;
    if (field.style.padding) styles.padding = field.style.padding;
    if (field.style.alignment) styles.textAlign = field.style.alignment as any;
    if (field.style.width) styles.width = field.style.width;
    if (field.style.height) styles.height = field.style.height;

    return styles;
  };

  // Render field based on type
  const renderField = () => {
    switch (field.type) {
      case 'text':
      case 'lotNumber':
        return (
          <input
            type="text"
            id={field.name}
            name={field.name}
            value={value || ''}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder={field.placeholder}
            disabled={disabled}
            className={getStyleClasses()}
            style={getInlineStyles()}
            required={field.required}
          />
        );

      case 'textarea':
        return (
          <textarea
            id={field.name}
            name={field.name}
            value={value || ''}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder={field.placeholder}
            disabled={disabled}
            className={getStyleClasses()}
            style={getInlineStyles()}
            required={field.required}
            rows={5}
          />
        );

      case 'number':
      case 'weight':
        return (
          <input
            type="number"
            id={field.name}
            name={field.name}
            value={value || ''}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder={field.placeholder}
            disabled={disabled}
            className={getStyleClasses()}
            style={getInlineStyles()}
            required={field.required}
            step="any"
          />
        );

      case 'temperature':
        return (
          <div className="relative">
            <input
              type="number"
              id={field.name}
              name={field.name}
              value={value || ''}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder={field.placeholder}
              disabled={disabled}
              className={`${getStyleClasses()} pr-8`}
              style={getInlineStyles()}
              required={field.required}
              step="0.1"
            />
            <span className="absolute right-3 top-2 text-gray-500">°F</span>
          </div>
        );

      case 'date':
        return (
          <input
            type="date"
            id={field.name}
            name={field.name}
            value={value || ''}
            onChange={handleChange}
            onBlur={handleBlur}
            disabled={disabled}
            className={getStyleClasses()}
            style={getInlineStyles()}
            required={field.required}
          />
        );

      case 'time':
        return (
          <input
            type="time"
            id={field.name}
            name={field.name}
            value={value || ''}
            onChange={handleChange}
            onBlur={handleBlur}
            disabled={disabled}
            className={getStyleClasses()}
            style={getInlineStyles()}
            required={field.required}
          />
        );

      case 'datetime':
        return (
          <input
            type="datetime-local"
            id={field.name}
            name={field.name}
            value={value || ''}
            onChange={handleChange}
            onBlur={handleBlur}
            disabled={disabled}
            className={getStyleClasses()}
            style={getInlineStyles()}
            required={field.required}
          />
        );

      case 'checkbox':
        return (
          <input
            type="checkbox"
            id={field.name}
            name={field.name}
            checked={value || false}
            onChange={handleChange}
            onBlur={handleBlur}
            disabled={disabled}
            className="h-5 w-5 text-blue-600 rounded focus:ring-blue-500"
            required={field.required}
          />
        );

      case 'select':
      case 'species':
        return (
          <select
            id={field.name}
            name={field.name}
            value={value || ''}
            onChange={handleChange}
            onBlur={handleBlur}
            disabled={disabled}
            className={getStyleClasses()}
            style={getInlineStyles()}
            required={field.required}
          >
            <option value="">Select {field.label}</option>
            {field.options?.map((option: FieldOption) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        );

      case 'radio':
        return (
          <div className="flex flex-col space-y-2">
            {field.options?.map((option: FieldOption) => (
              <label key={option.value} className="inline-flex items-center">
                <input
                  type="radio"
                  name={field.name}
                  value={option.value}
                  checked={value === option.value}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  disabled={disabled}
                  className="h-5 w-5 text-blue-600 focus:ring-blue-500"
                  required={field.required}
                />
                <span className="ml-2">{option.label}</span>
              </label>
            ))}
          </div>
        );

      case 'yesno':
        return (
          <div className="flex space-x-4">
            <label className="inline-flex items-center">
              <input
                type="radio"
                name={field.name}
                value="yes"
                checked={value === 'yes'}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={disabled}
                className="h-5 w-5 text-green-600 focus:ring-green-500"
                required={field.required}
              />
              <span className="ml-2 text-green-700 font-medium">Yes</span>
            </label>
            <label className="inline-flex items-center">
              <input
                type="radio"
                name={field.name}
                value="no"
                checked={value === 'no'}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={disabled}
                className="h-5 w-5 text-red-600 focus:ring-red-500"
                required={field.required}
              />
              <span className="ml-2 text-red-700 font-medium">No</span>
            </label>
          </div>
        );

      case 'passfail':
        return (
          <div className="flex space-x-4">
            <label className="inline-flex items-center">
              <input
                type="radio"
                name={field.name}
                value="pass"
                checked={value === 'pass'}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={disabled}
                className="h-5 w-5 text-green-600 focus:ring-green-500"
                required={field.required}
              />
              <span className="ml-2 text-green-700 font-medium">Pass</span>
            </label>
            <label className="inline-flex items-center">
              <input
                type="radio"
                name={field.name}
                value="fail"
                checked={value === 'fail'}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={disabled}
                className="h-5 w-5 text-red-600 focus:ring-red-500"
                required={field.required}
              />
              <span className="ml-2 text-red-700 font-medium">Fail</span>
            </label>
          </div>
        );

      case 'initials':
        return (
          <input
            type="text"
            id={field.name}
            name={field.name}
            value={value || ''}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder={field.placeholder || 'Initials'}
            disabled={disabled}
            className={getStyleClasses()}
            style={getInlineStyles()}
            required={field.required}
            maxLength={3}
          />
        );

      case 'heading':
        return (
          <h3
            className="text-lg font-bold mb-2"
            style={getInlineStyles()}
          >
            {field.label}
          </h3>
        );

      case 'divider':
        return <hr className="my-4 border-gray-300" />;

      default:
        return (
          <input
            type="text"
            id={field.name}
            name={field.name}
            value={value || ''}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder={field.placeholder}
            disabled={disabled}
            className={getStyleClasses()}
            style={getInlineStyles()}
            required={field.required}
          />
        );
    }
  };

  // Don't wrap headings and dividers in the standard field container
  if (field.type === 'heading' || field.type === 'divider') {
    return renderField();
  }

  return (
    <div className="mb-4">
      <label
        htmlFor={field.name}
        className="block text-sm font-medium text-gray-700 mb-1"
      >
        {field.label}
        {field.required && <span className="text-red-500 ml-1">*</span>}
        {field.isCriticalControlPoint && (
          <span className="ml-2 bg-yellow-100 text-yellow-800 text-xs font-medium px-2 py-0.5 rounded">
            CCP
          </span>
        )}
      </label>

      {renderField()}

      {field.helpText && (
        <p className="mt-1 text-sm text-gray-500">{field.helpText}</p>
      )}

      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
    </div>
  );
};

export default FormField;
