/**
 * ENTERPRISE NOTIFICATION SERVICE
 * Real-time notifications with backend integration
 * Version 2.0 - Enterprise Integration
 */
import { api } from './api-fetch';

export interface Notification {
  id: string;
  type: 'sop-submitted' | 'sop-approved' | 'sop-rejected' | 'sop-needs-correction' | 'system' | 'reminder' | 'access-denied' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  actionUrl?: string;
  actionText?: string;
  submissionId?: string;
  userId?: string;
}

export interface Message {
  id: string;
  from: string;
  subject: string;
  message: string;
  timestamp: Date;
  read: boolean;
  type: 'system' | 'user' | 'admin';
  priority: 'low' | 'medium' | 'high';
}

class NotificationService {
  private notifications: Notification[] = [];
  private messages: Message[] = [];
  private listeners: ((notifications: Notification[]) => void)[] = [];
  private messageListeners: ((messages: Message[]) => void)[] = [];

  constructor() {
    // Don't auto-load to prevent conflicts with other notification services
    // this.loadNotifications();
    // this.loadMessages();
  }

  // Load notifications from API
  private async loadNotifications() {
    try {
      const response = await api.get('/notifications');
      if (response && response.data) {
        this.notifications = response.data.map((notif: any) => ({
          id: notif._id,
          type: notif.type,
          title: notif.title,
          message: notif.message,
          timestamp: new Date(notif.createdAt),
          read: notif.read,
          actionUrl: notif.actionUrl,
          actionText: notif.actionText,
          submissionId: notif.submissionId,
          userId: notif.userId
        }));
        this.notifyListeners();
      }
    } catch (error) {
      // Fallback to empty array if API fails
      this.notifications = [];
    }
  }

  // Load messages from API
  private async loadMessages() {
    try {
      const response = await api.get('/messages');
      if (response && response.data) {
        this.messages = response.data.map((msg: any) => ({
          id: msg._id,
          from: msg.from,
          subject: msg.subject,
          message: msg.message,
          timestamp: new Date(msg.createdAt),
          read: msg.read,
          type: msg.type,
          priority: msg.priority
        }));
        this.notifyMessageListeners();
      }
    } catch (error) {
      // Fallback to empty array if API fails
      this.messages = [];
    }
  }

  // Get all notifications
  getNotifications(): Notification[] {
    return [...this.notifications].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  // Get unread notification count
  getUnreadCount(): number {
    return this.notifications.filter(n => !n.read).length;
  }

  // Get all messages
  getMessages(): Message[] {
    return [...this.messages].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  // Get unread message count
  getUnreadMessageCount(): number {
    return this.messages.filter(m => !m.read).length;
  }

  // Mark notification as read
  markAsRead(notificationId: string): void {
    const notification = this.notifications.find(n => n.id === notificationId);
    if (notification) {
      notification.read = true;
      this.notifyListeners();
    }
  }

  // Mark message as read
  markMessageAsRead(messageId: string): void {
    const message = this.messages.find(m => m.id === messageId);
    if (message) {
      message.read = true;
      this.notifyMessageListeners();
    }
  }

  // Mark all notifications as read
  markAllAsRead(): void {
    this.notifications.forEach(n => n.read = true);
    this.notifyListeners();
  }

  // Mark all messages as read
  markAllMessagesAsRead(): void {
    this.messages.forEach(m => m.read = true);
    this.notifyMessageListeners();
  }

  // Add new notification
  addNotification(notification: Omit<Notification, 'id' | 'timestamp' | 'read'>): void {
    const newNotification: Notification = {
      ...notification,
      id: Date.now().toString(),
      timestamp: new Date(),
      read: false
    };

    this.notifications.unshift(newNotification);
    this.notifyListeners();
  }

  // Add new message
  addMessage(message: Omit<Message, 'id' | 'timestamp' | 'read'>): void {
    const newMessage: Message = {
      ...message,
      id: Date.now().toString(),
      timestamp: new Date(),
      read: false
    };

    this.messages.unshift(newMessage);
    this.notifyMessageListeners();
  }

  // Subscribe to notification changes
  subscribe(listener: (notifications: Notification[]) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  // Subscribe to message changes
  subscribeToMessages(listener: (messages: Message[]) => void): () => void {
    this.messageListeners.push(listener);
    return () => {
      this.messageListeners = this.messageListeners.filter(l => l !== listener);
    };
  }

  // Notify all listeners
  private notifyListeners(): void {
    this.listeners.forEach(listener => listener(this.getNotifications()));
  }

  // Notify all message listeners
  private notifyMessageListeners(): void {
    this.messageListeners.forEach(listener => listener(this.getMessages()));
  }

  // Create notification for SOP submission
  notifySOPSubmitted(submissionId: string, formTitle: string, submitterName: string): void {
    this.addNotification({
      type: 'sop-submitted',
      title: 'New SOP Submission',
      message: `${formTitle} has been submitted by ${submitterName} for review`,
      actionUrl: '/submissions',
      actionText: 'Review Submission',
      submissionId
    });
  }

  // Create notification for SOP approval
  notifySOPApproved(submissionId: string, formTitle: string): void {
    this.addNotification({
      type: 'sop-approved',
      title: 'SOP Approved',
      message: `Your ${formTitle} has been approved and is now active`,
      actionUrl: '/submissions',
      actionText: 'View Submission',
      submissionId
    });
  }

  // Create notification for SOP rejection
  notifySOPRejected(submissionId: string, formTitle: string, reason: string): void {
    this.addNotification({
      type: 'sop-rejected',
      title: 'SOP Requires Revision',
      message: `Your ${formTitle} needs revision: ${reason}`,
      actionUrl: '/submissions',
      actionText: 'View Details',
      submissionId
    });
  }

  // Create notification for access denied
  notifyAccessDenied(userId: string, route: string, userRole: string): void {
    this.addNotification({
      type: 'access-denied',
      title: 'Access Denied',
      message: `${userRole} attempted to access restricted route: ${route}`,
      actionUrl: '/admin',
      actionText: 'View Security Logs',
      userId
    });
  }

  // Get notification icon
  getNotificationIcon(type: Notification['type']): string {
    switch (type) {
      case 'sop-submitted':
        return 'fas fa-file-upload';
      case 'sop-approved':
        return 'fas fa-check-circle';
      case 'sop-rejected':
        return 'fas fa-times-circle';
      case 'sop-needs-correction':
        return 'fas fa-exclamation-circle';
      case 'access-denied':
        return 'fas fa-shield-alt';
      case 'success':
        return 'fas fa-check';
      case 'warning':
        return 'fas fa-exclamation-triangle';
      case 'error':
        return 'fas fa-times';
      case 'system':
        return 'fas fa-cog';
      case 'reminder':
        return 'fas fa-bell';
      default:
        return 'fas fa-info-circle';
    }
  }

  // Get notification color
  getNotificationColor(type: Notification['type']): string {
    switch (type) {
      case 'sop-submitted':
        return 'text-blue-600';
      case 'sop-approved':
        return 'text-green-600';
      case 'sop-rejected':
        return 'text-red-600';
      case 'sop-needs-correction':
        return 'text-yellow-600';
      case 'access-denied':
        return 'text-orange-600';
      case 'success':
        return 'text-green-600';
      case 'warning':
        return 'text-yellow-600';
      case 'error':
        return 'text-red-600';
      case 'system':
        return 'text-blue-600';
      case 'reminder':
        return 'text-purple-600';
      default:
        return 'text-blue-600';
    }
  }

  // Format relative time
  formatRelativeTime(timestamp: Date): string {
    const now = new Date();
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
}

// Export singleton instance
export const notificationService = new NotificationService();
export default notificationService;
