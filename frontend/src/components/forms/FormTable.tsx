import React, { useState, useEffect } from 'react';
import type { Table, TableColumn, FieldOption } from '../../types/sop.types';

interface FormTableProps {
  table: Table;
  formData: any;
  onChange: (name: string, value: any) => void;
  onBlur?: (name: string) => void;
  errors?: Record<string, string>;
  disabled?: boolean;
}

const FormTable: React.FC<FormTableProps> = ({
  table,
  formData,
  onChange,
  onBlur,
  errors = {},
  disabled = false
}) => {
  // State to track rows
  const [rows, setRows] = useState<number[]>([]);

  // Initialize rows based on table configuration
  useEffect(() => {
    const initialRowCount = formData.tableRows || table.defaultRows || 5;
    setRows(Array.from({ length: initialRowCount }, (_, i) => i));
  }, [table.defaultRows, formData.tableRows]);

  // Handle adding a new row
  const handleAddRow = () => {
    if (table.maxRows && rows.length >= table.maxRows) {
      return;
    }

    setRows([...rows, rows.length]);

    // Update form data with new row count
    onChange('tableRows', rows.length + 1);
  };

  // Handle removing a row
  const handleRemoveRow = (index: number) => {
    if (rows.length <= (table.minRows || 1)) {
      return;
    }

    const newRows = rows.filter((_, i) => i !== index);
    setRows(newRows);

    // Update form data with new row count
    onChange('tableRows', newRows.length);

    // Remove data for the deleted row
    const newFormData = { ...formData };
    table.columns.forEach(column => {
      const fieldName = `${column.field}_${index}`;
      delete newFormData[fieldName];
    });

    // Shift data for rows after the deleted row
    for (let i = index; i < rows.length - 1; i++) {
      table.columns.forEach(column => {
        const currentField = `${column.field}_${i + 1}`;
        const newField = `${column.field}_${i}`;
        newFormData[newField] = newFormData[currentField];
        delete newFormData[currentField];
      });
    }

    // Update all form data at once
    Object.keys(newFormData).forEach(key => {
      onChange(key, newFormData[key]);
    });
  };

  // Handle change for a table cell
  const handleCellChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>, rowIndex: number, column: TableColumn) => {
    const { value, type, checked } = e.target as HTMLInputElement;
    const fieldName = `${column.field}_${rowIndex}`;

    if (type === 'checkbox') {
      onChange(fieldName, checked);
    } else {
      onChange(fieldName, value);
    }
  };

  // Handle blur for a table cell
  const handleCellBlur = (_e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>, rowIndex: number, column: TableColumn) => {
    if (onBlur) {
      const fieldName = `${column.field}_${rowIndex}`;
      onBlur(fieldName);
    }
  };

  // Render a table cell based on column type
  const renderCell = (rowIndex: number, column: TableColumn) => {
    const fieldName = `${column.field}_${rowIndex}`;
    const value = formData[fieldName] || '';
    const error = errors[fieldName];

    // Generate CSS classes
    const baseClasses = 'w-full px-2 py-1 border-0 focus:ring-0 focus:outline-none';
    const errorClasses = error ? 'bg-red-50' : '';

    switch (column.type) {
      case 'text':
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => handleCellChange(e, rowIndex, column)}
            onBlur={(e) => handleCellBlur(e, rowIndex, column)}
            disabled={disabled}
            className={`${baseClasses} ${errorClasses}`}
          />
        );

      case 'number':
        return (
          <input
            type="number"
            value={value}
            onChange={(e) => handleCellChange(e, rowIndex, column)}
            onBlur={(e) => handleCellBlur(e, rowIndex, column)}
            disabled={disabled}
            className={`${baseClasses} ${errorClasses}`}
            step="any"
          />
        );

      case 'temperature':
        return (
          <div className="relative">
            <input
              type="number"
              value={value}
              onChange={(e) => handleCellChange(e, rowIndex, column)}
              onBlur={(e) => handleCellBlur(e, rowIndex, column)}
              disabled={disabled}
              className={`${baseClasses} ${errorClasses} pr-6`}
              step="0.1"
            />
            <span className="absolute right-2 top-1 text-gray-500 text-sm">°F</span>
          </div>
        );

      case 'date':
        return (
          <input
            type="date"
            value={value}
            onChange={(e) => handleCellChange(e, rowIndex, column)}
            onBlur={(e) => handleCellBlur(e, rowIndex, column)}
            disabled={disabled}
            className={`${baseClasses} ${errorClasses}`}
          />
        );

      case 'time':
        return (
          <input
            type="time"
            value={value}
            onChange={(e) => handleCellChange(e, rowIndex, column)}
            onBlur={(e) => handleCellBlur(e, rowIndex, column)}
            disabled={disabled}
            className={`${baseClasses} ${errorClasses}`}
          />
        );

      case 'checkbox':
        return (
          <div className="flex justify-center">
            <input
              type="checkbox"
              checked={value === true}
              onChange={(e) => handleCellChange(e, rowIndex, column)}
              onBlur={(e) => handleCellBlur(e, rowIndex, column)}
              disabled={disabled}
              className="h-4 w-4 text-blue-600 rounded focus:ring-blue-500"
            />
          </div>
        );

      case 'select':
        return (
          <select
            value={value}
            onChange={(e) => handleCellChange(e, rowIndex, column)}
            onBlur={(e) => handleCellBlur(e, rowIndex, column)}
            disabled={disabled}
            className={`${baseClasses} ${errorClasses}`}
          >
            <option value="">Select</option>
            {column.options?.map((option: FieldOption) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        );

      case 'yesno':
        return (
          <select
            value={value}
            onChange={(e) => handleCellChange(e, rowIndex, column)}
            onBlur={(e) => handleCellBlur(e, rowIndex, column)}
            disabled={disabled}
            className={`${baseClasses} ${errorClasses}`}
          >
            <option value="">Select</option>
            <option value="yes" className="text-green-700">Yes</option>
            <option value="no" className="text-red-700">No</option>
          </select>
        );

      case 'initials':
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => handleCellChange(e, rowIndex, column)}
            onBlur={(e) => handleCellBlur(e, rowIndex, column)}
            disabled={disabled}
            className={`${baseClasses} ${errorClasses}`}
            maxLength={3}
            placeholder="Initials"
          />
        );

      default:
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => handleCellChange(e, rowIndex, column)}
            onBlur={(e) => handleCellBlur(e, rowIndex, column)}
            disabled={disabled}
            className={`${baseClasses} ${errorClasses}`}
          />
        );
    }
  };

  // Generate table style
  const getTableStyle = () => {
    if (!table.style) return {};

    const styles: React.CSSProperties = {};

    if (table.style.backgroundColor) styles.backgroundColor = table.style.backgroundColor;
    if (table.style.border) styles.border = table.style.border;

    return styles;
  };

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200 border" style={getTableStyle()}>
        <thead className="bg-gray-50">
          <tr>
            {table.columns.map((column, index) => (
              <th
                key={index}
                scope="col"
                className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                style={{
                  width: column.width || 'auto',
                  ...(column.style || {})
                }}
              >
                {column.header}
              </th>
            ))}
            {table.allowDeleteRows && <th className="w-10"></th>}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {rows.map((rowIndex) => (
            <tr key={rowIndex} className={rowIndex % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
              {table.columns.map((column, colIndex) => (
                <td key={colIndex} className="px-1 py-1 whitespace-nowrap text-sm">
                  {renderCell(rowIndex, column)}
                  {errors[`${column.field}_${rowIndex}`] && (
                    <div className="text-xs text-red-500 mt-1">
                      {errors[`${column.field}_${rowIndex}`]}
                    </div>
                  )}
                </td>
              ))}
              {table.allowDeleteRows && (
                <td className="px-1 py-1 whitespace-nowrap text-sm text-right">
                  <button
                    type="button"
                    onClick={() => handleRemoveRow(rowIndex)}
                    disabled={disabled || rows.length <= (table.minRows || 1)}
                    className="text-red-600 hover:text-red-900 disabled:text-gray-400"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {table.allowAddRows && (
        <div className="mt-2">
          <button
            type="button"
            onClick={handleAddRow}
            disabled={disabled || (table.maxRows ? rows.length >= table.maxRows : false)}
            className="inline-flex items-center px-3 py-1 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-gray-400"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
            </svg>
            Add Row
          </button>
        </div>
      )}
    </div>
  );
};

export default FormTable;
