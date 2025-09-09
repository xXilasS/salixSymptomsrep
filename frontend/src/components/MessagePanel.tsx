import React, { useState, useEffect, useRef } from 'react';
import notificationService, { Message } from '../services/notification.service';

interface MessagePanelProps {
  onNavigate?: (url: string) => void;
}

const MessagePanel: React.FC<MessagePanelProps> = ({ onNavigate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Load initial messages
    setMessages(notificationService.getMessages());
    setUnreadCount(notificationService.getUnreadMessageCount());

    // Subscribe to message updates
    const unsubscribe = notificationService.subscribeToMessages((updatedMessages) => {
      setMessages(updatedMessages);
      setUnreadCount(notificationService.getUnreadMessageCount());
    });

    return unsubscribe;
  }, []);

  // Close panel when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMessageClick = (message: Message) => {
    // Mark as read
    notificationService.markMessageAsRead(message.id);
    
    // Could navigate to message details or open compose window
    setIsOpen(false);
  };

  const handleMarkAllAsRead = () => {
    notificationService.markAllMessagesAsRead();
  };

  const getPriorityColor = (priority: Message['priority']) => {
    switch (priority) {
      case 'high':
        return 'text-red-600';
      case 'medium':
        return 'text-yellow-600';
      case 'low':
        return 'text-green-600';
      default:
        return 'text-gray-600';
    }
  };

  const getPriorityIcon = (priority: Message['priority']) => {
    switch (priority) {
      case 'high':
        return 'fas fa-exclamation-circle';
      case 'medium':
        return 'fas fa-minus-circle';
      case 'low':
        return 'fas fa-info-circle';
      default:
        return 'fas fa-circle';
    }
  };

  const getTypeIcon = (type: Message['type']) => {
    switch (type) {
      case 'system':
        return 'fas fa-cog';
      case 'admin':
        return 'fas fa-user-shield';
      case 'user':
        return 'fas fa-user';
      default:
        return 'fas fa-envelope';
    }
  };

  const getMessageBg = (message: Message) => {
    if (!message.read) {
      switch (message.priority) {
        case 'high':
          return 'bg-red-50 border-l-4 border-red-400';
        case 'medium':
          return 'bg-yellow-50 border-l-4 border-yellow-400';
        case 'low':
          return 'bg-green-50 border-l-4 border-green-400';
        default:
          return 'bg-blue-50 border-l-4 border-blue-400';
      }
    }
    return 'bg-white hover:bg-gray-50';
  };

  return (
    <div ref={panelRef} className="relative">
      {/* Message Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-all duration-200"
      >
        <i className="fas fa-envelope text-lg"></i>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Message Panel */}
      {isOpen && (
        <div className="absolute top-full right-0 mt-2 w-96 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-96 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50">
            <div className="flex items-center space-x-2">
              <i className="fas fa-envelope text-gray-600"></i>
              <h3 className="text-sm font-semibold text-gray-900">Messages</h3>
              {unreadCount > 0 && (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center space-x-2">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="text-xs text-blue-600 hover:text-blue-800 font-medium transition-colors"
                >
                  Mark all read
                </button>
              )}
              <button
                onClick={() => {
                  setIsOpen(false);
                  // Could open compose message modal
                }}
                className="text-xs text-blue-600 hover:text-blue-800 font-medium transition-colors"
              >
                <i className="fas fa-plus mr-1"></i>New
              </button>
            </div>
          </div>

          {/* Messages List */}
          <div className="max-h-80 overflow-y-auto">
            {messages.length > 0 ? (
              messages.map((message) => (
                <div
                  key={message.id}
                  onClick={() => handleMessageClick(message)}
                  className={`
                    p-4 border-b border-gray-100 last:border-b-0 cursor-pointer transition-all duration-200
                    ${getMessageBg(message)}
                    hover:shadow-sm
                  `}
                >
                  <div className="flex items-start space-x-3">
                    {/* Type Icon */}
                    <div className="flex-shrink-0 text-gray-500 mt-0.5">
                      <i className={`${getTypeIcon(message.type)} text-sm`}></i>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          {/* From and Priority */}
                          <div className="flex items-center space-x-2 mb-1">
                            <span className={`text-sm ${!message.read ? 'font-semibold' : 'font-medium'} text-gray-900`}>
                              {message.from}
                            </span>
                            <div className={`${getPriorityColor(message.priority)}`}>
                              <i className={`${getPriorityIcon(message.priority)} text-xs`}></i>
                            </div>
                          </div>

                          {/* Subject */}
                          <p className={`text-sm ${!message.read ? 'font-medium' : ''} text-gray-800 mb-1`}>
                            {message.subject}
                          </p>

                          {/* Message Preview */}
                          <p className="text-sm text-gray-600 line-clamp-2">
                            {message.message}
                          </p>
                        </div>

                        {/* Unread Indicator */}
                        {!message.read && (
                          <div className="flex-shrink-0 ml-2">
                            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                          </div>
                        )}
                      </div>

                      {/* Footer */}
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-gray-500">
                          {notificationService.formatRelativeTime(message.timestamp)}
                        </span>
                        <div className="flex items-center space-x-2">
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium capitalize
                            ${message.type === 'system' ? 'bg-gray-100 text-gray-800' : ''}
                            ${message.type === 'admin' ? 'bg-purple-100 text-purple-800' : ''}
                            ${message.type === 'user' ? 'bg-blue-100 text-blue-800' : ''}
                          `}>
                            {message.type}
                          </span>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium capitalize
                            ${message.priority === 'high' ? 'bg-red-100 text-red-800' : ''}
                            ${message.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' : ''}
                            ${message.priority === 'low' ? 'bg-green-100 text-green-800' : ''}
                          `}>
                            {message.priority}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center">
                <div className="text-gray-400 mb-2">
                  <i className="fas fa-inbox text-2xl"></i>
                </div>
                <p className="text-sm text-gray-500">No messages</p>
                <p className="text-xs text-gray-400 mt-1">Your inbox is empty</p>
              </div>
            )}
          </div>

          {/* Footer */}
          {messages.length > 0 && (
            <div className="p-3 border-t border-gray-200 bg-gray-50">
              <button
                onClick={() => {
                  setIsOpen(false);
                  onNavigate?.('/messages');
                }}
                className="w-full text-center text-sm text-blue-600 hover:text-blue-800 font-medium transition-colors"
              >
                View all messages
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MessagePanel;
