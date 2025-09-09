import React from 'react';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'large'; // Added 'large' for backward compatibility
  color?: 'blue' | 'green' | 'red' | 'yellow' | 'gray';
  text?: string;
  fullScreen?: boolean;
  className?: string;
}

/**
 * Reusable Loading Spinner Component
 * Provides consistent loading states across the application
 */
const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  color = 'blue',
  text,
  fullScreen = false,
  className = ''
}) => {
  const getSizeClass = () => {
    switch (size) {
      case 'sm': return 'w-4 h-4';
      case 'lg': return 'w-8 h-8';
      case 'xl': return 'w-12 h-12';
      case 'large': return 'w-12 h-12'; // Map 'large' to 'xl' size
      default: return 'w-6 h-6';
    }
  };

  const getColorClass = () => {
    switch (color) {
      case 'green': return 'text-green-600';
      case 'red': return 'text-red-600';
      case 'yellow': return 'text-yellow-600';
      case 'gray': return 'text-gray-600';
      default: return 'text-blue-600';
    }
  };

  const getTextSizeClass = () => {
    switch (size) {
      case 'sm': return 'text-sm';
      case 'lg': return 'text-lg';
      case 'xl': return 'text-xl';
      case 'large': return 'text-xl'; // Map 'large' to 'xl' text size
      default: return 'text-base';
    }
  };

  const spinner = (
    <div className={`flex items-center justify-center ${className}`}>
      <div className="flex flex-col items-center space-y-2">
        <div className={`animate-spin ${getSizeClass()} ${getColorClass()}`}>
          <i className="fas fa-spinner"></i>
        </div>
        {text && (
          <p className={`${getTextSizeClass()} ${getColorClass()} font-medium`}>
            {text}
          </p>
        )}
      </div>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-white bg-opacity-75 flex items-center justify-center z-50">
        {spinner}
      </div>
    );
  }

  return spinner;
};

export default LoadingSpinner;
