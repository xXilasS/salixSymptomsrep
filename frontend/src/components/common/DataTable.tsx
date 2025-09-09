import React, { useState } from 'react';
import { arrayUtils, dateUtils } from '../../utils/commonUtils';
import StatusBadge from './StatusBadge';

interface Column {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (value: any, row: any) => React.ReactNode;
  width?: string;
  align?: 'left' | 'center' | 'right';
}

interface DataTableProps {
  data: any[];
  columns: Column[];
  loading?: boolean;
  emptyMessage?: string;
  onRowClick?: (row: any) => void;
  className?: string;
  striped?: boolean;
  hoverable?: boolean;
}

/**
 * Reusable Data Table Component
 * Eliminates duplicate table code and provides consistent styling
 */
const DataTable: React.FC<DataTableProps> = ({
  data,
  columns,
  loading = false,
  emptyMessage = 'No data available',
  onRowClick,
  className = '',
  striped = true,
  hoverable = true
}) => {
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: 'asc' | 'desc';
  } | null>(null);

  const handleSort = (key: string) => {
    const column = columns.find(col => col.key === key);
    if (!column?.sortable) return;

    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }

    setSortConfig({ key, direction });
  };

  const sortedData = React.useMemo(() => {
    if (!sortConfig) return data;
    return arrayUtils.sortBy(data, sortConfig.key as keyof any, sortConfig.direction);
  }, [data, sortConfig]);

  const renderCellValue = (column: Column, row: any) => {
    const value = row[column.key];
    
    if (column.render) {
      return column.render(value, row);
    }

    // Auto-format common data types
    if (value === null || value === undefined) return '-';
    
    // Date formatting
    if (column.key.includes('Date') || column.key.includes('At')) {
      return dateUtils.formatDateTime(value);
    }
    
    // Status formatting
    if (column.key === 'status') {
      return <StatusBadge status={value} />;
    }
    
    // Boolean formatting
    if (typeof value === 'boolean') {
      return value ? '✅' : '❌';
    }
    
    return value;
  };

  const getSortIcon = (columnKey: string) => {
    if (!sortConfig || sortConfig.key !== columnKey) {
      return <i className="fas fa-sort text-gray-400 ml-1"></i>;
    }
    
    return sortConfig.direction === 'asc' 
      ? <i className="fas fa-sort-up text-blue-600 ml-1"></i>
      : <i className="fas fa-sort-down text-blue-600 ml-1"></i>;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="flex items-center space-x-2">
          <i className="fas fa-spinner fa-spin text-blue-600"></i>
          <span className="text-gray-600">Loading...</span>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="text-center py-12">
        <i className="fas fa-inbox text-gray-400 text-4xl mb-4"></i>
        <p className="text-gray-600">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={`overflow-x-auto ${className}`}>
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                className={`
                  px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider
                  ${column.align === 'center' ? 'text-center' : column.align === 'right' ? 'text-right' : 'text-left'}
                  ${column.sortable ? 'cursor-pointer hover:bg-gray-100 select-none' : ''}
                `}
                style={{ width: column.width }}
                onClick={() => column.sortable && handleSort(column.key)}
              >
                <div className="flex items-center">
                  {column.label}
                  {column.sortable && getSortIcon(column.key)}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={`bg-white divide-y divide-gray-200 ${striped ? '' : ''}`}>
          {sortedData.map((row, index) => {
            // Generate a unique key for each row
            const uniqueKey = row.id || row._id || row.category || row.templateTitle || row.userName || `row-${index}`;
            return (
              <tr
                key={uniqueKey}
                className={`
                  ${striped && index % 2 === 1 ? 'bg-gray-50' : 'bg-white'}
                  ${hoverable ? 'hover:bg-gray-100' : ''}
                  ${onRowClick ? 'cursor-pointer' : ''}
                  transition-colors duration-150
                `}
                onClick={() => onRowClick && onRowClick(row)}
              >
              {columns.map((column) => (
                <td
                  key={`${uniqueKey}-${column.key}`}
                  className={`
                    px-6 py-4 whitespace-nowrap text-sm text-gray-900
                    ${column.align === 'center' ? 'text-center' : column.align === 'right' ? 'text-right' : 'text-left'}
                  `}
                >
                  {renderCellValue(column, row)}
                </td>
              ))}
            </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default DataTable;
