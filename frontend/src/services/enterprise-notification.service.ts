/**
 * ENTERPRISE NOTIFICATION SERVICE
 * Real-time notifications with backend integration
 * Version 1.0 - Enterprise Integration
 */
import { api } from './api-fetch';

export interface EnterpriseNotification {
  _id: string;
  type: 'sop-submitted' | 'sop-approved' | 'sop-rejected' | 'sop-needs-correction' | 'system' | 'reminder';
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  category: 'sop' | 'system' | 'compliance' | 'reminder';
  recipients: Array<{
    user: string;
    readAt?: Date;
    deliveryStatus: 'pending' | 'delivered' | 'failed';
  }>;
  metadata?: {
    submissionId?: string;
    templateId?: string;
    userId?: string;
    actionUrl?: string;
    actionText?: string;
  };
  createdAt: Date;
  expiresAt?: Date;
  tenant: string;
}

export interface NotificationStats {
  total: number;
  unread: number;
  byPriority: Record<string, number>;
  byCategory: Record<string, number>;
}

export interface NotificationPreferences {
  email: boolean;
  inApp: boolean;
  sms: boolean;
  categories: string[];
  priorities: string[];
  quietHours: {
    enabled: boolean;
    start: string;
    end: string;
  };
}

class EnterpriseNotificationService {
  private notifications: EnterpriseNotification[] = [];
  private listeners: ((notifications: EnterpriseNotification[]) => void)[] = [];
  private pollInterval: NodeJS.Timeout | null = null;
  private isPolling = false;

  constructor() {
    // Don't auto-start polling to prevent conflicts with SOPStatusNotifications
    // this.startPolling();
  }

  /**
   * Start polling for notifications
   */
  private startPolling(): void {
    if (this.isPolling) return;
    
    this.isPolling = true;
    this.fetchNotifications(); // Initial fetch
    
    // Poll every 30 seconds
    this.pollInterval = setInterval(() => {
      this.fetchNotifications();
    }, 30000);
  }

  /**
   * Stop polling for notifications
   */
  stopPolling(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    this.isPolling = false;
  }

  /**
   * Fetch notifications from backend
   */
  async fetchNotifications(): Promise<void> {
    try {
      // Fetch real notifications from API
      const response = await api.get<{ data: EnterpriseNotification[] }>('/notifications');
      this.notifications = response.data || [];
      this.notifyListeners();
    } catch (error) {
      console.error('❌ Failed to fetch notifications:', error);

      // Set empty array on error - no more mock data
      this.notifications = [];
      this.notifyListeners();
    }
  }

  /**
   * Get all notifications
   */
  getNotifications(): EnterpriseNotification[] {
    return [...this.notifications].sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  /**
   * Get unread notifications
   */
  getUnreadNotifications(): EnterpriseNotification[] {
    const userId = this.getCurrentUserId();
    return this.notifications.filter(notification => {
      const recipient = notification.recipients.find(r => r.user === userId);
      return recipient && !recipient.readAt;
    });
  }

  /**
   * Get notification statistics
   */
  getStats(): NotificationStats {
    const unread = this.getUnreadNotifications();
    
    return {
      total: this.notifications.length,
      unread: unread.length,
      byPriority: this.groupBy(this.notifications, 'priority'),
      byCategory: this.groupBy(this.notifications, 'category')
    };
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string): Promise<void> {
    try {
      await api.put(`/notifications/${notificationId}/read`);
      
      // Update local state
      const notification = this.notifications.find(n => n._id === notificationId);
      if (notification) {
        const userId = this.getCurrentUserId();
        const recipient = notification.recipients.find(r => r.user === userId);
        if (recipient) {
          recipient.readAt = new Date();
        }
      }
      
      this.notifyListeners();
    } catch (error) {
      console.error('❌ Failed to mark notification as read:', error);
      throw error;
    }
  }

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(): Promise<void> {
    try {
      await api.put('/notifications/mark-all-read');
      
      // Update local state
      const userId = this.getCurrentUserId();
      this.notifications.forEach(notification => {
        const recipient = notification.recipients.find(r => r.user === userId);
        if (recipient && !recipient.readAt) {
          recipient.readAt = new Date();
        }
      });
      
      this.notifyListeners();
    } catch (error) {
      console.error('❌ Failed to mark all notifications as read:', error);
      throw error;
    }
  }

  /**
   * Delete notification
   */
  async deleteNotification(notificationId: string): Promise<void> {
    try {
      await api.delete(`/notifications/${notificationId}`);
      
      // Update local state
      this.notifications = this.notifications.filter(n => n._id !== notificationId);
      this.notifyListeners();
    } catch (error) {
      console.error('❌ Failed to delete notification:', error);
      throw error;
    }
  }

  /**
   * Get notification preferences
   */
  async getPreferences(): Promise<NotificationPreferences> {
    try {
      const response = await api.get<{ data: NotificationPreferences }>('/notifications/preferences');
      return response.data;
    } catch (error) {
      console.error('❌ Failed to get notification preferences:', error);
      throw error;
    }
  }

  /**
   * Update notification preferences
   */
  async updatePreferences(preferences: Partial<NotificationPreferences>): Promise<void> {
    try {
      await api.put('/notifications/preferences', preferences);
    } catch (error) {
      console.error('❌ Failed to update notification preferences:', error);
      throw error;
    }
  }

  /**
   * Subscribe to notification changes
   */
  subscribe(listener: (notifications: EnterpriseNotification[]) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  /**
   * Send test notification
   */
  async sendTestNotification(): Promise<void> {
    try {
      await api.post('/notifications/test');
      console.log('✅ Test notification sent');
    } catch (error) {
      console.error('❌ Failed to send test notification:', error);
      throw error;
    }
  }

  /**
   * Get notification icon
   */
  getNotificationIcon(type: EnterpriseNotification['type']): string {
    switch (type) {
      case 'sop-submitted':
        return 'fas fa-file-upload text-blue-600';
      case 'sop-approved':
        return 'fas fa-check-circle text-green-600';
      case 'sop-rejected':
        return 'fas fa-times-circle text-red-600';
      case 'sop-needs-correction':
        return 'fas fa-edit text-yellow-600';
      case 'system':
        return 'fas fa-cog text-gray-600';
      case 'reminder':
        return 'fas fa-bell text-purple-600';
      default:
        return 'fas fa-info-circle text-blue-600';
    }
  }

  /**
   * Get priority color
   */
  getPriorityColor(priority: EnterpriseNotification['priority']): string {
    switch (priority) {
      case 'urgent':
        return 'bg-red-100 border-red-500 text-red-800';
      case 'high':
        return 'bg-orange-100 border-orange-500 text-orange-800';
      case 'medium':
        return 'bg-yellow-100 border-yellow-500 text-yellow-800';
      case 'low':
        return 'bg-blue-100 border-blue-500 text-blue-800';
      default:
        return 'bg-gray-100 border-gray-500 text-gray-800';
    }
  }

  /**
   * Format relative time
   */
  formatRelativeTime(date: Date | string): string {
    const now = new Date();
    const timestamp = new Date(date);
    const diff = now.getTime() - timestamp.getTime();
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return timestamp.toLocaleDateString();
  }

  // Private helper methods
  private notifyListeners(): void {
    this.listeners.forEach(listener => listener(this.getNotifications()));
  }

  private getCurrentUserId(): string {
    // Get user ID from localStorage or auth context
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    return user._id || '';
  }

  private groupBy(array: any[], key: string): Record<string, number> {
    return array.reduce((result, item) => {
      const group = item[key] || 'unknown';
      result[group] = (result[group] || 0) + 1;
      return result;
    }, {});
  }
}

// Export singleton instance
export const enterpriseNotificationService = new EnterpriseNotificationService();
export default enterpriseNotificationService;
