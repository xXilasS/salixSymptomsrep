/**
 * 🔔 SOP STATUS NOTIFICATIONS COMPONENT TESTS
 * Tests for the unified notification service integration
 */

import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import SOPStatusNotifications from '../SOPStatusNotifications';
import { UnifiedNotificationService } from '../../services/unified-notification.service';

// Mock the unified notification service
jest.mock('../../services/unified-notification.service');

const MockedUnifiedNotificationService = UnifiedNotificationService as jest.MockedClass<typeof UnifiedNotificationService>;

// Mock data
const mockNotifications = [
  {
    id: '1',
    type: 'sop-submitted',
    title: 'SOP Submitted',
    message: 'Your SOP submission has been received',
    priority: 'medium',
    timestamp: new Date().toISOString(),
    read: false,
    relatedSOP: {
      id: 'sop-1',
      documentNumber: 'DOC-20250711-001',
      status: 'submitted'
    }
  },
  {
    id: '2',
    type: 'sop-approved',
    title: 'SOP Approved',
    message: 'Your SOP submission has been approved',
    priority: 'high',
    timestamp: new Date(Date.now() - 60000).toISOString(),
    read: true,
    relatedSOP: {
      id: 'sop-2',
      documentNumber: 'DOC-20250710-001',
      status: 'approved'
    }
  },
  {
    id: '3',
    type: 'system-maintenance',
    title: 'System Maintenance',
    message: 'Scheduled maintenance tonight at 2 AM',
    priority: 'low',
    timestamp: new Date(Date.now() - 120000).toISOString(),
    read: false
  }
];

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

describe('SOPStatusNotifications Component', () => {
  let mockServiceInstance: jest.Mocked<UnifiedNotificationService>;
  const mockUser = { _id: 'user1', name: 'Test User', email: 'test@example.com', role: 'user' };

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();
    
    // Create mock service instance
    mockServiceInstance = {
      getNotifications: jest.fn(),
      markAsRead: jest.fn(),
      markAllAsRead: jest.fn(),
      getUnreadCount: jest.fn(),
      subscribe: jest.fn(),
      unsubscribe: jest.fn(),
      cleanup: jest.fn(),
      isPolling: false,
      lastPollTime: null
    } as any;

    // Mock the service constructor
    MockedUnifiedNotificationService.mockImplementation(() => mockServiceInstance);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Initial Render', () => {
    test('should render notification bell icon', async () => {
      mockServiceInstance.getNotifications.mockResolvedValue({
        success: true,
        data: mockNotifications,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      mockServiceInstance.getUnreadCount.mockResolvedValue({
        success: true,
        data: { count: 2 }
      });

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      expect(screen.getByRole('button', { name: /notifications/i })).toBeInTheDocument();
    });

    test('should display unread count badge', async () => {
      mockServiceInstance.getNotifications.mockResolvedValue({
        success: true,
        data: mockNotifications,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      mockServiceInstance.getUnreadCount.mockResolvedValue({
        success: true,
        data: { count: 2 }
      });

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      await waitFor(() => {
        expect(screen.getByText('2')).toBeInTheDocument();
      });
    });

    test('should not display badge when no unread notifications', async () => {
      mockServiceInstance.getNotifications.mockResolvedValue({
        success: true,
        data: mockNotifications.map(n => ({ ...n, read: true })),
        pagination: { total: 3, page: 1, limit: 10 }
      });

      mockServiceInstance.getUnreadCount.mockResolvedValue({
        success: true,
        data: { count: 0 }
      });

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      await waitFor(() => {
        expect(screen.queryByText('0')).not.toBeInTheDocument();
      });
    });

    test('should handle loading state', () => {
      mockServiceInstance.getNotifications.mockImplementation(
        () => new Promise(() => {}) // Never resolves
      );

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      expect(screen.getByRole('button', { name: /notifications/i })).toBeInTheDocument();
      // Loading state should be handled gracefully
    });

    test('should handle error state', async () => {
      mockServiceInstance.getNotifications.mockRejectedValue(new Error('Network error'));
      mockServiceInstance.getUnreadCount.mockRejectedValue(new Error('Network error'));

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /notifications/i })).toBeInTheDocument();
      });

      // Component should still render even with errors
    });
  });

  describe('Notification Panel', () => {
    test('should open notification panel on bell click', async () => {
      const user = userEvent.setup();

      mockServiceInstance.getNotifications.mockResolvedValue({
        success: true,
        data: mockNotifications,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      mockServiceInstance.getUnreadCount.mockResolvedValue({
        success: true,
        data: { count: 2 }
      });

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      const bellButton = screen.getByRole('button', { name: /notifications/i });
      await user.click(bellButton);

      await waitFor(() => {
        expect(screen.getByText('SOP Submitted')).toBeInTheDocument();
        expect(screen.getByText('SOP Approved')).toBeInTheDocument();
        expect(screen.getByText('System Maintenance')).toBeInTheDocument();
      });
    });

    test('should close notification panel on outside click', async () => {
      const user = userEvent.setup();

      mockServiceInstance.getNotifications.mockResolvedValue({
        success: true,
        data: mockNotifications,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      // Open panel
      const bellButton = screen.getByRole('button', { name: /notifications/i });
      await user.click(bellButton);

      await waitFor(() => {
        expect(screen.getByText('SOP Submitted')).toBeInTheDocument();
      });

      // Click outside
      await user.click(document.body);

      await waitFor(() => {
        expect(screen.queryByText('SOP Submitted')).not.toBeInTheDocument();
      });
    });

    test('should display notifications with correct styling', async () => {
      const user = userEvent.setup();

      mockServiceInstance.getNotifications.mockResolvedValue({
        success: true,
        data: mockNotifications,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      const bellButton = screen.getByRole('button', { name: /notifications/i });
      await user.click(bellButton);

      await waitFor(() => {
        // Check for unread notification styling
        const unreadNotification = screen.getByText('SOP Submitted').closest('[data-testid="notification-item"]');
        expect(unreadNotification).toHaveClass('unread');

        // Check for read notification styling
        const readNotification = screen.getByText('SOP Approved').closest('[data-testid="notification-item"]');
        expect(readNotification).not.toHaveClass('unread');
      });
    });

    test('should display priority indicators', async () => {
      const user = userEvent.setup();

      mockServiceInstance.getNotifications.mockResolvedValue({
        success: true,
        data: mockNotifications,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      const bellButton = screen.getByRole('button', { name: /notifications/i });
      await user.click(bellButton);

      await waitFor(() => {
        // Check for high priority indicator
        expect(screen.getByTestId('priority-high')).toBeInTheDocument();
        
        // Check for medium priority indicator
        expect(screen.getByTestId('priority-medium')).toBeInTheDocument();
        
        // Check for low priority indicator
        expect(screen.getByTestId('priority-low')).toBeInTheDocument();
      });
    });

    test('should display relative timestamps', async () => {
      const user = userEvent.setup();

      mockServiceInstance.getNotifications.mockResolvedValue({
        success: true,
        data: mockNotifications,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      const bellButton = screen.getByRole('button', { name: /notifications/i });
      await user.click(bellButton);

      await waitFor(() => {
        expect(screen.getByText(/just now|few seconds ago/i)).toBeInTheDocument();
        expect(screen.getByText(/minute ago/i)).toBeInTheDocument();
        expect(screen.getByText(/minutes ago/i)).toBeInTheDocument();
      });
    });
  });

  describe('Notification Actions', () => {
    test('should mark individual notification as read', async () => {
      const user = userEvent.setup();

      mockServiceInstance.getNotifications.mockResolvedValue({
        success: true,
        data: mockNotifications,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      mockServiceInstance.markAsRead.mockResolvedValue({
        success: true,
        data: { id: '1' }
      });

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      const bellButton = screen.getByRole('button', { name: /notifications/i });
      await user.click(bellButton);

      await waitFor(() => {
        expect(screen.getByText('SOP Submitted')).toBeInTheDocument();
      });

      const markReadButton = screen.getByRole('button', { name: /mark as read/i });
      await user.click(markReadButton);

      expect(mockServiceInstance.markAsRead).toHaveBeenCalledWith('1');
    });

    test('should mark all notifications as read', async () => {
      const user = userEvent.setup();

      mockServiceInstance.getNotifications.mockResolvedValue({
        success: true,
        data: mockNotifications,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      mockServiceInstance.markAllAsRead.mockResolvedValue({
        success: true,
        data: { modifiedCount: 2 }
      });

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      const bellButton = screen.getByRole('button', { name: /notifications/i });
      await user.click(bellButton);

      await waitFor(() => {
        expect(screen.getByText('Mark All Read')).toBeInTheDocument();
      });

      const markAllReadButton = screen.getByRole('button', { name: /mark all read/i });
      await user.click(markAllReadButton);

      expect(mockServiceInstance.markAllAsRead).toHaveBeenCalled();
    });

    test('should navigate to related SOP on notification click', async () => {
      const user = userEvent.setup();
      const mockNavigate = jest.fn();

      // Mock useNavigate hook
      jest.mock('react-router-dom', () => ({
        ...jest.requireActual('react-router-dom'),
        useNavigate: () => mockNavigate
      }));

      mockServiceInstance.getNotifications.mockResolvedValue({
        success: true,
        data: mockNotifications,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      const bellButton = screen.getByRole('button', { name: /notifications/i });
      await user.click(bellButton);

      await waitFor(() => {
        expect(screen.getByText('SOP Submitted')).toBeInTheDocument();
      });

      const notificationItem = screen.getByText('SOP Submitted').closest('[data-testid="notification-item"]');
      await user.click(notificationItem!);

      expect(mockNavigate).toHaveBeenCalledWith('/sop-submissions/sop-1');
    });

    test('should handle notification action errors gracefully', async () => {
      const user = userEvent.setup();

      mockServiceInstance.getNotifications.mockResolvedValue({
        success: true,
        data: mockNotifications,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      mockServiceInstance.markAsRead.mockRejectedValue(new Error('Network error'));

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      const bellButton = screen.getByRole('button', { name: /notifications/i });
      await user.click(bellButton);

      await waitFor(() => {
        expect(screen.getByText('SOP Submitted')).toBeInTheDocument();
      });

      const markReadButton = screen.getByRole('button', { name: /mark as read/i });
      await user.click(markReadButton);

      // Should show error message
      await waitFor(() => {
        expect(screen.getByText(/failed to mark notification as read/i)).toBeInTheDocument();
      });
    });
  });

  describe('Unified Notification Service Integration', () => {
    test('should initialize service on mount', () => {
      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      expect(MockedUnifiedNotificationService).toHaveBeenCalledTimes(1);
    });

    test('should subscribe to real-time updates', async () => {
      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      await waitFor(() => {
        expect(mockServiceInstance.subscribe).toHaveBeenCalledWith(
          'notifications',
          expect.any(Function)
        );
      });
    });

    test('should cleanup service on unmount', () => {
      const mockUser = { _id: 'user1', name: 'Test User', email: 'test@example.com', role: 'user' };
      const { unmount } = renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      unmount();

      expect(mockServiceInstance.cleanup).toHaveBeenCalled();
    });

    test('should handle real-time notification updates', async () => {
      const mockCallback = jest.fn();
      mockServiceInstance.subscribe.mockImplementation((channel, callback) => {
        mockCallback.mockImplementation(callback);
        return 'subscription-id';
      });

      mockServiceInstance.getNotifications.mockResolvedValue({
        success: true,
        data: mockNotifications,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      // Simulate real-time update
      act(() => {
        mockCallback({
          type: 'new-notification',
          data: {
            id: '4',
            type: 'sop-rejected',
            title: 'SOP Rejected',
            message: 'Your SOP submission needs revision',
            priority: 'high',
            timestamp: new Date().toISOString(),
            read: false
          }
        });
      });

      // Should trigger re-fetch of notifications
      await waitFor(() => {
        expect(mockServiceInstance.getNotifications).toHaveBeenCalledTimes(2);
      });
    });

    test('should prevent polling loops', async () => {
      mockServiceInstance.isPolling = true;
      mockServiceInstance.lastPollTime = Date.now();

      mockServiceInstance.getNotifications.mockResolvedValue({
        success: true,
        data: mockNotifications,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      // Wait for initial render
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /notifications/i })).toBeInTheDocument();
      });

      // Should not make additional polling requests if already polling
      expect(mockServiceInstance.getNotifications).toHaveBeenCalledTimes(1);
    });

    test('should respect rate limiting', async () => {
      const user = userEvent.setup();

      mockServiceInstance.getNotifications.mockResolvedValue({
        success: true,
        data: mockNotifications,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      const bellButton = screen.getByRole('button', { name: /notifications/i });

      // Rapid clicks should be rate limited
      await user.click(bellButton);
      await user.click(bellButton);
      await user.click(bellButton);

      // Should not make excessive API calls
      await waitFor(() => {
        expect(mockServiceInstance.getNotifications).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('Accessibility', () => {
    test('should have proper ARIA labels', async () => {
      mockServiceInstance.getNotifications.mockResolvedValue({
        success: true,
        data: mockNotifications,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      mockServiceInstance.getUnreadCount.mockResolvedValue({
        success: true,
        data: { count: 2 }
      });

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      const bellButton = screen.getByRole('button', { name: /notifications/i });
      expect(bellButton).toHaveAttribute('aria-label', expect.stringContaining('notifications'));

      await waitFor(() => {
        const badge = screen.getByText('2');
        expect(badge).toHaveAttribute('aria-label', '2 unread notifications');
      });
    });

    test('should support keyboard navigation', async () => {
      const user = userEvent.setup();

      mockServiceInstance.getNotifications.mockResolvedValue({
        success: true,
        data: mockNotifications,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      const bellButton = screen.getByRole('button', { name: /notifications/i });
      
      // Focus and activate with keyboard
      bellButton.focus();
      await user.keyboard('{Enter}');

      await waitFor(() => {
        expect(screen.getByText('SOP Submitted')).toBeInTheDocument();
      });

      // Should be able to navigate through notifications with keyboard
      await user.keyboard('{Tab}');
      await user.keyboard('{Enter}');

      expect(mockServiceInstance.markAsRead).toHaveBeenCalled();
    });

    test('should announce notification updates to screen readers', async () => {
      mockServiceInstance.getNotifications.mockResolvedValue({
        success: true,
        data: mockNotifications,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      // Should have live region for announcements
      expect(screen.getByRole('status')).toBeInTheDocument();
    });
  });

  describe('Performance', () => {
    test('should debounce rapid state updates', async () => {
      const user = userEvent.setup();

      mockServiceInstance.getNotifications.mockResolvedValue({
        success: true,
        data: mockNotifications,
        pagination: { total: 3, page: 1, limit: 10 }
      });

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      const bellButton = screen.getByRole('button', { name: /notifications/i });

      // Rapid interactions
      await user.click(bellButton);
      await user.click(bellButton);
      await user.click(bellButton);

      // Should debounce and not cause excessive re-renders
      await waitFor(() => {
        expect(mockServiceInstance.getNotifications).toHaveBeenCalledTimes(1);
      });
    });

    test('should cleanup subscriptions properly', () => {
      const { unmount } = renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      unmount();

      expect(mockServiceInstance.unsubscribe).toHaveBeenCalled();
      expect(mockServiceInstance.cleanup).toHaveBeenCalled();
    });

    test('should handle large notification lists efficiently', async () => {
      const user = userEvent.setup();
      
      const largeNotificationList = Array(100).fill(null).map((_, i) => ({
        id: `notification-${i}`,
        type: 'test',
        title: `Test Notification ${i}`,
        message: `Test message ${i}`,
        priority: 'medium',
        timestamp: new Date().toISOString(),
        read: false
      }));

      mockServiceInstance.getNotifications.mockResolvedValue({
        success: true,
        data: largeNotificationList,
        pagination: { total: 100, page: 1, limit: 10 }
      });

      renderWithQueryClient(<SOPStatusNotifications user={mockUser} />);

      const bellButton = screen.getByRole('button', { name: /notifications/i });
      await user.click(bellButton);

      // Should render efficiently without performance issues
      await waitFor(() => {
        expect(screen.getByText('Test Notification 0')).toBeInTheDocument();
      });

      // Should implement virtual scrolling or pagination for large lists
      expect(screen.queryByText('Test Notification 50')).not.toBeInTheDocument();
    });
  });
});
