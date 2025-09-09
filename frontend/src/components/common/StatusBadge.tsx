import React from 'react';
import { statusUtils } from '../../utils/commonUtils';

interface StatusBadgeProps {
  status: string;
  type?: 'status' | 'priority' | 'compliance';
  value?: number; // For compliance type
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Reusable Status Badge Component
 * Eliminates duplicate status badge code across the application
 */
const StatusBadge: React.FC<StatusBadgeProps> = ({ 
  status, 
  type = 'status', 
  value, 
  size = 'md',
  className = '' 
}) => {
  const getColorClass = () => {
    switch (type) {
      case 'priority':
        return statusUtils.getPriorityColor(status);
      case 'compliance':
        return value !== undefined ? statusUtils.getComplianceColor(value) : statusUtils.getStatusColor(status);
      default:
        return statusUtils.getStatusColor(status);
    }
  };

  const getSizeClass = () => {
    switch (size) {
      case 'sm':
        return 'px-2 py-1 text-xs';
      case 'lg':
        return 'px-4 py-2 text-sm';
      default:
        return 'px-3 py-1 text-sm';
    }
  };

  const displayText = type === 'compliance' && value !== undefined 
    ? `${value.toFixed(1)}%` 
    : status.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());

  return (
    <span 
      className={`
        inline-flex items-center font-medium rounded-full
        ${getSizeClass()}
        ${getColorClass()}
        ${className}
      `}
    >
      {displayText}
    </span>
  );
};

export default StatusBadge;
