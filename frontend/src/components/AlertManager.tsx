import React, { useState, useEffect } from 'react';
import EnhancedAlert, { type AlertProps } from './EnhancedAlert';

interface Alert extends Omit<AlertProps, 'onClose'> {
  id: string;
}

interface AlertManagerProps {
  maxAlerts?: number;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
}

const AlertManager: React.FC<AlertManagerProps> = ({
  maxAlerts = 5,
  position = 'top-right'
}) => {
  const [alerts, setAlerts] = useState<Alert[]>([]);

  // Listen for global alert events
  useEffect(() => {
    const handleAlert = (event: CustomEvent<Omit<Alert, 'id'>>) => {
      addAlert(event.detail);
    };

    window.addEventListener('showAlert', handleAlert as EventListener);

    return () => {
      window.removeEventListener('showAlert', handleAlert as EventListener);
    };
  }, []);

  const addAlert = (alertData: Omit<Alert, 'id'>) => {
    const newAlert: Alert = {
      ...alertData,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9)
    };

    setAlerts(prev => {
      const updated = [newAlert, ...prev];
      // Keep only the most recent alerts
      return updated.slice(0, maxAlerts);
    });
  };

  const removeAlert = (id: string) => {
    setAlerts(prev => prev.filter(alert => alert.id !== id));
  };

  const getPositionClasses = () => {
    switch (position) {
      case 'top-left':
        return 'top-4 left-4';
      case 'bottom-right':
        return 'bottom-4 right-4';
      case 'bottom-left':
        return 'bottom-4 left-4';
      case 'top-right':
      default:
        return 'top-4 right-4';
    }
  };

  if (alerts.length === 0) return null;

  return (
    <div
      className={`fixed ${getPositionClasses()} z-50 space-y-3 max-w-sm w-full`}
      style={{ pointerEvents: 'none' }}
    >
      {alerts.map((alert) => (
        <div key={alert.id} style={{ pointerEvents: 'auto' }}>
          <EnhancedAlert
            {...alert}
            onClose={() => removeAlert(alert.id)}
          />
        </div>
      ))}
    </div>
  );
};

// Global alert function
export const showAlert = (alert: Omit<Alert, 'id'>) => {
  const event = new CustomEvent('showAlert', { detail: alert });
  window.dispatchEvent(event);
};

// Convenience functions for different alert types
export const showSuccessAlert = (title: string, message: string, actionButton?: AlertProps['actionButton']) => {
  showAlert({ type: 'success', title, message, actionButton });
};

export const showErrorAlert = (title: string, message: string, actionButton?: AlertProps['actionButton']) => {
  showAlert({ type: 'error', title, message, actionButton });
};

export const showWarningAlert = (title: string, message: string, actionButton?: AlertProps['actionButton']) => {
  showAlert({ type: 'warning', title, message, actionButton });
};

export const showInfoAlert = (title: string, message: string, actionButton?: AlertProps['actionButton']) => {
  showAlert({ type: 'info', title, message, actionButton });
};

export const showAccessDeniedAlert = (userRole: string, route: string) => {
  showAlert({
    type: 'access-denied',
    title: 'Access Denied',
    message: `${userRole} does not have access to this route: ${route}`,
    persistent: true,
    actionButton: {
      text: 'Contact Admin',
      onClick: () => {
        // Could open a contact form or redirect to help
        console.log('Contact admin clicked');
      }
    }
  });
};

export const showAuthorizationErrorAlert = (message: string) => {
  showAlert({
    type: 'access-denied',
    title: 'Authorization Error',
    message: message || 'You are not authorized to perform this action. Please check your permissions or contact your administrator.',
    persistent: true,
    actionButton: {
      text: 'Contact Support',
      onClick: () => {
        console.log('Contact support clicked');
      }
    }
  });
};

export default AlertManager;
