import React, { useState, useEffect, useRef } from 'react';
import { showSuccessAlert, showErrorAlert } from './AlertManager';
import { useNavigation } from '../contexts/NavigationContext';
import useKeyboardNavigation from '../hooks/useKeyboardNavigation';

interface TeamMember {
  id: string;
  name: string;
  role: string;
  avatar?: string;
  status: 'online' | 'away' | 'offline';
  lastSeen?: string;
}

interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  message: string;
  timestamp: string;
  type: 'text' | 'file' | 'system';
  edited?: boolean;
  replyTo?: string;
  fileData?: {
    name: string;
    size: number;
    type: string;
    url: string;
    preview?: string;
  };
}

interface Conversation {
  id: string;
  type: 'direct' | 'group';
  name: string;
  participants: string[];
  lastMessage?: ChatMessage;
  unreadCount: number;
  avatar?: string;
}

interface TeamMessengerProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: any;
}

const TeamMessenger: React.FC<TeamMessengerProps> = ({ isOpen, onClose, currentUser }) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [allMessages, setAllMessages] = useState<{ [conversationId: string]: ChatMessage[] }>({});
  const [newMessage, setNewMessage] = useState('');
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewChat, setShowNewChat] = useState(false);
  const [showConversationInfo, setShowConversationInfo] = useState(false);
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false);
  const [showFileViewer, setShowFileViewer] = useState(false);
  const [viewingFile, setViewingFile] = useState<ChatMessage['fileData'] | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Navigation context
  const navigation = useNavigation();

  // Keyboard navigation for messenger
  useKeyboardNavigation({
    onEscape: () => {
      if (showFileViewer) {
        setShowFileViewer(false);
        setViewingFile(null);
      } else if (showConversationInfo) {
        setShowConversationInfo(false);
      } else if (showNewChat) {
        setShowNewChat(false);
      } else {
        onClose();
      }
    },
    enabled: isOpen
  });

  // Register messenger modal with navigation context
  useEffect(() => {
    if (isOpen) {
      navigation.openModal('team-messenger');
    } else {
      navigation.closeModal('team-messenger');
    }
  }, [isOpen, navigation.openModal, navigation.closeModal]);

  // Mock data - replace with real API calls
  useEffect(() => {
    if (isOpen) {
      loadMockData();
    }
  }, [isOpen]);

  const loadMockData = () => {
    // Mock team members
    const mockTeamMembers: TeamMember[] = [
      { id: '1', name: 'Sarah Johnson', role: 'QA Manager', status: 'online' },
      { id: '2', name: 'Mike Chen', role: 'Production Lead', status: 'online' },
      { id: '3', name: 'Lisa Rodriguez', role: 'USDA Inspector', status: 'away' },
      { id: '4', name: 'David Kim', role: 'Admin', status: 'online' },
      { id: '5', name: 'Emma Wilson', role: 'Quality Control', status: 'offline', lastSeen: '2 hours ago' },
      { id: '6', name: 'Tom Wilson', role: 'Floor Supervisor', status: 'online' },
      { id: '7', name: 'Maria Garcia', role: 'Safety Coordinator', status: 'away' }
    ];

    // Mock conversations
    const mockConversations: Conversation[] = [
      {
        id: '1',
        type: 'group',
        name: 'SOP Review Team',
        participants: ['1', '2', '3'],
        unreadCount: 3,
        lastMessage: {
          id: '1',
          senderId: '1',
          senderName: 'Sarah Johnson',
          message: 'The new temperature log SOP needs review by Friday',
          timestamp: new Date(Date.now() - 300000).toISOString(),
          type: 'text'
        }
      },
      {
        id: '2',
        type: 'direct',
        name: 'Mike Chen',
        participants: [currentUser?.id, '2'],
        unreadCount: 1,
        lastMessage: {
          id: '2',
          senderId: '2',
          senderName: 'Mike Chen',
          message: 'Can you check the weight formulation records from yesterday?',
          timestamp: new Date(Date.now() - 600000).toISOString(),
          type: 'text'
        }
      },
      {
        id: '3',
        type: 'group',
        name: 'Production Updates',
        participants: ['1', '2', '4', '5'],
        unreadCount: 0,
        lastMessage: {
          id: '3',
          senderId: '4',
          senderName: 'David Kim',
          message: 'All systems running smoothly today',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          type: 'text'
        }
      },
      {
        id: '4',
        type: 'group',
        name: 'Safety & Compliance',
        participants: ['3', '7', '1'],
        unreadCount: 2,
        lastMessage: {
          id: '4',
          senderId: '7',
          senderName: 'Maria Garcia',
          message: 'Monthly safety inspection completed. All areas passed! 🎉',
          timestamp: new Date(Date.now() - 1800000).toISOString(),
          type: 'text'
        }
      },
      {
        id: '5',
        type: 'direct',
        name: 'Lisa Rodriguez',
        participants: [currentUser?.id, '3'],
        unreadCount: 0,
        lastMessage: {
          id: '5',
          senderId: '3',
          senderName: 'Lisa Rodriguez',
          message: 'Thanks for the quick SOP updates. Everything looks compliant.',
          timestamp: new Date(Date.now() - 5400000).toISOString(),
          type: 'text'
        }
      }
    ];

    setTeamMembers(mockTeamMembers);
    setConversations(mockConversations);
  };

  const loadMessages = (conversationId: string) => {
    // Check if we have messages for this conversation
    if (allMessages[conversationId]) {
      setMessages(allMessages[conversationId]);
    } else {
      // Generate conversation-specific messages
      const conversation = conversations.find(c => c.id === conversationId);
      let mockMessages: ChatMessage[] = [];

      if (conversation?.type === 'direct') {
        // Direct message conversation
        const otherParticipant = teamMembers.find(m =>
          conversation.participants.includes(m.id) && m.id !== currentUser?.id
        );

        mockMessages = [
          {
            id: `${conversationId}-1`,
            senderId: otherParticipant?.id || '1',
            senderName: otherParticipant?.name || 'Team Member',
            message: `Hi ${currentUser?.name || 'there'}! How are things going with the SOPs?`,
            timestamp: new Date(Date.now() - 3600000).toISOString(),
            type: 'text'
          },
          {
            id: `${conversationId}-2`,
            senderId: currentUser?.id || 'current',
            senderName: currentUser?.name || 'You',
            message: 'Going well! Just finished reviewing the temperature logs.',
            timestamp: new Date(Date.now() - 3000000).toISOString(),
            type: 'text'
          }
        ];
      } else {
        // Group conversation
        mockMessages = [
          {
            id: `${conversationId}-1`,
            senderId: '1',
            senderName: 'Sarah Johnson',
            message: `Welcome to ${conversation?.name}! Let's keep our SOP discussions organized here.`,
            timestamp: new Date(Date.now() - 7200000).toISOString(),
            type: 'text'
          },
          {
            id: `${conversationId}-2`,
            senderId: '2',
            senderName: 'Mike Chen',
            message: 'Sounds good! I have some updates on the production procedures.',
            timestamp: new Date(Date.now() - 6000000).toISOString(),
            type: 'text'
          },
          {
            id: `${conversationId}-3`,
            senderId: '1',
            senderName: 'Sarah Johnson',
            message: '📎 Shared file: SOP-Temperature-Guidelines.pdf',
            timestamp: new Date(Date.now() - 5700000).toISOString(),
            type: 'file',
            fileData: {
              name: 'SOP-Temperature-Guidelines.pdf',
              size: 245760,
              type: 'application/pdf',
              url: '#', // Mock URL
              preview: undefined
            }
          },
          {
            id: `${conversationId}-4`,
            senderId: currentUser?.id || 'current',
            senderName: currentUser?.name || 'You',
            message: 'Perfect! Looking forward to collaborating here.',
            timestamp: new Date(Date.now() - 5400000).toISOString(),
            type: 'text'
          }
        ];
      }

      // Store messages for this conversation
      setAllMessages(prev => ({
        ...prev,
        [conversationId]: mockMessages
      }));
      setMessages(mockMessages);
    }
    scrollToBottom();
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleSendMessage = () => {
    if (!newMessage.trim() || !activeConversation) return;

    const message: ChatMessage = {
      id: `${activeConversation}-${Date.now()}`,
      senderId: currentUser?.id || 'current',
      senderName: currentUser?.name || 'You',
      message: newMessage.trim(),
      timestamp: new Date().toISOString(),
      type: 'text'
    };

    // Update messages in current view
    const updatedMessages = [...messages, message];
    setMessages(updatedMessages);

    // Save messages to persistent storage
    setAllMessages(prev => ({
      ...prev,
      [activeConversation]: updatedMessages
    }));

    setNewMessage('');
    scrollToBottom();

    // Update conversation last message and timestamp
    setConversations(prev => prev.map(conv =>
      conv.id === activeConversation
        ? {
            ...conv,
            lastMessage: message,
            updatedAt: message.timestamp
          }
        : conv
    ));

    showSuccessAlert('Message Sent', 'Your message has been delivered to the team.');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  const getStatusColor = (status: TeamMember['status']) => {
    switch (status) {
      case 'online': return 'bg-green-400';
      case 'away': return 'bg-yellow-400';
      case 'offline': return 'bg-gray-400';
      default: return 'bg-gray-400';
    }
  };

  // Handle call functionality
  const handleCall = () => {
    const conversation = conversations.find(c => c.id === activeConversation);
    if (conversation?.type === 'direct') {
      showSuccessAlert('Call Started', `Calling ${conversation.name}...`, {
        text: 'End Call',
        onClick: () => showSuccessAlert('Call Ended', 'Call has been ended.')
      });
    } else {
      showSuccessAlert('Conference Call', `Starting group call with ${conversation?.name}...`, {
        text: 'End Call',
        onClick: () => showSuccessAlert('Call Ended', 'Conference call has been ended.')
      });
    }
  };

  // Handle video call functionality
  const handleVideoCall = () => {
    const conversation = conversations.find(c => c.id === activeConversation);
    if (conversation?.type === 'direct') {
      showSuccessAlert('Video Call Started', `Video calling ${conversation.name}...`, {
        text: 'End Call',
        onClick: () => showSuccessAlert('Call Ended', 'Video call has been ended.')
      });
    } else {
      showSuccessAlert('Video Conference', `Starting video conference with ${conversation?.name}...`, {
        text: 'End Call',
        onClick: () => showSuccessAlert('Call Ended', 'Video conference has been ended.')
      });
    }
  };

  // Handle file attachment
  const handleFileAttachment = () => {
    fileInputRef.current?.click();
  };

  // Handle file selection
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && activeConversation) {
      // Create file URL for download
      const fileUrl = URL.createObjectURL(file);

      // Create preview for images
      let preview: string | undefined;
      if (file.type.startsWith('image/')) {
        preview = fileUrl;
      }

      // Format file size
      const formatFileSize = (bytes: number): string => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
      };

      const message: ChatMessage = {
        id: `${activeConversation}-${Date.now()}`,
        senderId: currentUser?.id || 'current',
        senderName: currentUser?.name || 'You',
        message: `📎 Shared file: ${file.name}`,
        timestamp: new Date().toISOString(),
        type: 'file',
        fileData: {
          name: file.name,
          size: file.size,
          type: file.type,
          url: fileUrl,
          preview: preview
        }
      };

      // Update messages
      const updatedMessages = [...messages, message];
      setMessages(updatedMessages);
      setAllMessages(prev => ({
        ...prev,
        [activeConversation]: updatedMessages
      }));

      // Update conversation
      setConversations(prev => prev.map(conv =>
        conv.id === activeConversation
          ? { ...conv, lastMessage: message, updatedAt: message.timestamp }
          : conv
      ));

      scrollToBottom();
      showSuccessAlert('File Shared', `${file.name} (${formatFileSize(file.size)}) has been shared with the team.`);
    }
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Handle conversation info
  const handleConversationInfo = () => {
    setShowConversationInfo(true);
  };

  // Get file icon based on file type
  const getFileIcon = (fileType: string): string => {
    if (fileType.startsWith('image/')) return 'fas fa-image text-green-500';
    if (fileType.includes('pdf')) return 'fas fa-file-pdf text-red-500';
    if (fileType.includes('word') || fileType.includes('document')) return 'fas fa-file-word text-blue-500';
    if (fileType.includes('excel') || fileType.includes('spreadsheet')) return 'fas fa-file-excel text-green-600';
    if (fileType.includes('powerpoint') || fileType.includes('presentation')) return 'fas fa-file-powerpoint text-orange-500';
    if (fileType.includes('zip') || fileType.includes('rar')) return 'fas fa-file-archive text-yellow-600';
    if (fileType.includes('video/')) return 'fas fa-file-video text-purple-500';
    if (fileType.includes('audio/')) return 'fas fa-file-audio text-pink-500';
    return 'fas fa-file text-gray-500';
  };

  // Format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Handle file download
  const handleFileDownload = (fileData: ChatMessage['fileData'], fileName: string) => {
    if (!fileData?.url) return;

    const link = document.createElement('a');
    link.href = fileData.url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showSuccessAlert('Download Started', `${fileName} is being downloaded to your device.`);
  };

  // Handle file viewing
  const handleFileView = (fileData: ChatMessage['fileData']) => {
    if (!fileData) return;
    setViewingFile(fileData);
    setShowFileViewer(true);
  };

  // Check if file can be previewed
  const canPreviewFile = (fileType: string): boolean => {
    return fileType.startsWith('image/') ||
           fileType.includes('pdf') ||
           fileType.includes('text/') ||
           fileType.includes('video/') ||
           fileType.includes('audio/');
  };

  const filteredConversations = conversations.filter(conv =>
    conv.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredTeamMembers = teamMembers.filter(member =>
    member.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl h-5/6 flex overflow-hidden">
        {/* Sidebar */}
        <div className="w-80 bg-gray-50 border-r border-gray-200 flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-gray-200 bg-white">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                <i className="fas fa-comments mr-2 text-blue-600"></i>
                Team Messenger
              </h2>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <i className="fas fa-times text-lg"></i>
              </button>
            </div>

            {/* Search */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
            </div>
          </div>

          {/* New Chat Button */}
          <div className="p-3 border-b border-gray-200">
            <button
              onClick={() => setShowNewChat(!showNewChat)}
              className="w-full flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <i className="fas fa-plus mr-2"></i>
              New Chat
            </button>
          </div>

          {/* Conversations List */}
          <div className="flex-1 overflow-y-auto">
            {showNewChat ? (
              <div className="p-3">
                <h3 className="text-sm font-medium text-gray-700 mb-3">Team Members</h3>
                {filteredTeamMembers.map(member => (
                  <div
                    key={member.id}
                    onClick={() => {
                      // Check if conversation already exists
                      let existingConv = conversations.find(conv =>
                        conv.type === 'direct' &&
                        conv.participants.includes(member.id) &&
                        conv.participants.includes(currentUser?.id || 'current')
                      );

                      if (!existingConv) {
                        // Create new direct conversation
                        const newConv: Conversation = {
                          id: `direct-${member.id}-${Date.now()}`,
                          type: 'direct',
                          name: member.name,
                          participants: [currentUser?.id || 'current', member.id],
                          unreadCount: 0,
                          lastMessage: undefined
                        };

                        setConversations(prev => [newConv, ...prev]);
                        existingConv = newConv;
                      }

                      // Open the conversation
                      setActiveConversation(existingConv.id);
                      loadMessages(existingConv.id);
                      setShowNewChat(false);
                      showSuccessAlert('Chat Opened', `Started conversation with ${member.name}`);
                    }}
                    className="flex items-center p-3 hover:bg-gray-100 rounded-lg cursor-pointer transition-colors"
                  >
                    <div className="relative">
                      <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-medium">
                        {member.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-white ${getStatusColor(member.status)}`}></div>
                    </div>
                    <div className="ml-3 flex-1">
                      <p className="text-sm font-medium text-gray-900">{member.name}</p>
                      <p className="text-xs text-gray-500">{member.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div>
                {filteredConversations.map(conversation => (
                  <div
                    key={conversation.id}
                    onClick={() => {
                      setActiveConversation(conversation.id);
                      loadMessages(conversation.id);
                    }}
                    className={`p-4 border-b border-gray-100 cursor-pointer transition-colors ${
                      activeConversation === conversation.id ? 'bg-blue-50 border-blue-200' : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <div className="relative">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-medium">
                          {conversation.type === 'group' ? (
                            <i className="fas fa-users"></i>
                          ) : (
                            conversation.name.split(' ').map(n => n[0]).join('')
                          )}
                        </div>
                        {conversation.unreadCount > 0 && (
                          <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                            {conversation.unreadCount}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-gray-900 truncate">{conversation.name}</p>
                          <span className="text-xs text-gray-500">
                            {conversation.lastMessage && formatTime(conversation.lastMessage.timestamp)}
                          </span>
                        </div>
                        {conversation.lastMessage && (
                          <p className="text-sm text-gray-600 truncate mt-1">
                            {conversation.lastMessage.senderName}: {conversation.lastMessage.message}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col">
          {activeConversation ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-gray-200 bg-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-medium">
                      {conversations.find(c => c.id === activeConversation)?.type === 'group' ? (
                        <i className="fas fa-users"></i>
                      ) : (
                        conversations.find(c => c.id === activeConversation)?.name.split(' ').map(n => n[0]).join('')
                      )}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        {conversations.find(c => c.id === activeConversation)?.name}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {conversations.find(c => c.id === activeConversation)?.type === 'group'
                          ? `${conversations.find(c => c.id === activeConversation)?.participants.length} members`
                          : 'Online'
                        }
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={handleCall}
                      className="p-2 text-gray-400 hover:text-green-600 transition-colors"
                      title="Start voice call"
                    >
                      <i className="fas fa-phone"></i>
                    </button>
                    <button
                      onClick={handleVideoCall}
                      className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
                      title="Start video call"
                    >
                      <i className="fas fa-video"></i>
                    </button>
                    <button
                      onClick={handleConversationInfo}
                      className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                      title="Conversation info"
                    >
                      <i className="fas fa-info-circle"></i>
                    </button>
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map(message => (
                  <div
                    key={message.id}
                    className={`flex ${message.senderId === (currentUser?.id || 'current') ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`max-w-xs lg:max-w-md ${
                      message.type === 'file' ? 'max-w-sm lg:max-w-lg' : ''
                    }`}>
                      {message.senderId !== (currentUser?.id || 'current') && (
                        <p className="text-xs font-medium mb-1 text-gray-600">{message.senderName}</p>
                      )}

                      {message.type === 'file' && message.fileData ? (
                        // File message with preview
                        <div className={`rounded-lg border-2 overflow-hidden ${
                          message.senderId === (currentUser?.id || 'current')
                            ? 'bg-blue-50 border-blue-200'
                            : 'bg-white border-gray-200'
                        }`}>
                          {/* File preview */}
                          {message.fileData.preview ? (
                            <div className="relative cursor-pointer" onClick={() => handleFileView(message.fileData)}>
                              <img
                                src={message.fileData.preview}
                                alt={message.fileData.name}
                                className="w-full h-48 object-cover hover:opacity-90 transition-opacity"
                                onError={(e) => {
                                  // Hide image if it fails to load
                                  (e.target as HTMLImageElement).style.display = 'none';
                                }}
                              />
                              <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-10 transition-all flex items-center justify-center">
                                <div className="opacity-0 hover:opacity-100 transition-opacity">
                                  <i className="fas fa-search-plus text-white text-2xl"></i>
                                </div>
                              </div>
                              <div className="absolute top-2 right-2 flex space-x-2">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleFileView(message.fileData);
                                  }}
                                  className="bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-70 transition-all"
                                  title="View image"
                                >
                                  <i className="fas fa-eye text-sm"></i>
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleFileDownload(message.fileData, message.fileData!.name);
                                  }}
                                  className="bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-70 transition-all"
                                  title="Download image"
                                >
                                  <i className="fas fa-download text-sm"></i>
                                </button>
                              </div>
                            </div>
                          ) : (
                            // Non-image file preview
                            <div className="p-4 flex items-center space-x-3 hover:bg-gray-50 transition-colors">
                              <div className="flex-shrink-0">
                                <i className={`${getFileIcon(message.fileData.type)} text-2xl`}></i>
                              </div>
                              <div
                                className="flex-1 min-w-0 cursor-pointer"
                                onClick={() => canPreviewFile(message.fileData!.type) ? handleFileView(message.fileData) : handleFileDownload(message.fileData, message.fileData!.name)}
                              >
                                <p className="text-sm font-medium text-gray-900 truncate hover:text-blue-600 transition-colors">
                                  {message.fileData.name}
                                  {canPreviewFile(message.fileData.type) && (
                                    <i className="fas fa-eye ml-2 text-xs text-gray-400"></i>
                                  )}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {formatFileSize(message.fileData.size)}
                                  {canPreviewFile(message.fileData.type) ? ' • Click to view' : ' • Click to download'}
                                </p>
                              </div>
                              <div className="flex space-x-2">
                                {canPreviewFile(message.fileData.type) && (
                                  <button
                                    onClick={() => handleFileView(message.fileData)}
                                    className="flex-shrink-0 bg-green-600 text-white px-3 py-1 rounded-md hover:bg-green-700 transition-colors text-sm"
                                    title="View file"
                                  >
                                    <i className="fas fa-eye mr-1"></i>
                                    View
                                  </button>
                                )}
                                <button
                                  onClick={() => handleFileDownload(message.fileData, message.fileData!.name)}
                                  className="flex-shrink-0 bg-blue-600 text-white px-3 py-1 rounded-md hover:bg-blue-700 transition-colors text-sm"
                                  title="Download file"
                                >
                                  <i className="fas fa-download mr-1"></i>
                                  Download
                                </button>
                              </div>
                            </div>
                          )}

                          {/* File info footer */}
                          <div className={`px-4 py-2 border-t ${
                            message.senderId === (currentUser?.id || 'current')
                              ? 'bg-blue-100 border-blue-200'
                              : 'bg-gray-50 border-gray-200'
                          }`}>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-2">
                                <i className="fas fa-paperclip text-xs text-gray-500"></i>
                                <span className="text-xs text-gray-600 truncate">
                                  {message.fileData.name}
                                </span>
                              </div>
                              <span className="text-xs text-gray-500">
                                {formatTime(message.timestamp)}
                              </span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        // Regular text message
                        <div className={`px-4 py-2 rounded-lg ${
                          message.senderId === (currentUser?.id || 'current')
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-900'
                        }`}>
                          <p className="text-sm">{message.message}</p>
                          <p className={`text-xs mt-1 ${
                            message.senderId === (currentUser?.id || 'current') ? 'text-blue-100' : 'text-gray-500'
                          }`}>
                            {formatTime(message.timestamp)}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <div className="p-4 border-t border-gray-200 bg-white">
                <div className="flex items-end space-x-3">
                  <button
                    onClick={handleFileAttachment}
                    className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
                    title="Attach file"
                  >
                    <i className="fas fa-paperclip"></i>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={handleFileSelect}
                    className="hidden"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.gif,.bmp,.svg,.mp4,.mov,.avi,.mp3,.wav,.zip,.rar,.txt,.csv"
                  />
                  <div className="flex-1">
                    <textarea
                      ref={messageInputRef}
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="Type a message..."
                      rows={1}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                    />
                  </div>
                  <button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim()}
                    className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <i className="fas fa-paper-plane"></i>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-gray-50">
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-comments text-blue-600 text-2xl"></i>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Select a conversation</h3>
                <p className="text-gray-500">Choose a conversation from the sidebar to start messaging</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Conversation Info Modal */}
      {showConversationInfo && activeConversation && (
        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-10">
          <div className="bg-white rounded-lg shadow-xl w-96 max-h-96 overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Conversation Info</h3>
                <button
                  onClick={() => setShowConversationInfo(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>

              {(() => {
                const conversation = conversations.find(c => c.id === activeConversation);
                if (!conversation) return null;

                return (
                  <div className="space-y-4">
                    <div className="text-center">
                      <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-xl mx-auto mb-3">
                        {conversation.type === 'group' ? (
                          <i className="fas fa-users"></i>
                        ) : (
                          conversation.name.split(' ').map(n => n[0]).join('')
                        )}
                      </div>
                      <h4 className="text-xl font-semibold text-gray-900">{conversation.name}</h4>
                      <p className="text-sm text-gray-500 capitalize">{conversation.type} conversation</p>
                    </div>

                    <div className="border-t pt-4">
                      <h5 className="text-sm font-medium text-gray-700 mb-3">Participants ({conversation.participants.length})</h5>
                      <div className="space-y-2">
                        {conversation.participants.map(participantId => {
                          const member = teamMembers.find(m => m.id === participantId) ||
                                        (participantId === (currentUser?.id || 'current') ?
                                         { id: participantId, name: currentUser?.name || 'You', role: currentUser?.role || 'User', status: 'online' as const } :
                                         null);

                          if (!member) return null;

                          return (
                            <div key={participantId} className="flex items-center space-x-3">
                              <div className="relative">
                                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                                  {member.name.split(' ').map((n: string) => n[0]).join('')}
                                </div>
                                <div className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-white ${getStatusColor(member.status)}`}></div>
                              </div>
                              <div className="flex-1">
                                <p className="text-sm font-medium text-gray-900">{member.name}</p>
                                <p className="text-xs text-gray-500">{member.role}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {conversation.type === 'group' && (
                      <div className="border-t pt-4">
                        <h5 className="text-sm font-medium text-gray-700 mb-2">Actions</h5>
                        <div className="space-y-2">
                          <button className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors">
                            <i className="fas fa-user-plus mr-2"></i>
                            Add participants
                          </button>
                          <button className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors">
                            <i className="fas fa-bell-slash mr-2"></i>
                            Mute notifications
                          </button>
                          <button className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md transition-colors">
                            <i className="fas fa-sign-out-alt mr-2"></i>
                            Leave conversation
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* File Viewer Modal */}
      {showFileViewer && viewingFile && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center">
          <div className="relative w-full h-full flex items-center justify-center p-4">
            {/* Close button */}
            <button
              onClick={() => {
                setShowFileViewer(false);
                setViewingFile(null);
              }}
              className="absolute top-4 right-4 text-white bg-black bg-opacity-50 hover:bg-opacity-70 rounded-full p-3 transition-all z-10"
            >
              <i className="fas fa-times text-xl"></i>
            </button>

            {/* Download button */}
            <button
              onClick={() => handleFileDownload(viewingFile, viewingFile.name)}
              className="absolute top-4 right-20 text-white bg-black bg-opacity-50 hover:bg-opacity-70 rounded-full p-3 transition-all z-10"
              title="Download file"
            >
              <i className="fas fa-download text-xl"></i>
            </button>

            {/* File content */}
            <div className="max-w-full max-h-full overflow-auto bg-white rounded-lg shadow-2xl">
              {viewingFile.url === '#' ? (
                // Mock file - show preview interface
                <div className="p-8 text-center min-w-96">
                  <i className={`${getFileIcon(viewingFile.type)} text-6xl mb-4`}></i>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{viewingFile.name}</h3>
                  <p className="text-sm text-gray-600 mb-4">{formatFileSize(viewingFile.size)}</p>

                  {viewingFile.type.includes('pdf') ? (
                    <div className="bg-gray-100 p-6 rounded-lg mb-6">
                      <div className="text-left space-y-2">
                        <div className="font-semibold text-blue-600">📋 SOP Temperature Guidelines</div>
                        <div className="text-sm text-gray-700">
                          <p>• Cooler temperature must be maintained between 32°F - 38°F</p>
                          <p>• Freezer temperature must be maintained at 0°F or below</p>
                          <p>• Temperature logs must be recorded every 2 hours</p>
                          <p>• Any deviations must be reported immediately</p>
                          <p>• Corrective actions must be documented</p>
                        </div>
                        <div className="text-xs text-gray-500 mt-4">
                          This is a preview of the SOP document content.
                        </div>
                      </div>
                    </div>
                  ) : viewingFile.type.startsWith('image/') ? (
                    <div className="bg-gray-100 p-6 rounded-lg mb-6">
                      <div className="w-64 h-48 bg-gradient-to-br from-blue-100 to-blue-200 rounded-lg flex items-center justify-center mx-auto">
                        <div className="text-center">
                          <i className="fas fa-image text-4xl text-blue-500 mb-2"></i>
                          <p className="text-sm text-gray-600">Image Preview</p>
                          <p className="text-xs text-gray-500">Sample image content</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-gray-100 p-6 rounded-lg mb-6">
                      <p className="text-gray-600">This is a sample file for demonstration purposes.</p>
                      <p className="text-sm text-gray-500 mt-2">In a real implementation, the actual file content would be displayed here.</p>
                    </div>
                  )}

                  <div className="flex justify-center space-x-4">
                    <button
                      onClick={() => {
                        setShowFileViewer(false);
                        setViewingFile(null);
                      }}
                      className="bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700 transition-colors"
                    >
                      <i className="fas fa-times mr-2"></i>
                      Close Preview
                    </button>
                    <button
                      onClick={() => showSuccessAlert('Download Started', 'In a real implementation, the file would be downloaded.')}
                      className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <i className="fas fa-download mr-2"></i>
                      Download File
                    </button>
                  </div>
                </div>
              ) : viewingFile.type.startsWith('image/') ? (
                // Real image viewer
                <div className="relative">
                  <img
                    src={viewingFile.url}
                    alt={viewingFile.name}
                    className="max-w-full max-h-[90vh] object-contain"
                    onError={(e) => {
                      // Fallback if image fails to load
                      (e.target as HTMLImageElement).style.display = 'none';
                      (e.target as HTMLImageElement).parentElement!.innerHTML = `
                        <div class="p-8 text-center">
                          <i class="fas fa-image text-6xl text-gray-400 mb-4"></i>
                          <p class="text-gray-600">Unable to load image</p>
                          <p class="text-sm text-gray-500">${viewingFile.name}</p>
                        </div>
                      `;
                    }}
                  />
                  <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-75 text-white p-4">
                    <p className="text-sm font-medium">{viewingFile.name}</p>
                    <p className="text-xs text-gray-300">{formatFileSize(viewingFile.size)}</p>
                  </div>
                </div>
              ) : viewingFile.type.includes('pdf') ? (
                // Real PDF viewer
                <div className="w-full h-[90vh] min-w-96">
                  <div className="bg-gray-100 p-4 border-b">
                    <h3 className="text-lg font-semibold text-gray-900">{viewingFile.name}</h3>
                    <p className="text-sm text-gray-600">{formatFileSize(viewingFile.size)}</p>
                  </div>
                  <iframe
                    src={`${viewingFile.url}#toolbar=1&navpanes=1&scrollbar=1`}
                    className="w-full h-full border-0"
                    title={viewingFile.name}
                    onError={() => {
                      console.log('PDF failed to load');
                    }}
                  />
                </div>
              ) : viewingFile.type.startsWith('video/') ? (
                // Real video viewer
                <div className="relative">
                  <video
                    controls
                    className="max-w-full max-h-[90vh]"
                    preload="metadata"
                    onError={() => {
                      console.log('Video failed to load');
                    }}
                  >
                    <source src={viewingFile.url} type={viewingFile.type} />
                    <div className="p-8 text-center">
                      <i className="fas fa-video text-6xl text-gray-400 mb-4"></i>
                      <p className="text-gray-600">Unable to load video</p>
                      <p className="text-sm text-gray-500">{viewingFile.name}</p>
                    </div>
                  </video>
                  <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-75 text-white p-4">
                    <p className="text-sm font-medium">{viewingFile.name}</p>
                    <p className="text-xs text-gray-300">{formatFileSize(viewingFile.size)}</p>
                  </div>
                </div>
              ) : viewingFile.type.startsWith('audio/') ? (
                // Real audio viewer
                <div className="p-8 text-center min-w-96">
                  <div className="mb-6">
                    <i className="fas fa-music text-6xl text-blue-500 mb-4"></i>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">{viewingFile.name}</h3>
                    <p className="text-sm text-gray-600">{formatFileSize(viewingFile.size)}</p>
                  </div>
                  <audio
                    controls
                    className="w-full max-w-md"
                    preload="metadata"
                    onError={() => {
                      console.log('Audio failed to load');
                    }}
                  >
                    <source src={viewingFile.url} type={viewingFile.type} />
                    <div className="text-gray-600">Unable to load audio file</div>
                  </audio>
                </div>
              ) : viewingFile.type.includes('text/') ? (
                // Real text file viewer
                <div className="w-full max-w-4xl h-[90vh] flex flex-col">
                  <div className="bg-gray-100 p-4 border-b">
                    <h3 className="text-lg font-semibold text-gray-900">{viewingFile.name}</h3>
                    <p className="text-sm text-gray-600">{formatFileSize(viewingFile.size)}</p>
                  </div>
                  <div className="flex-1 p-4 overflow-auto">
                    <iframe
                      src={viewingFile.url}
                      className="w-full h-full border-0"
                      title={viewingFile.name}
                      onError={() => {
                        console.log('Text file failed to load');
                      }}
                    />
                  </div>
                </div>
              ) : (
                // Unsupported file type
                <div className="p-8 text-center min-w-96">
                  <i className={`${getFileIcon(viewingFile.type)} text-6xl mb-4`}></i>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{viewingFile.name}</h3>
                  <p className="text-sm text-gray-600 mb-4">{formatFileSize(viewingFile.size)}</p>
                  <p className="text-gray-500 mb-6">This file type cannot be previewed in the browser.</p>
                  <button
                    onClick={() => handleFileDownload(viewingFile, viewingFile.name)}
                    className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <i className="fas fa-download mr-2"></i>
                    Download to View
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeamMessenger;
