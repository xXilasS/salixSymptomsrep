/**
 * 💬 MESSAGE PANEL COMPONENT TESTS
 * Tests for real-time messaging functionality
 */

import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import MessagePanel from '../MessagePanel';
import { UnifiedNotificationService } from '../../services/unified-notification.service';

// Mock the unified notification service
jest.mock('../../services/unified-notification.service');

const MockedUnifiedNotificationService = UnifiedNotificationService as jest.MockedClass<typeof UnifiedNotificationService>;

// Mock data
const mockMessages = [
  {
    id: '1',
    from: {
      id: 'user-1',
      name: 'John Doe',
      email: 'john@example.com'
    },
    to: {
      id: 'user-2',
      name: 'Jane Smith',
      email: 'jane@example.com'
    },
    subject: 'SOP Review Required',
    content: 'Please review the attached SOP submission.',
    timestamp: new Date().toISOString(),
    read: false,
    priority: 'high',
    attachments: [
      {
        id: 'att-1',
        name: 'sop-document.pdf',
        size: 1024000,
        type: 'application/pdf'
      }
    ]
  },
  {
    id: '2',
    from: {
      id: 'user-2',
      name: 'Jane Smith',
      email: 'jane@example.com'
    },
    to: {
      id: 'user-1',
      name: 'John Doe',
      email: 'john@example.com'
    },
    subject: 'Re: SOP Review Required',
    content: 'I have reviewed the SOP and it looks good. Approved.',
    timestamp: new Date(Date.now() - 60000).toISOString(),
    read: true,
    priority: 'medium',
    attachments: []
  },
  {
    id: '3',
    from: {
      id: 'system',
      name: 'System',
      email: 'system@salix.com'
    },
    to: {
      id: 'user-1',
      name: 'John Doe',
      email: 'john@example.com'
    },
    subject: 'System Maintenance Notice',
    content: 'Scheduled maintenance will occur tonight from 2-4 AM.',
    timestamp: new Date(Date.now() - 120000).toISOString(),
    read: false,
    priority: 'low',
    attachments: []
  }
];

const mockCurrentUser = {
  id: 'user-1',
  name: 'John Doe',
  email: 'john@example.com',
  role: 'qa'
};

const createTestQueryClient = () => {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        cacheTime: 0,
      },
    },
  });
};

const renderWithQueryClient = (component: React.ReactElement) => {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      {component}
    </QueryClientProvider>
  );
};

describe('MessagePanel Component', () => {
  let mockServiceInstance: jest.Mocked<UnifiedNotificationService>;

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();

    // Create mock service instance
    mockServiceInstance = {
      getMessages: jest.fn(),
      sendMessage: jest.fn(),
      markMessageAsRead: jest.fn(),
      deleteMessage: jest.fn(),
      getUnreadMessageCount: jest.fn(),
      subscribe: jest.fn(),
      unsubscribe: jest.fn(),
      cleanup: jest.fn(),
      isPolling: false,
      lastPollTime: null
    } as any;

    // Mock the service constructor
    MockedUnifiedNotificationService.mockImplementation(() => mockServiceInstance);

    // Mock current user context
    jest.mock('../../contexts/AuthContext', () => ({
      useAuth: () => ({
        user: mockCurrentUser,
        isAuthenticated: true
      })
    }));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Initial Render', () => {
    test('should render message panel with inbox', async () => {
      mockServiceInstance.getMessages.mockResolvedValue({
        success: true,
        data: mockMessages,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      mockServiceInstance.getUnreadMessageCount.mockResolvedValue({
        success: true,
        data: { count: 2 }
      });

      renderWithQueryClient(<MessagePanel />);

      expect(screen.getByText('Messages')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /compose/i })).toBeInTheDocument();
    });

    test('should display unread message count', async () => {
      mockServiceInstance.getMessages.mockResolvedValue({
        success: true,
        data: mockMessages,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      mockServiceInstance.getUnreadMessageCount.mockResolvedValue({
        success: true,
        data: { count: 2 }
      });

      renderWithQueryClient(<MessagePanel />);

      await waitFor(() => {
        expect(screen.getByText('2')).toBeInTheDocument();
      });
    });

    test('should load and display messages', async () => {
      mockServiceInstance.getMessages.mockResolvedValue({
        success: true,
        data: mockMessages,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      renderWithQueryClient(<MessagePanel />);

      await waitFor(() => {
        expect(screen.getByText('SOP Review Required')).toBeInTheDocument();
        expect(screen.getByText('Re: SOP Review Required')).toBeInTheDocument();
        expect(screen.getByText('System Maintenance Notice')).toBeInTheDocument();
      });
    });

    test('should handle loading state', () => {
      mockServiceInstance.getMessages.mockImplementation(
        () => new Promise(() => {}) // Never resolves
      );

      renderWithQueryClient(<MessagePanel />);

      expect(screen.getByText('Loading messages...')).toBeInTheDocument();
    });

    test('should handle error state', async () => {
      mockServiceInstance.getMessages.mockRejectedValue(new Error('Network error'));

      renderWithQueryClient(<MessagePanel />);

      await waitFor(() => {
        expect(screen.getByText(/failed to load messages/i)).toBeInTheDocument();
      });
    });

    test('should handle empty message list', async () => {
      mockServiceInstance.getMessages.mockResolvedValue({
        success: true,
        data: [],
        pagination: { total: 0, page: 1, limit: 10 }
      });

      renderWithQueryClient(<MessagePanel />);

      await waitFor(() => {
        expect(screen.getByText('No messages found')).toBeInTheDocument();
      });
    });
  });

  describe('Message List', () => {
    beforeEach(() => {
      mockServiceInstance.getMessages.mockResolvedValue({
        success: true,
        data: mockMessages,
        pagination: { total: 3, page: 1, limit: 10 }
      });
    });

    test('should display message preview information', async () => {
      renderWithQueryClient(<MessagePanel />);

      await waitFor(() => {
        // Check sender names
        expect(screen.getByText('John Doe')).toBeInTheDocument();
        expect(screen.getByText('Jane Smith')).toBeInTheDocument();
        expect(screen.getByText('System')).toBeInTheDocument();

        // Check subjects
        expect(screen.getByText('SOP Review Required')).toBeInTheDocument();
        expect(screen.getByText('Re: SOP Review Required')).toBeInTheDocument();
        expect(screen.getByText('System Maintenance Notice')).toBeInTheDocument();

        // Check timestamps
        expect(screen.getByText(/just now|few seconds ago/i)).toBeInTheDocument();
        expect(screen.getByText(/minute ago/i)).toBeInTheDocument();
      });
    });

    test('should show unread message indicators', async () => {
      renderWithQueryClient(<MessagePanel />);

      await waitFor(() => {
        const unreadMessages = screen.getAllByTestId('unread-indicator');
        expect(unreadMessages).toHaveLength(2); // Two unread messages
      });
    });

    test('should show priority indicators', async () => {
      renderWithQueryClient(<MessagePanel />);

      await waitFor(() => {
        expect(screen.getByTestId('priority-high')).toBeInTheDocument();
        expect(screen.getByTestId('priority-medium')).toBeInTheDocument();
        expect(screen.getByTestId('priority-low')).toBeInTheDocument();
      });
    });

    test('should show attachment indicators', async () => {
      renderWithQueryClient(<MessagePanel />);

      await waitFor(() => {
        const attachmentIndicators = screen.getAllByTestId('attachment-indicator');
        expect(attachmentIndicators).toHaveLength(1); // One message with attachment
      });
    });

    test('should filter messages by read status', async () => {
      const user = userEvent.setup();

      renderWithQueryClient(<MessagePanel />);

      await waitFor(() => {
        expect(screen.getByText('SOP Review Required')).toBeInTheDocument();
      });

      const unreadFilter = screen.getByRole('button', { name: /unread/i });
      await user.click(unreadFilter);

      // Should filter to show only unread messages
      expect(mockServiceInstance.getMessages).toHaveBeenCalledWith({
        read: false,
        page: 1,
        limit: 10
      });
    });

    test('should search messages', async () => {
      const user = userEvent.setup();

      renderWithQueryClient(<MessagePanel />);

      const searchInput = screen.getByPlaceholderText(/search messages/i);
      await user.type(searchInput, 'SOP Review');

      // Should debounce and search
      await waitFor(() => {
        expect(mockServiceInstance.getMessages).toHaveBeenCalledWith({
          search: 'SOP Review',
          page: 1,
          limit: 10
        });
      });
    });
  });

  describe('Message Details', () => {
    beforeEach(() => {
      mockServiceInstance.getMessages.mockResolvedValue({
        success: true,
        data: mockMessages,
        pagination: { total: 3, page: 1, limit: 10 }
      });
    });

    test('should open message details on click', async () => {
      const user = userEvent.setup();

      renderWithQueryClient(<MessagePanel />);

      await waitFor(() => {
        expect(screen.getByText('SOP Review Required')).toBeInTheDocument();
      });

      const messageItem = screen.getByText('SOP Review Required').closest('[data-testid="message-item"]');
      await user.click(messageItem!);

      await waitFor(() => {
        expect(screen.getByText('Please review the attached SOP submission.')).toBeInTheDocument();
      });
    });

    test('should mark message as read when opened', async () => {
      const user = userEvent.setup();

      mockServiceInstance.markMessageAsRead.mockResolvedValue({
        success: true,
        data: { id: '1' }
      });

      renderWithQueryClient(<MessagePanel />);

      await waitFor(() => {
        expect(screen.getByText('SOP Review Required')).toBeInTheDocument();
      });

      const messageItem = screen.getByText('SOP Review Required').closest('[data-testid="message-item"]');
      await user.click(messageItem!);

      expect(mockServiceInstance.markMessageAsRead).toHaveBeenCalledWith('1');
    });

    test('should display message attachments', async () => {
      const user = userEvent.setup();

      renderWithQueryClient(<MessagePanel />);

      await waitFor(() => {
        expect(screen.getByText('SOP Review Required')).toBeInTheDocument();
      });

      const messageItem = screen.getByText('SOP Review Required').closest('[data-testid="message-item"]');
      await user.click(messageItem!);

      await waitFor(() => {
        expect(screen.getByText('sop-document.pdf')).toBeInTheDocument();
        expect(screen.getByText('1.0 MB')).toBeInTheDocument();
      });
    });

    test('should allow downloading attachments', async () => {
      const user = userEvent.setup();

      // Mock URL.createObjectURL
      global.URL.createObjectURL = jest.fn(() => 'blob:mock-url');
      global.URL.revokeObjectURL = jest.fn();

      renderWithQueryClient(<MessagePanel />);

      await waitFor(() => {
        expect(screen.getByText('SOP Review Required')).toBeInTheDocument();
      });

      const messageItem = screen.getByText('SOP Review Required').closest('[data-testid="message-item"]');
      await user.click(messageItem!);

      await waitFor(() => {
        expect(screen.getByText('sop-document.pdf')).toBeInTheDocument();
      });

      const downloadButton = screen.getByRole('button', { name: /download/i });
      await user.click(downloadButton);

      // Should trigger download
      expect(global.URL.createObjectURL).toHaveBeenCalled();
    });

    test('should allow replying to messages', async () => {
      const user = userEvent.setup();

      renderWithQueryClient(<MessagePanel />);

      await waitFor(() => {
        expect(screen.getByText('SOP Review Required')).toBeInTheDocument();
      });

      const messageItem = screen.getByText('SOP Review Required').closest('[data-testid="message-item"]');
      await user.click(messageItem!);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /reply/i })).toBeInTheDocument();
      });

      const replyButton = screen.getByRole('button', { name: /reply/i });
      await user.click(replyButton);

      // Should open compose modal with reply context
      await waitFor(() => {
        expect(screen.getByText('Reply to: SOP Review Required')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Re: SOP Review Required')).toBeInTheDocument();
      });
    });

    test('should allow forwarding messages', async () => {
      const user = userEvent.setup();

      renderWithQueryClient(<MessagePanel />);

      await waitFor(() => {
        expect(screen.getByText('SOP Review Required')).toBeInTheDocument();
      });

      const messageItem = screen.getByText('SOP Review Required').closest('[data-testid="message-item"]');
      await user.click(messageItem!);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /forward/i })).toBeInTheDocument();
      });

      const forwardButton = screen.getByRole('button', { name: /forward/i });
      await user.click(forwardButton);

      // Should open compose modal with forward context
      await waitFor(() => {
        expect(screen.getByText('Forward: SOP Review Required')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Fwd: SOP Review Required')).toBeInTheDocument();
      });
    });

    test('should allow deleting messages', async () => {
      const user = userEvent.setup();

      mockServiceInstance.deleteMessage.mockResolvedValue({
        success: true,
        data: { id: '1' }
      });

      renderWithQueryClient(<MessagePanel />);

      await waitFor(() => {
        expect(screen.getByText('SOP Review Required')).toBeInTheDocument();
      });

      const messageItem = screen.getByText('SOP Review Required').closest('[data-testid="message-item"]');
      await user.click(messageItem!);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();
      });

      const deleteButton = screen.getByRole('button', { name: /delete/i });
      await user.click(deleteButton);

      // Should show confirmation dialog
      await waitFor(() => {
        expect(screen.getByText('Are you sure you want to delete this message?')).toBeInTheDocument();
      });

      const confirmButton = screen.getByRole('button', { name: /confirm/i });
      await user.click(confirmButton);

      expect(mockServiceInstance.deleteMessage).toHaveBeenCalledWith('1');
    });
  });

  describe('Compose Message', () => {
    beforeEach(() => {
      mockServiceInstance.getMessages.mockResolvedValue({
        success: true,
        data: mockMessages,
        pagination: { total: 3, page: 1, limit: 10 }
      });
    });

    test('should open compose modal', async () => {
      const user = userEvent.setup();

      renderWithQueryClient(<MessagePanel />);

      const composeButton = screen.getByRole('button', { name: /compose/i });
      await user.click(composeButton);

      await waitFor(() => {
        expect(screen.getByText('Compose Message')).toBeInTheDocument();
        expect(screen.getByLabelText(/to/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/subject/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/message/i)).toBeInTheDocument();
      });
    });

    test('should send new message', async () => {
      const user = userEvent.setup();

      mockServiceInstance.sendMessage.mockResolvedValue({
        success: true,
        data: { id: 'new-message-1' }
      });

      renderWithQueryClient(<MessagePanel />);

      const composeButton = screen.getByRole('button', { name: /compose/i });
      await user.click(composeButton);

      await waitFor(() => {
        expect(screen.getByText('Compose Message')).toBeInTheDocument();
      });

      // Fill out the form
      const toInput = screen.getByLabelText(/to/i);
      const subjectInput = screen.getByLabelText(/subject/i);
      const messageInput = screen.getByLabelText(/message/i);

      await user.type(toInput, 'jane@example.com');
      await user.type(subjectInput, 'Test Message');
      await user.type(messageInput, 'This is a test message.');

      const sendButton = screen.getByRole('button', { name: /send/i });
      await user.click(sendButton);

      expect(mockServiceInstance.sendMessage).toHaveBeenCalledWith({
        to: 'jane@example.com',
        subject: 'Test Message',
        content: 'This is a test message.',
        priority: 'medium',
        attachments: []
      });
    });

    test('should validate required fields', async () => {
      const user = userEvent.setup();

      renderWithQueryClient(<MessagePanel />);

      const composeButton = screen.getByRole('button', { name: /compose/i });
      await user.click(composeButton);

      await waitFor(() => {
        expect(screen.getByText('Compose Message')).toBeInTheDocument();
      });

      const sendButton = screen.getByRole('button', { name: /send/i });
      await user.click(sendButton);

      // Should show validation errors
      await waitFor(() => {
        expect(screen.getByText('Recipient is required')).toBeInTheDocument();
        expect(screen.getByText('Subject is required')).toBeInTheDocument();
        expect(screen.getByText('Message is required')).toBeInTheDocument();
      });
    });

    test('should handle file attachments', async () => {
      const user = userEvent.setup();

      renderWithQueryClient(<MessagePanel />);

      const composeButton = screen.getByRole('button', { name: /compose/i });
      await user.click(composeButton);

      await waitFor(() => {
        expect(screen.getByText('Compose Message')).toBeInTheDocument();
      });

      const fileInput = screen.getByLabelText(/attach files/i);
      const file = new File(['test content'], 'test.pdf', { type: 'application/pdf' });

      await user.upload(fileInput, file);

      await waitFor(() => {
        expect(screen.getByText('test.pdf')).toBeInTheDocument();
      });
    });

    test('should validate file size limits', async () => {
      const user = userEvent.setup();

      renderWithQueryClient(<MessagePanel />);

      const composeButton = screen.getByRole('button', { name: /compose/i });
      await user.click(composeButton);

      await waitFor(() => {
        expect(screen.getByText('Compose Message')).toBeInTheDocument();
      });

      const fileInput = screen.getByLabelText(/attach files/i);

      // Create a large file (>10MB)
      const largeFile = new File(['x'.repeat(11 * 1024 * 1024)], 'large.pdf', { type: 'application/pdf' });

      await user.upload(fileInput, largeFile);

      await waitFor(() => {
        expect(screen.getByText(/file size exceeds limit/i)).toBeInTheDocument();
      });
    });

    test('should set message priority', async () => {
      const user = userEvent.setup();

      renderWithQueryClient(<MessagePanel />);

      const composeButton = screen.getByRole('button', { name: /compose/i });
      await user.click(composeButton);

      await waitFor(() => {
        expect(screen.getByText('Compose Message')).toBeInTheDocument();
      });

      const prioritySelect = screen.getByLabelText(/priority/i);
      await user.selectOptions(prioritySelect, 'high');

      expect(prioritySelect).toHaveValue('high');
    });
  });

  describe('Real-time Updates', () => {
    test('should subscribe to message updates', async () => {
      renderWithQueryClient(<MessagePanel />);

      await waitFor(() => {
        expect(mockServiceInstance.subscribe).toHaveBeenCalledWith(
          'messages',
          expect.any(Function)
        );
      });
    });

    test('should handle new message notifications', async () => {
      const mockCallback = jest.fn();
      mockServiceInstance.subscribe.mockImplementation((channel, callback) => {
        mockCallback.mockImplementation(callback);
        return 'subscription-id';
      });

      mockServiceInstance.getMessages.mockResolvedValue({
        success: true,
        data: mockMessages,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      renderWithQueryClient(<MessagePanel />);

      // Simulate new message
      act(() => {
        mockCallback({
          type: 'new-message',
          data: {
            id: '4',
            from: { id: 'user-3', name: 'Bob Wilson', email: 'bob@example.com' },
            to: { id: 'user-1', name: 'John Doe', email: 'john@example.com' },
            subject: 'New Message',
            content: 'This is a new message',
            timestamp: new Date().toISOString(),
            read: false,
            priority: 'medium'
          }
        });
      });

      // Should trigger re-fetch of messages
      await waitFor(() => {
        expect(mockServiceInstance.getMessages).toHaveBeenCalledTimes(2);
      });
    });

    test('should cleanup subscriptions on unmount', () => {
      const { unmount } = renderWithQueryClient(<MessagePanel />);

      unmount();

      expect(mockServiceInstance.unsubscribe).toHaveBeenCalled();
      expect(mockServiceInstance.cleanup).toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    test('should have proper ARIA labels and roles', async () => {
      mockServiceInstance.getMessages.mockResolvedValue({
        success: true,
        data: mockMessages,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      renderWithQueryClient(<MessagePanel />);

      expect(screen.getByRole('main')).toHaveAttribute('aria-label', 'Message panel');
      expect(screen.getByRole('list')).toHaveAttribute('aria-label', 'Message list');

      await waitFor(() => {
        const messageItems = screen.getAllByRole('listitem');
        expect(messageItems).toHaveLength(3);

        messageItems.forEach(item => {
          expect(item).toHaveAttribute('aria-label');
        });
      });
    });

    test('should support keyboard navigation', async () => {
      const user = userEvent.setup();

      mockServiceInstance.getMessages.mockResolvedValue({
        success: true,
        data: mockMessages,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      renderWithQueryClient(<MessagePanel />);

      await waitFor(() => {
        expect(screen.getByText('SOP Review Required')).toBeInTheDocument();
      });

      // Should be able to navigate with keyboard
      const firstMessage = screen.getByText('SOP Review Required').closest('[data-testid="message-item"]');
      firstMessage?.focus();

      await user.keyboard('{Enter}');

      await waitFor(() => {
        expect(screen.getByText('Please review the attached SOP submission.')).toBeInTheDocument();
      });
    });

    test('should announce message updates to screen readers', async () => {
      renderWithQueryClient(<MessagePanel />);

      // Should have live region for announcements
      expect(screen.getByRole('status')).toBeInTheDocument();
    });
  });

  describe('Performance', () => {
    test('should virtualize large message lists', async () => {
      const largeMessageList = Array(1000).fill(null).map((_, i) => ({
        id: `message-${i}`,
        from: { id: 'user-1', name: 'Test User', email: 'test@example.com' },
        to: { id: 'user-2', name: 'Recipient', email: 'recipient@example.com' },
        subject: `Test Message ${i}`,
        content: `Test content ${i}`,
        timestamp: new Date().toISOString(),
        read: false,
        priority: 'medium',
        attachments: []
      }));

      mockServiceInstance.getMessages.mockResolvedValue({
        success: true,
        data: largeMessageList.slice(0, 20), // Paginated
        pagination: { total: 1000, page: 1, limit: 20 }
      });

      renderWithQueryClient(<MessagePanel />);

      await waitFor(() => {
        expect(screen.getByText('Test Message 0')).toBeInTheDocument();
      });

      // Should not render all 1000 messages at once
      expect(screen.queryByText('Test Message 500')).not.toBeInTheDocument();
    });

    test('should debounce search input', async () => {
      const user = userEvent.setup();

      mockServiceInstance.getMessages.mockResolvedValue({
        success: true,
        data: mockMessages,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      renderWithQueryClient(<MessagePanel />);

      const searchInput = screen.getByPlaceholderText(/search messages/i);

      // Type rapidly
      await user.type(searchInput, 'test search query');

      // Should debounce and only make one API call
      await waitFor(() => {
        expect(mockServiceInstance.getMessages).toHaveBeenCalledTimes(2); // Initial load + search
      });
    });
  });
});