import React, { useState, useEffect } from 'react';
import sopStatusService from '../services/sopStatus.service';
import unifiedNotificationService from '../services/unified-notification.service';

interface StatusNotification {
  id: string;
  _id?: string; // MongoDB ID
  submissionId: string;
  type: 'approval' | 'rejection' | 'needs_correction' | 'resubmission_required' | 'deadline_reminder' | 'sop_submitted' | 'sop_approved' | 'sop_rejected' | 'sop_needs_correction' | 'correction_deadline';
  title: string;
  message: string;
  actionRequired: boolean;
  actionUrl?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  createdAt: string;
  readAt?: string;
  acknowledgedAt?: string;
  relatedSOP?: {
    _id: string;
    status?: string;
  };
  metadata?: {
    submissionId?: string;
    submission?: {
      _id: string;
    };
    sopId?: string;
  };
}

interface SOPStatusNotificationsProps {
  user: any;
  onNotificationClick?: (notification: StatusNotification) => void;
  onNavigate?: (page: string, submissionId?: string) => void;
}

const SOPStatusNotifications: React.FC<SOPStatusNotificationsProps> = ({ user, onNotificationClick, onNavigate }) => {
  const [notifications, setNotifications] = useState<StatusNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (user?._id && token) {
      // Use unified notification service to prevent polling conflicts
      const unsubscribe = unifiedNotificationService.subscribe((notifications) => {
        const sopNotifications = notifications.filter(n =>
          n.category === 'sop' || n.type.includes('sop')
        ).map(n => ({
          id: n.id,
          _id: n.id,
          submissionId: n.submissionId || '',
          type: n.type as any,
          title: n.title,
          message: n.message,
          actionRequired: n.priority === 'high' || n.priority === 'urgent',
          actionUrl: n.actionUrl,
          priority: n.priority,
          createdAt: n.timestamp.toISOString(),
          readAt: n.read ? n.timestamp.toISOString() : undefined,
          metadata: n.metadata
        }));

        setNotifications(sopNotifications);
        setUnreadCount(sopNotifications.filter(n => !n.readAt).length);
      });

      // Start polling if not already started
      unifiedNotificationService.startPolling();

      return () => {
        unsubscribe();
      };
    }
  }, [user]);



  const markAsRead = async (notificationId: string) => {
    try {
      await unifiedNotificationService.markAsRead(notificationId);
      // Local state will be updated via the subscription
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const acknowledgeNotification = async (notificationId: string) => {
    try {
      const apiUrl = import.meta.env.DEV ? 'http://localhost:3000/api' : '/api';
      await fetch(`${apiUrl}/notifications/${notificationId}/acknowledge`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      setNotifications(prev =>
        prev.map(n => (n._id || n.id) === notificationId ? { ...n, acknowledgedAt: new Date().toISOString() } : n)
      );
    } catch (error) {
      console.error('Error acknowledging notification:', error);
    }
  };

  const getNotificationIcon = (type: string, priority: string) => {
    const iconMap = {
      approval: 'fa-check-circle text-green-600',
      rejection: 'fa-times-circle text-red-600',
      needs_correction: 'fa-exclamation-triangle text-orange-600',
      resubmission_required: 'fa-redo text-blue-600',
      deadline_reminder: 'fa-clock text-yellow-600'
    };

    const priorityClass = priority === 'urgent' ? 'animate-pulse' : '';
    return `fas ${iconMap[type as keyof typeof iconMap] || 'fa-bell'} ${priorityClass}`;
  };

  const getPriorityBadge = (priority: string) => {
    const badgeMap = {
      low: 'bg-gray-100 text-gray-800',
      medium: 'bg-blue-100 text-blue-800',
      high: 'bg-orange-100 text-orange-800',
      urgent: 'bg-red-100 text-red-800 animate-pulse'
    };

    return badgeMap[priority as keyof typeof badgeMap] || badgeMap.medium;
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const navigateToNotificationLocation = (notification: StatusNotification) => {
    console.log('🔔 Navigating to notification location:', notification.type, notification);

    // Extract submission ID from various possible locations
    const submissionId = notification.relatedSOP?._id ||
                        notification.metadata?.submissionId ||
                        notification.metadata?.submission?._id ||
                        notification.metadata?.sopId;

    console.log('📋 Extracted submission ID:', submissionId);

    switch (notification.type) {
      case 'sop_submitted':
        // New SOP submitted - if user is admin/qa/usda, go to approvals, otherwise go to submissions
        if (['admin', 'qa', 'usda'].includes(user?.role?.toLowerCase())) {
          onNavigate?.('approvals', submissionId);
        } else {
          onNavigate?.('submissions', submissionId);
        }
        break;

      case 'sop_approved':
      case 'approval':
        // Approved submission - go to My Submissions to see the approved item
        onNavigate?.('submissions', submissionId);
        break;

      case 'sop_rejected':
      case 'rejection':
        // Rejected submission - go to My Submissions to see the rejected item
        console.log('❌ Navigating to My Submissions for rejected item');
        onNavigate?.('submissions', submissionId);
        break;

      case 'sop_needs_correction':
      case 'needs_correction':
      case 'resubmission_required':
        // Needs correction - go to My Corrections to fix it
        console.log('🔧 Navigating to My Corrections to fix submission');
        onNavigate?.('corrections', submissionId);
        break;

      case 'deadline_reminder':
      case 'correction_deadline':
        // Deadline reminder - check message content or status to determine destination
        if (notification.message?.toLowerCase().includes('correction') ||
            notification.relatedSOP?.status === 'requires-correction') {
          console.log('⏰ Navigating to My Corrections for deadline reminder');
          onNavigate?.('corrections', submissionId);
        } else {
          console.log('⏰ Navigating to My Submissions for deadline reminder');
          onNavigate?.('submissions', submissionId);
        }
        break;

      default:
        // Default: if it has a submission ID, go to My Submissions
        if (submissionId) {
          console.log('📋 Default navigation to My Submissions');
          onNavigate?.('submissions', submissionId);
        } else {
          console.log('📋 No submission ID found, staying on current page');
        }
        break;
    }
  };

  const handleNotificationClick = (notification: StatusNotification) => {
    const notificationId = notification._id || notification.id;

    if (!notification.readAt && notificationId) {
      markAsRead(notificationId);
    }

    // Use smart navigation if onNavigate is provided
    if (onNavigate) {
      navigateToNotificationLocation(notification);
    } else if (notification.actionUrl) {
      // Fallback to actionUrl if provided
      window.location.href = notification.actionUrl;
    }

    onNotificationClick?.(notification);
    setShowDropdown(false);
  };

  return (
    <div className="relative">
      {/* Notification Bell */}
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="relative p-2 text-gray-600 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-lg"
      >
        <i className="fas fa-bell text-xl"></i>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notifications Dropdown */}
      {showDropdown && (
        <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-lg border border-gray-200 z-50 max-h-96 overflow-y-auto">
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Notifications</h3>
              <div className="flex items-center space-x-2">
                {loading && <i className="fas fa-spinner fa-spin text-gray-400"></i>}
                <button
                  onClick={() => setShowDropdown(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>
            </div>
            {unreadCount > 0 && (
              <p className="text-sm text-gray-600 mt-1">
                {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
              </p>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-6 text-center">
                <i className="fas fa-bell-slash text-gray-300 text-3xl mb-2"></i>
                <p className="text-gray-500">No notifications</p>
              </div>
            ) : (
              notifications.map((notification, index) => (
                <div
                  key={notification._id || notification.id || `notification-${index}`}
                  onClick={() => handleNotificationClick(notification)}
                  className={`p-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors ${
                    !notification.readAt ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''
                  }`}
                >
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0">
                      <i className={getNotificationIcon(notification.type, notification.priority)}></i>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {notification.title}
                        </p>
                        <div className="flex items-center space-x-2">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${getPriorityBadge(notification.priority)}`}>
                            {notification.priority}
                          </span>
                          <span className="text-xs text-gray-500">
                            {formatTimeAgo(notification.createdAt)}
                          </span>
                        </div>
                      </div>

                      <p className="text-sm text-gray-600 line-clamp-2">
                        {notification.message}
                      </p>

                      {notification.actionRequired && (
                        <div className="mt-2 flex items-center">
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                            <i className="fas fa-exclamation-circle mr-1"></i>
                            Action Required
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {notifications.length > 0 && (
            <div className="p-3 border-t border-gray-200 bg-gray-50">
              <button
                onClick={() => {
                  // Navigate to full notifications page
                  window.location.href = '/notifications';
                }}
                className="w-full text-center text-sm text-blue-600 hover:text-blue-800 font-medium"
              >
                View All Notifications
              </button>
            </div>
          )}
        </div>
      )}

      {/* Click outside to close */}
      {showDropdown && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowDropdown(false)}
        ></div>
      )}
    </div>
  );
};

export default SOPStatusNotifications;
