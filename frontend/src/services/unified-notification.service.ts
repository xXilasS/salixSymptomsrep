/**
 * 🔔 UNIFIED NOTIFICATION SERVICE
 * Single source of truth for all notifications and messages
 * Prevents infinite polling loops and consolidates auth checks
 */

import { api } from './api-fetch';

export interface UnifiedNotification {
  id: string;
  type: 'sop-submitted' | 'sop-approved' | 'sop-rejected' | 'sop-needs-correction' | 'system' | 'reminder' | 'message';
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  category: 'sop' | 'system' | 'compliance' | 'reminder' | 'message';
  actionUrl?: string;
  actionText?: string;
  submissionId?: string;
  userId?: string;
  metadata?: Record<string, any>;
}

export interface NotificationStats {
  total: number;
  unread: number;
  byType: Record<string, number>;
  byPriority: Record<string, number>;
}

class UnifiedNotificationService {
  private notifications: UnifiedNotification[] = [];
  private listeners: ((notifications: UnifiedNotification[]) => void)[] = [];
  private statsListeners: ((stats: NotificationStats) => void)[] = [];
  private pollInterval: NodeJS.Timeout | null = null;
  private isPolling = false;
  private lastFetch = 0;
  private readonly POLL_INTERVAL = 5 * 60 * 1000; // 5 minutes
  private readonly MIN_FETCH_INTERVAL = 30 * 1000; // 30 seconds minimum between fetches

  constructor() {
    // Don't auto-start polling - let components control when to start
  }

  /**
   * Start polling with authentication check
   */
  startPolling(): void {
    if (this.isPolling) return;
    
    // Check authentication before starting
    if (!this.isAuthenticated()) {
      console.warn('🔔 Cannot start notification polling: User not authenticated');
      return;
    }

    this.isPolling = true;
    this.fetchNotifications(); // Initial fetch
    
    this.pollInterval = setInterval(() => {
      if (this.isAuthenticated()) {
        this.fetchNotifications();
      } else {
        console.warn('🔔 Stopping notification polling: User no longer authenticated');
        this.stopPolling();
      }
    }, this.POLL_INTERVAL);

    console.log('🔔 Notification polling started (5 minute interval)');
  }

  /**
   * Stop polling
   */
  stopPolling(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    this.isPolling = false;
    console.log('🔔 Notification polling stopped');
  }

  /**
   * Check if user is authenticated
   */
  private isAuthenticated(): boolean {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    return !!(token && user);
  }

  /**
   * Fetch notifications with rate limiting and auth check
   */
  async fetchNotifications(): Promise<void> {
    // Rate limiting - prevent too frequent requests
    const now = Date.now();
    if (now - this.lastFetch < this.MIN_FETCH_INTERVAL) {
      console.log('🔔 Skipping fetch - too soon since last request');
      return;
    }

    // Authentication check
    if (!this.isAuthenticated()) {
      console.warn('🔔 Cannot fetch notifications: User not authenticated');
      return;
    }

    try {
      this.lastFetch = now;
      
      // Fetch both notifications and messages in parallel
      const [notificationsResponse, messagesResponse] = await Promise.allSettled([
        api.get('/notifications'),
        api.get('/messages')
      ]);

      const notifications: UnifiedNotification[] = [];

      // Process notifications
      if (notificationsResponse.status === 'fulfilled' && notificationsResponse.value?.data) {
        const apiNotifications = notificationsResponse.value.data.map((notif: any) => ({
          id: notif._id || notif.id,
          type: notif.type,
          title: notif.title,
          message: notif.message,
          timestamp: new Date(notif.createdAt || notif.timestamp),
          read: notif.read || !!notif.readAt,
          priority: notif.priority || 'medium',
          category: notif.category || 'system',
          actionUrl: notif.actionUrl || notif.metadata?.actionUrl,
          actionText: notif.actionText || notif.metadata?.actionText,
          submissionId: notif.submissionId || notif.metadata?.submissionId,
          userId: notif.userId,
          metadata: notif.metadata
        }));
        notifications.push(...apiNotifications);
      }

      // Process messages as notifications
      if (messagesResponse.status === 'fulfilled' && messagesResponse.value?.data) {
        const messageNotifications = messagesResponse.value.data.map((msg: any) => ({
          id: `msg_${msg._id || msg.id}`,
          type: 'message' as const,
          title: msg.subject || 'New Message',
          message: msg.message || msg.content,
          timestamp: new Date(msg.createdAt || msg.timestamp),
          read: msg.read || !!msg.readAt,
          priority: msg.priority || 'medium',
          category: 'message' as const,
          actionUrl: '/messages',
          actionText: 'View Message',
          userId: msg.from,
          metadata: { messageType: msg.type }
        }));
        notifications.push(...messageNotifications);
      }

      // Sort by timestamp (newest first)
      this.notifications = notifications.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
      
      this.notifyListeners();
      this.notifyStatsListeners();

      console.log(`🔔 Fetched ${this.notifications.length} notifications`);
    } catch (error) {
      console.error('🔔 Error fetching notifications:', error);
      // Don't clear existing notifications on error
    }
  }

  /**
   * Get all notifications
   */
  getNotifications(): UnifiedNotification[] {
    return [...this.notifications];
  }

  /**
   * Get unread notifications
   */
  getUnreadNotifications(): UnifiedNotification[] {
    return this.notifications.filter(n => !n.read);
  }

  /**
   * Get notification statistics
   */
  getStats(): NotificationStats {
    const total = this.notifications.length;
    const unread = this.notifications.filter(n => !n.read).length;
    
    const byType: Record<string, number> = {};
    const byPriority: Record<string, number> = {};
    
    this.notifications.forEach(n => {
      byType[n.type] = (byType[n.type] || 0) + 1;
      byPriority[n.priority] = (byPriority[n.priority] || 0) + 1;
    });

    return { total, unread, byType, byPriority };
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string): Promise<void> {
    try {
      // Update local state immediately
      const notification = this.notifications.find(n => n.id === notificationId);
      if (notification) {
        notification.read = true;
        this.notifyListeners();
        this.notifyStatsListeners();
      }

      // Update on server
      if (notificationId.startsWith('msg_')) {
        const messageId = notificationId.replace('msg_', '');
        await api.put(`/messages/${messageId}/read`);
      } else {
        await api.put(`/notifications/${notificationId}/read`);
      }
    } catch (error) {
      console.error('🔔 Error marking notification as read:', error);
      // Revert local state on error
      const notification = this.notifications.find(n => n.id === notificationId);
      if (notification) {
        notification.read = false;
        this.notifyListeners();
        this.notifyStatsListeners();
      }
    }
  }

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(): Promise<void> {
    try {
      // Update local state immediately
      this.notifications.forEach(n => n.read = true);
      this.notifyListeners();
      this.notifyStatsListeners();

      // Update on server
      await Promise.allSettled([
        api.put('/notifications/mark-all-read'),
        api.put('/messages/mark-all-read')
      ]);
    } catch (error) {
      console.error('🔔 Error marking all notifications as read:', error);
      // Refresh from server on error
      this.fetchNotifications();
    }
  }

  /**
   * Subscribe to notification updates
   */
  subscribe(listener: (notifications: UnifiedNotification[]) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  /**
   * Subscribe to stats updates
   */
  subscribeToStats(listener: (stats: NotificationStats) => void): () => void {
    this.statsListeners.push(listener);
    return () => {
      this.statsListeners = this.statsListeners.filter(l => l !== listener);
    };
  }

  /**
   * Force refresh notifications
   */
  async refresh(): Promise<void> {
    this.lastFetch = 0; // Reset rate limiting
    await this.fetchNotifications();
  }

  /**
   * Cleanup - stop polling and clear listeners
   */
  cleanup(): void {
    this.stopPolling();
    this.listeners = [];
    this.statsListeners = [];
    this.notifications = [];
  }

  /**
   * Notify all listeners
   */
  private notifyListeners(): void {
    this.listeners.forEach(listener => {
      try {
        listener(this.getNotifications());
      } catch (error) {
        console.error('🔔 Error in notification listener:', error);
      }
    });
  }

  /**
   * Notify stats listeners
   */
  private notifyStatsListeners(): void {
    this.statsListeners.forEach(listener => {
      try {
        listener(this.getStats());
      } catch (error) {
        console.error('🔔 Error in stats listener:', error);
      }
    });
  }
}

// Export singleton instance
export const unifiedNotificationService = new UnifiedNotificationService();
export default unifiedNotificationService;
