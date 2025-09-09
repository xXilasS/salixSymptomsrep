// Alert Utilities for SOP System
// Provides consistent alert functionality across the application

interface AlertAction {
  text: string;
  onClick: () => void;
}

interface AlertOptions {
  duration?: number;
  action?: AlertAction;
  type?: 'success' | 'error' | 'warning' | 'info';
}

// Global alert manager for modern alerts
let globalAlertManager: any = null;

export const setGlobalAlertManager = (manager: any) => {
  globalAlertManager = manager;
};

export const showSuccessAlert = (
  title: string,
  message: string,
  options?: AlertOptions
): void => {
  if (globalAlertManager) {
    globalAlertManager.showSuccess(title, message, options?.duration);
  } else {
    // Fallback to browser alert
    const alertMessage = `✅ ${title}\n\n${message}`;

    if (options?.action) {
      const result = confirm(`${alertMessage}\n\nClick OK to ${options.action.text}`);
      if (result) {
        options.action.onClick();
      }
    } else {
      alert(alertMessage);
    }
  }
};

export const showErrorAlert = (
  title: string,
  message: string,
  options?: AlertOptions
): void => {
  if (globalAlertManager) {
    globalAlertManager.showError(title, message);
  } else {
    // Fallback to browser alert
    const alertMessage = `❌ ${title}\n\n${message}`;

    if (options?.action) {
      const result = confirm(`${alertMessage}\n\nClick OK to ${options.action.text}`);
      if (result) {
        options.action.onClick();
      }
    } else {
      alert(alertMessage);
    }
  }
};

export const showWarningAlert = (
  title: string,
  message: string,
  options?: AlertOptions
): void => {
  if (globalAlertManager) {
    globalAlertManager.showWarning(title, message);
  } else {
    // Fallback to browser alert
    const alertMessage = `⚠️ ${title}\n\n${message}`;

    if (options?.action) {
      const result = confirm(`${alertMessage}\n\nClick OK to ${options.action.text}`);
      if (result) {
        options.action.onClick();
      }
    } else {
      alert(alertMessage);
    }
  }
};

export const showInfoAlert = (
  title: string,
  message: string,
  options?: AlertOptions
): void => {
  if (globalAlertManager) {
    globalAlertManager.showInfo(title, message, options?.duration);
  } else {
    // Fallback to browser alert
    const alertMessage = `ℹ️ ${title}\n\n${message}`;

    if (options?.action) {
      const result = confirm(`${alertMessage}\n\nClick OK to ${options.action.text}`);
      if (result) {
        options.action.onClick();
      }
    } else {
      alert(alertMessage);
    }
  }
};

export const showConfirmAlert = (
  title: string,
  message: string,
  onConfirm: () => void,
  onCancel?: () => void
): void => {
  if (globalAlertManager) {
    globalAlertManager.showConfirm(title, message, onConfirm, onCancel);
  } else {
    // Fallback to browser confirm
    const alertMessage = `❓ ${title}\n\n${message}`;
    const result = confirm(alertMessage);

    if (result) {
      onConfirm();
    } else if (onCancel) {
      onCancel();
    }
  }
};

// Enhanced alert system for better UX (future implementation)
export class AlertManager {
  private static alerts: Array<{
    id: string;
    type: 'success' | 'error' | 'warning' | 'info';
    title: string;
    message: string;
    timestamp: number;
    duration?: number;
  }> = [];

  static addAlert(
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    message: string,
    duration: number = 5000
  ): string {
    const id = `alert-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    this.alerts.push({
      id,
      type,
      title,
      message,
      timestamp: Date.now(),
      duration
    });

    // Auto-remove after duration
    if (duration > 0) {
      setTimeout(() => {
        this.removeAlert(id);
      }, duration);
    }

    return id;
  }

  static removeAlert(id: string): void {
    this.alerts = this.alerts.filter(alert => alert.id !== id);
  }

  static getAlerts() {
    return this.alerts;
  }

  static clearAll(): void {
    this.alerts = [];
  }
}

export default {
  showSuccessAlert,
  showErrorAlert,
  showWarningAlert,
  showInfoAlert,
  showConfirmAlert,
  AlertManager
};
