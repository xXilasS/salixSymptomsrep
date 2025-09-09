import React, { createContext, useContext, useState, ReactNode } from 'react';
import ModernAlert from '../components/ModernAlert';

interface AlertAction {
  text: string;
  onClick: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
}

interface AlertConfig {
  type: 'success' | 'error' | 'warning' | 'info' | 'confirm';
  title: string;
  message: string;
  actions?: AlertAction[];
  autoClose?: number;
}

interface AlertContextType {
  showAlert: (config: AlertConfig) => void;
  showSuccess: (title: string, message: string, autoClose?: number) => void;
  showError: (title: string, message: string) => void;
  showWarning: (title: string, message: string) => void;
  showInfo: (title: string, message: string, autoClose?: number) => void;
  showConfirm: (title: string, message: string, onConfirm: () => void, onCancel?: () => void) => void;
}

const AlertContext = createContext<AlertContextType | undefined>(undefined);

export const useAlert = () => {
  const context = useContext(AlertContext);
  if (!context) {
    throw new Error('useAlert must be used within an AlertProvider');
  }
  return context;
};

interface AlertProviderProps {
  children: ReactNode;
}

export const AlertProvider: React.FC<AlertProviderProps> = ({ children }) => {
  const [alertConfig, setAlertConfig] = useState<AlertConfig | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const showAlert = (config: AlertConfig) => {
    setAlertConfig(config);
    setIsOpen(true);
  };

  const closeAlert = () => {
    setIsOpen(false);
    setTimeout(() => {
      setAlertConfig(null);
    }, 150);
  };

  const showSuccess = (title: string, message: string, autoClose: number = 3000) => {
    showAlert({
      type: 'success',
      title,
      message,
      autoClose
    });
  };

  const showError = (title: string, message: string) => {
    showAlert({
      type: 'error',
      title,
      message
    });
  };

  const showWarning = (title: string, message: string) => {
    showAlert({
      type: 'warning',
      title,
      message
    });
  };

  const showInfo = (title: string, message: string, autoClose: number = 5000) => {
    showAlert({
      type: 'info',
      title,
      message,
      autoClose
    });
  };

  const showConfirm = (
    title: string, 
    message: string, 
    onConfirm: () => void, 
    onCancel?: () => void
  ) => {
    showAlert({
      type: 'confirm',
      title,
      message,
      actions: [
        {
          text: 'Cancel',
          onClick: onCancel || (() => {}),
          variant: 'secondary'
        },
        {
          text: 'Confirm',
          onClick: onConfirm,
          variant: 'primary'
        }
      ]
    });
  };

  const contextValue: AlertContextType = {
    showAlert,
    showSuccess,
    showError,
    showWarning,
    showInfo,
    showConfirm
  };

  return (
    <AlertContext.Provider value={contextValue}>
      {children}
      {alertConfig && (
        <ModernAlert
          isOpen={isOpen}
          onClose={closeAlert}
          type={alertConfig.type}
          title={alertConfig.title}
          message={alertConfig.message}
          actions={alertConfig.actions}
          autoClose={alertConfig.autoClose}
        />
      )}
    </AlertContext.Provider>
  );
};
