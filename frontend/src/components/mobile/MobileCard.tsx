import React from 'react';
import { motion } from 'framer-motion';

interface MobileCardProps {
  title: string;
  subtitle?: string;
  status?: string;
  statusColor?: 'green' | 'yellow' | 'red' | 'blue' | 'gray';
  date?: string;
  icon?: string;
  badge?: number;
  onClick?: () => void;
  children?: React.ReactNode;
  actions?: React.ReactNode;
}

const MobileCard: React.FC<MobileCardProps> = ({
  title,
  subtitle,
  status,
  statusColor = 'gray',
  date,
  icon,
  badge,
  onClick,
  children,
  actions
}) => {
  const statusColors = {
    green: 'bg-green-100 text-green-800 border-green-200',
    yellow: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    red: 'bg-red-100 text-red-800 border-red-200',
    blue: 'bg-blue-100 text-blue-800 border-blue-200',
    gray: 'bg-gray-100 text-gray-800 border-gray-200'
  };

  const iconColors = {
    green: 'text-green-600 bg-green-100',
    yellow: 'text-yellow-600 bg-yellow-100',
    red: 'text-red-600 bg-red-100',
    blue: 'text-blue-600 bg-blue-100',
    gray: 'text-gray-600 bg-gray-100'
  };

  return (
    <motion.div
      whileTap={onClick ? { scale: 0.98 } : undefined}
      className={`w-full bg-white rounded-xl shadow-sm border border-gray-200 mb-4 overflow-hidden ${
        onClick ? 'cursor-pointer hover:shadow-md' : ''
      } transition-all duration-200`}
      onClick={onClick}
    >
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-start space-x-3 flex-1 min-w-0">
            {icon && (
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${iconColors[statusColor]}`}>
                <i className={`${icon} text-xl`}></i>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-gray-900 truncate text-lg">{title}</h3>
              {subtitle && (
                <p className="text-gray-600 text-sm mt-1 line-clamp-2">{subtitle}</p>
              )}
            </div>
          </div>
          
          {badge && badge > 0 && (
            <span className="bg-red-500 text-white text-xs rounded-full h-6 w-6 flex items-center justify-center flex-shrink-0 ml-2">
              {badge > 99 ? '99+' : badge}
            </span>
          )}
        </div>

        {/* Content */}
        {children && (
          <div className="mb-3">
            {children}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {status && (
              <span className={`px-3 py-1 rounded-full text-xs font-medium border ${statusColors[statusColor]}`}>
                {status}
              </span>
            )}
            {date && (
              <span className="text-gray-500 text-sm flex items-center">
                <i className="fas fa-clock mr-1"></i>
                {date}
              </span>
            )}
          </div>
          
          {actions && (
            <div className="flex items-center space-x-2">
              {actions}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default MobileCard;
