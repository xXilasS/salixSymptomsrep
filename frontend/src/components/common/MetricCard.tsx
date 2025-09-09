import React from 'react';
import { formatUtils } from '../../utils/commonUtils';

interface MetricCardProps {
  title: string;
  value: string | number;
  icon?: string;
  trend?: {
    value: number;
    direction: 'up' | 'down';
    isGood?: boolean;
  };
  color?: 'blue' | 'green' | 'red' | 'yellow' | 'purple' | 'gray' | 'orange';
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  className?: string;
  loading?: boolean;
}

/**
 * Reusable Metric Card Component
 * Eliminates duplicate metric display code across dashboards and reports
 */
const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  icon,
  trend,
  color = 'blue',
  size = 'md',
  onClick,
  className = '',
  loading = false
}) => {
  const getColorClasses = () => {
    const colors = {
      blue: 'bg-blue-50 border-blue-200 text-blue-900',
      green: 'bg-green-50 border-green-200 text-green-900',
      red: 'bg-red-50 border-red-200 text-red-900',
      yellow: 'bg-yellow-50 border-yellow-200 text-yellow-900',
      purple: 'bg-purple-50 border-purple-200 text-purple-900',
      gray: 'bg-gray-50 border-gray-200 text-gray-900',
      orange: 'bg-orange-50 border-orange-200 text-orange-900',
    };
    return colors[color];
  };

  const getIconColorClass = () => {
    const colors = {
      blue: 'text-blue-600',
      green: 'text-green-600',
      red: 'text-red-600',
      yellow: 'text-yellow-600',
      purple: 'text-purple-600',
      gray: 'text-gray-600',
      orange: 'text-orange-600',
    };
    return colors[color];
  };

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return {
          container: 'p-4',
          title: 'text-sm',
          value: 'text-xl',
          icon: 'text-lg'
        };
      case 'lg':
        return {
          container: 'p-8',
          title: 'text-lg',
          value: 'text-4xl',
          icon: 'text-3xl'
        };
      default:
        return {
          container: 'p-6',
          title: 'text-base',
          value: 'text-3xl',
          icon: 'text-2xl'
        };
    }
  };

  const sizeClasses = getSizeClasses();

  const formatValue = (val: string | number) => {
    if (typeof val === 'number') {
      if (val > 1000000) return formatUtils.compactNumber(val);
      return val.toLocaleString();
    }
    return val;
  };

  const getTrendIcon = () => {
    if (!trend) return null;

    const isPositive = trend.direction === 'up';
    const isGoodTrend = trend.isGood !== undefined ? trend.isGood : isPositive;

    return (
      <div className={`flex items-center text-sm ${
        isGoodTrend ? 'text-green-600' : 'text-red-600'
      }`}>
        <i className={`fas fa-arrow-${trend.direction} mr-1`}></i>
        <span>{Math.abs(trend.value)}%</span>
      </div>
    );
  };

  if (loading) {
    return (
      <div className={`
        border rounded-lg ${sizeClasses.container} ${getColorClasses()} ${className}
        animate-pulse
      `}>
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
            <div className="h-8 bg-gray-300 rounded w-1/2"></div>
          </div>
          {icon && (
            <div className="h-8 w-8 bg-gray-300 rounded"></div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`
        border rounded-lg transition-all duration-200
        ${sizeClasses.container}
        ${getColorClasses()}
        ${onClick ? 'cursor-pointer hover:shadow-md hover:scale-105' : ''}
        ${className}
      `}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <h3 className={`font-medium ${sizeClasses.title} text-gray-600 mb-1`}>
            {title}
          </h3>
          <div className="flex items-end space-x-2">
            <p className={`font-bold ${sizeClasses.value}`}>
              {formatValue(value)}
            </p>
            {getTrendIcon()}
          </div>
        </div>
        {icon && (
          <div className={`${sizeClasses.icon} ${getIconColorClass()}`}>
            <i className={icon}></i>
          </div>
        )}
      </div>
    </div>
  );
};

export default MetricCard;
