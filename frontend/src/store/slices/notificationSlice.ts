// Advanced Notification Management
// Features: Toast notifications, persistent alerts, notification center

import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  timestamp: number;
  duration?: number; // Auto-dismiss time in ms
  persistent?: boolean; // Don't auto-dismiss
  actions?: Array<{
    label: string;
    action: string;
    style?: 'primary' | 'secondary' | 'danger';
  }>;
  metadata?: {
    source?: string;
    category?: string;
    userId?: string;
    sopId?: string;
  };
  read?: boolean;
  dismissed?: boolean;
}

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  isNotificationCenterOpen: boolean;
  settings: {
    enableToasts: boolean;
    enableSounds: boolean;
    enableDesktop: boolean;
    autoMarkAsRead: boolean;
    maxToasts: number;
    defaultDuration: number;
  };
  filters: {
    type?: string;
    category?: string;
    read?: boolean;
  };
}

const initialState: NotificationState = {
  notifications: [],
  unreadCount: 0,
  isNotificationCenterOpen: false,
  settings: {
    enableToasts: true,
    enableSounds: false,
    enableDesktop: true,
    autoMarkAsRead: true,
    maxToasts: 5,
    defaultDuration: 5000,
  },
  filters: {},
};

export const notificationSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    // Add notification
    addNotification: (state, action: PayloadAction<Omit<Notification, 'id' | 'timestamp'>>) => {
      const notification: Notification = {
        id: `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        timestamp: Date.now(),
        read: false,
        dismissed: false,
        duration: state.settings.defaultDuration,
        ...action.payload,
      };

      state.notifications.unshift(notification);

      if (!notification.read) {
        state.unreadCount += 1;
      }

      // Limit total notifications (keep last 100)
      if (state.notifications.length > 100) {
        const removed = state.notifications.splice(100);
        // Adjust unread count for removed notifications
        const removedUnread = removed.filter(n => !n.read).length;
        state.unreadCount = Math.max(0, state.unreadCount - removedUnread);
      }
    },

    // Quick notification creators
    addSuccess: (state, action: PayloadAction<{ title: string; message: string; metadata?: any }>) => {
      const notification: Notification = {
        id: `success-${Date.now()}`,
        type: 'success',
        timestamp: Date.now(),
        read: false,
        dismissed: false,
        duration: state.settings.defaultDuration,
        ...action.payload,
      };

      state.notifications.unshift(notification);
      state.unreadCount += 1;
    },

    addError: (state, action: PayloadAction<{ title: string; message: string; metadata?: any }>) => {
      const notification: Notification = {
        id: `error-${Date.now()}`,
        type: 'error',
        timestamp: Date.now(),
        read: false,
        dismissed: false,
        persistent: true, // Errors don't auto-dismiss
        ...action.payload,
      };

      state.notifications.unshift(notification);
      state.unreadCount += 1;
    },

    addWarning: (state, action: PayloadAction<{ title: string; message: string; metadata?: any }>) => {
      const notification: Notification = {
        id: `warning-${Date.now()}`,
        type: 'warning',
        timestamp: Date.now(),
        read: false,
        dismissed: false,
        duration: state.settings.defaultDuration * 2, // Warnings stay longer
        ...action.payload,
      };

      state.notifications.unshift(notification);
      state.unreadCount += 1;
    },

    addInfo: (state, action: PayloadAction<{ title: string; message: string; metadata?: any }>) => {
      const notification: Notification = {
        id: `info-${Date.now()}`,
        type: 'info',
        timestamp: Date.now(),
        read: false,
        dismissed: false,
        duration: state.settings.defaultDuration,
        ...action.payload,
      };

      state.notifications.unshift(notification);
      state.unreadCount += 1;
    },

    // Mark as read
    markAsRead: (state, action: PayloadAction<string>) => {
      const notification = state.notifications.find(n => n.id === action.payload);
      if (notification && !notification.read) {
        notification.read = true;
        state.unreadCount = Math.max(0, state.unreadCount - 1);
      }
    },

    // Mark all as read
    markAllAsRead: (state) => {
      state.notifications.forEach(notification => {
        notification.read = true;
      });
      state.unreadCount = 0;
    },

    // Dismiss notification
    dismissNotification: (state, action: PayloadAction<string>) => {
      const index = state.notifications.findIndex(n => n.id === action.payload);
      if (index !== -1) {
        const notification = state.notifications[index];
        if (!notification.read) {
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
        state.notifications.splice(index, 1);
      }
    },

    // Dismiss all notifications
    dismissAll: (state) => {
      state.notifications = [];
      state.unreadCount = 0;
    },

    // Dismiss by type
    dismissByType: (state, action: PayloadAction<string>) => {
      const dismissed = state.notifications.filter(n => n.type === action.payload);
      const unreadDismissed = dismissed.filter(n => !n.read).length;

      state.notifications = state.notifications.filter(n => n.type !== action.payload);
      state.unreadCount = Math.max(0, state.unreadCount - unreadDismissed);
    },

    // Toggle notification center
    toggleNotificationCenter: (state) => {
      state.isNotificationCenterOpen = !state.isNotificationCenterOpen;

      // Auto-mark as read when opening
      if (state.isNotificationCenterOpen && state.settings.autoMarkAsRead) {
        state.notifications.forEach(notification => {
          notification.read = true;
        });
        state.unreadCount = 0;
      }
    },

    setNotificationCenterOpen: (state, action: PayloadAction<boolean>) => {
      state.isNotificationCenterOpen = action.payload;

      if (action.payload && state.settings.autoMarkAsRead) {
        state.notifications.forEach(notification => {
          notification.read = true;
        });
        state.unreadCount = 0;
      }
    },

    // Update settings
    updateSettings: (state, action: PayloadAction<Partial<NotificationState['settings']>>) => {
      state.settings = { ...state.settings, ...action.payload };
      localStorage.setItem('notificationSettings', JSON.stringify(state.settings));
    },

    // Set filters
    setFilters: (state, action: PayloadAction<NotificationState['filters']>) => {
      state.filters = action.payload;
    },

    // Clear old notifications (older than 7 days)
    clearOldNotifications: (state) => {
      const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
      const oldNotifications = state.notifications.filter(n => n.timestamp < sevenDaysAgo);
      const unreadOld = oldNotifications.filter(n => !n.read).length;

      state.notifications = state.notifications.filter(n => n.timestamp >= sevenDaysAgo);
      state.unreadCount = Math.max(0, state.unreadCount - unreadOld);
    },

    // Initialize from localStorage
    initializeNotifications: (state) => {
      try {
        const settings = localStorage.getItem('notificationSettings');
        if (settings) {
          state.settings = { ...state.settings, ...JSON.parse(settings) };
        }
      } catch (error) {
        console.warn('Failed to load notification settings:', error);
      }
    },

    // SOP-specific notifications
    addSOPNotification: (state, action: PayloadAction<{
      sopId: string;
      sopTitle: string;
      action: 'submitted' | 'approved' | 'rejected' | 'requires_correction';
      userId?: string;
      userName?: string;
    }>) => {
      const { sopId, sopTitle, action: sopAction, userId } = action.payload;

      let title = '';
      let message = '';
      let type: 'success' | 'error' | 'warning' | 'info' = 'info';

      switch (sopAction) {
        case 'submitted':
          title = 'SOP Submitted';
          message = `"${sopTitle}" has been submitted for review`;
          type = 'success';
          break;
        case 'approved':
          title = 'SOP Approved';
          message = `"${sopTitle}" has been approved`;
          type = 'success';
          break;
        case 'rejected':
          title = 'SOP Rejected';
          message = `"${sopTitle}" has been rejected and requires attention`;
          type = 'error';
          break;
        case 'requires_correction':
          title = 'SOP Requires Correction';
          message = `"${sopTitle}" needs corrections before approval`;
          type = 'warning';
          break;
      }

      const notification: Notification = {
        id: `sop-${sopId}-${sopAction}-${Date.now()}`,
        type,
        title,
        message,
        timestamp: Date.now(),
        read: false,
        dismissed: false,
        duration: type === 'error' ? undefined : state.settings.defaultDuration,
        persistent: type === 'error',
        metadata: {
          source: 'sop',
          category: 'workflow',
          sopId,
          userId,
        },
        actions: sopAction === 'requires_correction' ? [
          { label: 'View Details', action: `navigate:/corrections/${sopId}`, style: 'primary' },
          { label: 'Dismiss', action: 'dismiss', style: 'secondary' },
        ] : undefined,
      };

      state.notifications.unshift(notification);
      state.unreadCount += 1;
    },
  },
});

export const {
  addNotification,
  addSuccess,
  addError,
  addWarning,
  addInfo,
  markAsRead,
  markAllAsRead,
  dismissNotification,
  dismissAll,
  dismissByType,
  toggleNotificationCenter,
  setNotificationCenterOpen,
  updateSettings,
  setFilters,
  clearOldNotifications,
  initializeNotifications,
  addSOPNotification,
} = notificationSlice.actions;

// Advanced selectors
export const selectNotifications = (state: { notifications: NotificationState }) =>
  state.notifications.notifications;

export const selectUnreadCount = (state: { notifications: NotificationState }) =>
  state.notifications.unreadCount;

export const selectFilteredNotifications = (state: { notifications: NotificationState }) => {
  const { notifications, filters } = state.notifications;

  return notifications.filter(notification => {
    if (filters.type && notification.type !== filters.type) return false;
    if (filters.category && notification.metadata?.category !== filters.category) return false;
    if (filters.read !== undefined && notification.read !== filters.read) return false;
    return true;
  });
};

export const selectRecentNotifications = (state: { notifications: NotificationState }) => {
  const oneHourAgo = Date.now() - (60 * 60 * 1000);
  return state.notifications.notifications.filter(n => n.timestamp > oneHourAgo);
};

export const selectNotificationsByType = (type: string) => (state: { notifications: NotificationState }) =>
  state.notifications.notifications.filter(n => n.type === type);

export default notificationSlice.reducer;
