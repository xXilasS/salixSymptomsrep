import React, { useState, useEffect } from 'react';

export interface AlertProps {
  type: 'success' | 'error' | 'warning' | 'info' | 'access-denied';
  title: string;
  message: string;
  duration?: number; // Auto-dismiss after this many milliseconds
  onClose?: () => void;
  actionButton?: {
    text: string;
    onClick: () => void;
  };
  persistent?: boolean; // Don't auto-dismiss
}

const EnhancedAlert: React.FC<AlertProps> = ({
  type,
  title,
  message,
  duration = 5000,
  onClose,
  actionButton,
  persistent = false
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    // Start entrance animation
    setIsAnimating(true);

    // Auto-dismiss if not persistent
    if (!persistent && duration > 0) {
      const timer = setTimeout(() => {
        handleClose();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [duration, persistent]);

  const handleClose = () => {
    setIsAnimating(false);
    setTimeout(() => {
      setIsVisible(false);
      onClose?.();
    }, 300); // Wait for exit animation
  };

  const getAlertStyles = () => {
    const baseStyles = "relative overflow-hidden rounded-lg border shadow-lg";

    switch (type) {
      case 'success':
        return `${baseStyles} bg-green-50 border-green-200 text-green-800`;
      case 'error':
      case 'access-denied':
        return `${baseStyles} bg-red-50 border-red-200 text-red-800`;
      case 'warning':
        return `${baseStyles} bg-yellow-50 border-yellow-200 text-yellow-800`;
      case 'info':
        return `${baseStyles} bg-blue-50 border-blue-200 text-blue-800`;
      default:
        return `${baseStyles} bg-gray-50 border-gray-200 text-gray-800`;
    }
  };

  const getIconStyles = () => {
    switch (type) {
      case 'success':
        return "text-green-600";
      case 'error':
      case 'access-denied':
        return "text-red-600";
      case 'warning':
        return "text-yellow-600";
      case 'info':
        return "text-blue-600";
      default:
        return "text-gray-600";
    }
  };

  const getIcon = () => {
    switch (type) {
      case 'success':
        return 'fas fa-check-circle';
      case 'error':
        return 'fas fa-times-circle';
      case 'access-denied':
        return 'fas fa-shield-alt';
      case 'warning':
        return 'fas fa-exclamation-triangle';
      case 'info':
        return 'fas fa-info-circle';
      default:
        return 'fas fa-bell';
    }
  };

  const getProgressBarColor = () => {
    switch (type) {
      case 'success':
        return 'bg-green-400';
      case 'error':
      case 'access-denied':
        return 'bg-red-400';
      case 'warning':
        return 'bg-yellow-400';
      case 'info':
        return 'bg-blue-400';
      default:
        return 'bg-gray-400';
    }
  };

  if (!isVisible) return null;

  return (
    <div
      className={`
        ${getAlertStyles()}
        transform transition-all duration-300 ease-in-out
        ${isAnimating
          ? 'translate-x-0 opacity-100 scale-100'
          : 'translate-x-full opacity-0 scale-95'
        }
      `}
      style={{
        animation: isAnimating
          ? 'slideInRight 0.3s ease-out, pulse 2s infinite'
          : 'slideOutRight 0.3s ease-in'
      }}
    >
      {/* Progress bar for auto-dismiss */}
      {!persistent && duration > 0 && (
        <div className="absolute top-0 left-0 h-1 bg-gray-200 w-full">
          <div
            className={`h-full ${getProgressBarColor()} transition-all ease-linear`}
            style={{
              width: '100%',
              animation: `shrink ${duration}ms linear`
            }}
          />
        </div>
      )}

      <div className="p-4">
        <div className="flex items-start">
          {/* Icon with animation */}
          <div className={`flex-shrink-0 ${getIconStyles()}`}>
            <i
              className={`${getIcon()} text-xl`}
              style={{
                animation: type === 'access-denied'
                  ? 'shake 0.5s ease-in-out'
                  : 'bounce 1s ease-in-out'
              }}
            />
          </div>

          {/* Content */}
          <div className="ml-3 flex-1">
            <h3 className="text-sm font-bold mb-1">
              {title}
            </h3>
            <p className="text-sm opacity-90">
              {message}
            </p>

            {/* Action button */}
            {actionButton && (
              <div className="mt-3">
                <button
                  onClick={actionButton.onClick}
                  className={`
                    text-xs font-medium px-3 py-1 rounded-md transition-colors duration-200
                    ${type === 'success' ? 'bg-green-100 hover:bg-green-200 text-green-800' : ''}
                    ${type === 'error' || type === 'access-denied' ? 'bg-red-100 hover:bg-red-200 text-red-800' : ''}
                    ${type === 'warning' ? 'bg-yellow-100 hover:bg-yellow-200 text-yellow-800' : ''}
                    ${type === 'info' ? 'bg-blue-100 hover:bg-blue-200 text-blue-800' : ''}
                  `}
                >
                  {actionButton.text}
                </button>
              </div>
            )}
          </div>

          {/* Close button */}
          <div className="ml-4 flex-shrink-0">
            <button
              onClick={handleClose}
              className={`
                inline-flex rounded-md p-1.5 transition-colors duration-200
                ${getIconStyles()} hover:bg-black hover:bg-opacity-10
              `}
            >
              <i className="fas fa-times text-sm" />
            </button>
          </div>
        </div>
      </div>

      {/* CSS animations */}
      <style>{`
        @keyframes slideInRight {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }

        @keyframes slideOutRight {
          from {
            transform: translateX(0);
            opacity: 1;
          }
          to {
            transform: translateX(100%);
            opacity: 0;
          }
        }

        @keyframes shrink {
          from {
            width: 100%;
          }
          to {
            width: 0%;
          }
        }

        @keyframes bounce {
          0%, 20%, 53%, 80%, 100% {
            transform: translate3d(0, 0, 0);
          }
          40%, 43% {
            transform: translate3d(0, -8px, 0);
          }
          70% {
            transform: translate3d(0, -4px, 0);
          }
          90% {
            transform: translate3d(0, -2px, 0);
          }
        }

        @keyframes shake {
          0%, 100% {
            transform: translateX(0);
          }
          10%, 30%, 50%, 70%, 90% {
            transform: translateX(-2px);
          }
          20%, 40%, 60%, 80% {
            transform: translateX(2px);
          }
        }

        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.8;
          }
        }
      `}</style>
    </div>
  );
};

export default EnhancedAlert;
