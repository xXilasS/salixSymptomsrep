// Advanced DataGrid with Compound Component Pattern
// Features: Virtual scrolling, column resizing, sorting, filtering, row selection

import React, { createContext, useContext, useMemo, useCallback, useState } from 'react';
import { FixedSizeList as List } from 'react-window';

// Advanced DataGrid Context
interface DataGridContextValue {
  data: any[];
  columns: Column[];
  selectedRows: Set<string>;
  sortConfig: SortConfig | null;
  filterConfig: FilterConfig;
  onRowSelect: (id: string, selected: boolean) => void;
  onSort: (columnId: string) => void;
  onFilter: (columnId: string, value: any) => void;
  getRowId: (row: any) => string;
}

const DataGridContext = createContext<DataGridContextValue | null>(null);

interface Column {
  id: string;
  header: string;
  accessor: string | ((row: any) => any);
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  sortable?: boolean;
  filterable?: boolean;
  resizable?: boolean;
  render?: (value: any, row: any) => React.ReactNode;
  filterType?: 'text' | 'select' | 'date' | 'number';
  filterOptions?: { label: string; value: any }[];
}

interface SortConfig {
  columnId: string;
  direction: 'asc' | 'desc';
}

interface FilterConfig {
  [columnId: string]: any;
}

interface DataGridProps {
  data: any[];
  columns: Column[];
  height?: number;
  rowHeight?: number;
  getRowId?: (row: any) => string;
  onRowClick?: (row: any) => void;
  onRowSelect?: (selectedRows: any[]) => void;
  virtualScrolling?: boolean;
  resizableColumns?: boolean;
  sortable?: boolean;
  filterable?: boolean;
  selectable?: boolean;
  children?: React.ReactNode;
}

// Main DataGrid Component
export const DataGrid: React.FC<DataGridProps> & {
  Header: typeof DataGridHeader;
  Body: typeof DataGridBody;
  Row: typeof DataGridRow;
  Cell: typeof DataGridCell;
  Toolbar: typeof DataGridToolbar;
} = ({
  data,
  columns,
  height = 400,
  rowHeight = 50,
  getRowId = (row) => row.id || row._id,
  onRowClick,
  onRowSelect,
  virtualScrolling = true,
  children,
}) => {
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [sortConfig, setSortConfig] = useState<SortConfig | null>(null);
  const [filterConfig, setFilterConfig] = useState<FilterConfig>({});
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({});

  // Advanced data processing with memoization
  const processedData = useMemo(() => {
    let result = [...data];

    // Apply filters
    Object.entries(filterConfig).forEach(([columnId, filterValue]) => {
      if (filterValue !== undefined && filterValue !== '') {
        const column = columns.find(col => col.id === columnId);
        if (column) {
          result = result.filter(row => {
            const value = typeof column.accessor === 'function'
              ? column.accessor(row)
              : row[column.accessor];

            if (column.filterType === 'text') {
              return String(value).toLowerCase().includes(String(filterValue).toLowerCase());
            } else if (column.filterType === 'select') {
              return value === filterValue;
            } else if (column.filterType === 'number') {
              return Number(value) === Number(filterValue);
            }

            return true;
          });
        }
      }
    });

    // Apply sorting
    if (sortConfig) {
      const column = columns.find(col => col.id === sortConfig.columnId);
      if (column) {
        result.sort((a, b) => {
          const aValue = typeof column.accessor === 'function'
            ? column.accessor(a)
            : a[column.accessor];
          const bValue = typeof column.accessor === 'function'
            ? column.accessor(b)
            : b[column.accessor];

          if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
          if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
          return 0;
        });
      }
    }

    return result;
  }, [data, filterConfig, sortConfig, columns]);

  const handleRowSelect = useCallback((id: string, selected: boolean) => {
    setSelectedRows(prev => {
      const newSet = new Set(prev);
      if (selected) {
        newSet.add(id);
      } else {
        newSet.delete(id);
      }

      if (onRowSelect) {
        const selectedData = processedData.filter(row => newSet.has(getRowId(row)));
        onRowSelect(selectedData);
      }

      return newSet;
    });
  }, [processedData, getRowId, onRowSelect]);

  const handleSort = useCallback((columnId: string) => {
    setSortConfig(prev => {
      if (prev?.columnId === columnId) {
        return prev.direction === 'asc'
          ? { columnId, direction: 'desc' }
          : null;
      }
      return { columnId, direction: 'asc' };
    });
  }, []);

  const handleFilter = useCallback((columnId: string, value: any) => {
    setFilterConfig(prev => ({
      ...prev,
      [columnId]: value,
    }));
  }, []);

  const contextValue: DataGridContextValue = {
    data: processedData,
    columns,
    selectedRows,
    sortConfig,
    filterConfig,
    onRowSelect: handleRowSelect,
    onSort: handleSort,
    onFilter: handleFilter,
    getRowId,
  };

  return (
    <DataGridContext.Provider value={contextValue}>
      <div className="advanced-data-grid border border-gray-200 rounded-lg overflow-hidden">
        {children || (
          <>
            <DataGridToolbar />
            <DataGridHeader />
            <DataGridBody height={height} rowHeight={rowHeight} virtualScrolling={virtualScrolling} />
          </>
        )}
      </div>
    </DataGridContext.Provider>
  );
};

// DataGrid Header Component
const DataGridHeader: React.FC = () => {
  const context = useContext(DataGridContext);
  if (!context) throw new Error('DataGridHeader must be used within DataGrid');

  const { columns, sortConfig, onSort, onFilter, filterConfig } = context;

  return (
    <div className="bg-gray-50 border-b border-gray-200">
      <div className="flex">
        {columns.map((column) => (
          <div
            key={column.id}
            className="flex-1 px-4 py-3 border-r border-gray-200 last:border-r-0"
            style={{
              width: column.width,
              minWidth: column.minWidth || 100,
              maxWidth: column.maxWidth,
            }}
          >
            {/* Column Header */}
            <div className="flex items-center justify-between">
              <button
                onClick={() => column.sortable && onSort(column.id)}
                className={`font-medium text-left ${
                  column.sortable ? 'hover:text-blue-600 cursor-pointer' : ''
                }`}
              >
                {column.header}
                {column.sortable && sortConfig?.columnId === column.id && (
                  <i className={`ml-1 fas fa-sort-${sortConfig.direction === 'asc' ? 'up' : 'down'}`} />
                )}
              </button>
            </div>

            {/* Column Filter */}
            {column.filterable && (
              <div className="mt-2">
                {column.filterType === 'select' ? (
                  <select
                    value={filterConfig[column.id] || ''}
                    onChange={(e) => onFilter(column.id, e.target.value)}
                    className="w-full text-xs border border-gray-300 rounded px-2 py-1"
                  >
                    <option value="">All</option>
                    {column.filterOptions?.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={column.filterType || 'text'}
                    value={filterConfig[column.id] || ''}
                    onChange={(e) => onFilter(column.id, e.target.value)}
                    placeholder={`Filter ${column.header.toLowerCase()}...`}
                    className="w-full text-xs border border-gray-300 rounded px-2 py-1"
                  />
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// DataGrid Body with Virtual Scrolling
const DataGridBody: React.FC<{
  height: number;
  rowHeight: number;
  virtualScrolling: boolean;
}> = ({ height, rowHeight, virtualScrolling }) => {
  const context = useContext(DataGridContext);
  if (!context) throw new Error('DataGridBody must be used within DataGrid');

  const { data } = context;

  if (virtualScrolling && data.length > 100) {
    return (
      <div style={{ height }}>
        <List
          height={height}
          width="100%"
          itemCount={data.length}
          itemSize={rowHeight}
          itemData={data}
        >
          {({ index, style, data: listData }) => (
            <div style={style}>
              <DataGridRow row={listData[index]} index={index} />
            </div>
          )}
        </List>
      </div>
    );
  }

  return (
    <div style={{ height, overflowY: 'auto' }}>
      {data.map((row, index) => (
        <DataGridRow key={context.getRowId(row)} row={row} index={index} />
      ))}
    </div>
  );
};

// DataGrid Row Component
const DataGridRow: React.FC<{ row: any; index: number }> = ({ row, index }) => {
  const context = useContext(DataGridContext);
  if (!context) throw new Error('DataGridRow must be used within DataGrid');

  const { columns, selectedRows, onRowSelect, getRowId } = context;
  const rowId = getRowId(row);
  const isSelected = selectedRows.has(rowId);

  return (
    <div
      className={`flex border-b border-gray-200 hover:bg-gray-50 ${
        isSelected ? 'bg-blue-50' : index % 2 === 0 ? 'bg-white' : 'bg-gray-25'
      }`}
    >
      <div className="flex items-center px-4">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={(e) => onRowSelect(rowId, e.target.checked)}
          className="rounded border-gray-300"
        />
      </div>
      {columns.map((column) => (
        <DataGridCell key={column.id} column={column} row={row} />
      ))}
    </div>
  );
};

// DataGrid Cell Component
const DataGridCell: React.FC<{ column: Column; row: any }> = ({ column, row }) => {
  const value = typeof column.accessor === 'function'
    ? column.accessor(row)
    : row[column.accessor];

  const displayValue = column.render ? column.render(value, row) : value;

  return (
    <div
      className="flex-1 px-4 py-3 border-r border-gray-200 last:border-r-0 truncate"
      style={{
        width: column.width,
        minWidth: column.minWidth || 100,
        maxWidth: column.maxWidth,
      }}
      title={String(value)}
    >
      {displayValue}
    </div>
  );
};

// DataGrid Toolbar Component
const DataGridToolbar: React.FC = () => {
  const context = useContext(DataGridContext);
  if (!context) throw new Error('DataGridToolbar must be used within DataGrid');

  const { data, selectedRows } = context;

  return (
    <div className="bg-white border-b border-gray-200 px-4 py-3">
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-600">
          {data.length} items • {selectedRows.size} selected
        </div>
        <div className="flex space-x-2">
          <button className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700">
            Export
          </button>
          <button className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50">
            Filter
          </button>
        </div>
      </div>
    </div>
  );
};

// Attach compound components
DataGrid.Header = DataGridHeader;
DataGrid.Body = DataGridBody;
DataGrid.Row = DataGridRow;
DataGrid.Cell = DataGridCell;
DataGrid.Toolbar = DataGridToolbar;

export default DataGrid;
