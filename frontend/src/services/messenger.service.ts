// Team Messenger Service for SOP Documentation System

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  email: string;
  avatar?: string;
  status: 'online' | 'away' | 'offline';
  lastSeen?: string;
  department: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  message: string;
  timestamp: string;
  type: 'text' | 'file' | 'system' | 'sop-reference';
  edited?: boolean;
  editedAt?: string;
  replyTo?: string;
  attachments?: MessageAttachment[];
  sopReference?: SOPReference;
  reactions?: MessageReaction[];
}

export interface MessageAttachment {
  id: string;
  name: string;
  type: string;
  size: number;
  url: string;
}

export interface SOPReference {
  id: string;
  title: string;
  documentNumber: string;
  type: 'form' | 'template' | 'submission';
}

export interface MessageReaction {
  emoji: string;
  userId: string;
  userName: string;
}

export interface Conversation {
  id: string;
  type: 'direct' | 'group' | 'sop-discussion';
  name: string;
  description?: string;
  participants: string[];
  admins: string[];
  lastMessage?: ChatMessage;
  unreadCount: number;
  avatar?: string;
  createdAt: string;
  updatedAt: string;
  sopContext?: {
    sopId: string;
    sopTitle: string;
    documentNumber: string;
  };
}

class MessengerService {
  private baseURL = '/api';
  private conversations: Conversation[] = [];
  private teamMembers: TeamMember[] = [];
  private currentUser: any = null;
  private messageSubscribers: ((conversations: Conversation[]) => void)[] = [];

  // Initialize service
  initialize(currentUser: any) {
    this.currentUser = currentUser;
    this.loadInitialData();
  }

  // Load initial data from API
  private async loadInitialData() {
    try {
      await Promise.all([
        this.loadConversations(),
        this.loadTeamMembers()
      ]);
    } catch (error) {
      console.error('Error loading messenger data:', error);
      // Fall back to empty arrays
      this.conversations = [];
      this.teamMembers = [];
    }
  }

  // Load conversations from API
  private async loadConversations() {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${this.baseURL}/conversations`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const result = await response.json();
        this.conversations = result.data || [];
      } else {
        // Fallback to empty array if API fails
        this.conversations = [];
      }
      this.notifySubscribers();
    } catch (error) {
      console.error('Error loading conversations:', error);
    }
  }

  // Load team members from API
  private async loadTeamMembers() {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${this.baseURL}/users`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const result = await response.json();
        // Transform backend user format to frontend team member format
        this.teamMembers = (result.data || []).map((user: any) => ({
          id: user._id,
          name: user.name,
          role: user.role,
          email: user.email,
          status: user.status || 'offline',
          lastSeen: user.lastSeen,
          department: user.department,
          avatar: user.avatar
        }));
      } else {
        // Fallback to empty array if API fails
        this.teamMembers = [];
      }
    } catch (error) {
      console.error('Error loading team members:', error);
    }
  }



  // Get all conversations
  getConversations(): Conversation[] {
    return this.conversations.sort((a, b) =>
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  // Get team members
  getTeamMembers(): TeamMember[] {
    return this.teamMembers;
  }

  // Get conversation by ID
  getConversation(id: string): Conversation | undefined {
    return this.conversations.find(conv => conv.id === id);
  }

  // Get messages for a conversation
  async getMessages(conversationId: string): Promise<ChatMessage[]> {
    try {
      const token = localStorage.getItem('token');
      if (!token) return [];

      const response = await fetch(`${this.baseURL}/conversations/${conversationId}/messages`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        // Transform backend message format to frontend format
        return (data.data || []).map((msg: any) => ({
          id: msg._id,
          conversationId: msg.conversation,
          senderId: msg.sender._id,
          senderName: msg.sender.name,
          senderAvatar: msg.sender.avatar,
          message: msg.content,
          timestamp: msg.createdAt,
          type: msg.type,
          edited: msg.edited,
          editedAt: msg.editedAt,
          replyTo: msg.replyTo,
          attachments: msg.attachments,
          sopReference: msg.sopReference,
          reactions: msg.reactions
        }));
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    }
    return [];
  }

  // Send a message
  async sendMessage(conversationId: string, message: string, type: 'text' | 'file' | 'sop-reference' = 'text'): Promise<ChatMessage> {
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('No authentication token');

      const response = await fetch(`${this.baseURL}/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          content: message.trim(),
          type
        })
      });

      if (response.ok) {
        const data = await response.json();
        const newMessage: ChatMessage = {
          id: data.data._id,
          conversationId: data.data.conversation,
          senderId: data.data.sender._id,
          senderName: data.data.sender.name,
          senderAvatar: data.data.sender.avatar,
          message: data.data.content,
          timestamp: data.data.createdAt,
          type: data.data.type,
          edited: data.data.edited,
          editedAt: data.data.editedAt,
          replyTo: data.data.replyTo,
          attachments: data.data.attachments,
          sopReference: data.data.sopReference,
          reactions: data.data.reactions
        };

        // Refresh conversations to update last message
        await this.loadConversations();

        return newMessage;
      } else {
        throw new Error('Failed to send message');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }

  // Create new conversation
  async createConversation(type: 'direct' | 'group', name: string, participants: string[]): Promise<Conversation> {
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('No authentication token');

      const response = await fetch(`${this.baseURL}/conversations`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          type,
          name,
          participants
        })
      });

      if (response.ok) {
        const data = await response.json();
        const newConversation: Conversation = {
          id: data.data._id,
          type: data.data.type,
          name: data.data.name,
          description: data.data.description,
          participants: data.data.participants.map((p: any) => p.user._id || p.user),
          admins: data.data.admins,
          unreadCount: 0,
          createdAt: data.data.createdAt,
          updatedAt: data.data.updatedAt,
          avatar: data.data.avatar,
          sopContext: data.data.sopContext
        };

        // Refresh conversations list
        await this.loadConversations();

        return newConversation;
      } else {
        throw new Error('Failed to create conversation');
      }
    } catch (error) {
      console.error('Error creating conversation:', error);
      throw error;
    }
  }

  // Mark conversation as read
  async markAsRead(conversationId: string) {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${this.baseURL}/conversations/${conversationId}/read`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        // Update local conversation
        const conversationIndex = this.conversations.findIndex(conv => conv.id === conversationId);
        if (conversationIndex !== -1) {
          this.conversations[conversationIndex].unreadCount = 0;
          this.notifySubscribers();
        }
      }
    } catch (error) {
      console.error('Error marking conversation as read:', error);
    }
  }

  // Get total unread count
  getTotalUnreadCount(): number {
    return this.conversations.reduce((total, conv) => total + conv.unreadCount, 0);
  }

  // Subscribe to conversation updates
  subscribe(callback: (conversations: Conversation[]) => void): () => void {
    this.messageSubscribers.push(callback);
    return () => {
      this.messageSubscribers = this.messageSubscribers.filter(sub => sub !== callback);
    };
  }

  // Notify subscribers
  private notifySubscribers() {
    this.messageSubscribers.forEach(callback => callback(this.conversations));
  }

  // Search conversations and messages
  async searchMessages(query: string): Promise<{ conversation: Conversation; message: ChatMessage }[]> {
    // Mock search results
    return [];
  }

  // Create SOP-specific discussion
  async createSOPDiscussion(sopId: string, sopTitle: string, documentNumber: string): Promise<Conversation> {
    return this.createConversation(
      'group',
      `${documentNumber}: ${sopTitle} Discussion`,
      ['1', '2'] // Default participants
    );
  }

  // Format relative time
  formatRelativeTime(timestamp: string): string {
    const now = new Date();
    const date = new Date(timestamp);
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;

    return date.toLocaleDateString();
  }
}

// Export singleton instance
export const messengerService = new MessengerService();
export default messengerService;
