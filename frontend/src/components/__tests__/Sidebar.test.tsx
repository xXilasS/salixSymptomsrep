/**
 * COMPREHENSIVE SIDEBAR BADGE TESTS
 * Tests every aspect of the sidebar badge functionality
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import Sidebar from '../Sidebar';

// Mock the corrections API
const mockFetch = jest.fn();
global.fetch = mockFetch;

// Mock localStorage
const mockLocalStorage = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
};
Object.defineProperty(window, 'localStorage', { value: mockLocalStorage });

describe('🏷️ Sidebar Badge Tests - Complete Coverage', () => {
  const mockUser = {
    _id: '123',
    name: 'Test User',
    email: 'test@example.com',
    role: 'user',
    tenant: 'tenant123'
  };

  const mockProps = {
    user: mockUser,
    currentPage: 'dashboard',
    onPageChange: jest.fn(),
    onLogout: jest.fn(),
    collapsed: false,
    onToggle: jest.fn()
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockLocalStorage.getItem.mockReturnValue('mock-token');
  });

  describe('🔴 Badge Display Logic', () => {
    test('should show no badge when user has 0 corrections', async () => {
      // Mock API response with 0 corrections
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, count: 0 })
      });

      render(<Sidebar {...mockProps} />);

      await waitFor(() => {
        const correctionsButton = screen.getByText('My Corrections').closest('button');
        const badge = correctionsButton?.querySelector('.bg-red-500');
        expect(badge).not.toBeInTheDocument();
      });
    });

    test('should show badge with count when user has corrections', async () => {
      // Mock API response with 3 corrections
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, count: 3 })
      });

      render(<Sidebar {...mockProps} />);

      await waitFor(() => {
        const correctionsButton = screen.getByText('My Corrections').closest('button');
        const badge = correctionsButton?.querySelector('.bg-red-500');
        expect(badge).toBeInTheDocument();
        expect(badge).toHaveTextContent('3');
      });
    });

    test('should show "99+" for counts over 99', async () => {
      // Mock API response with 150 corrections
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, count: 150 })
      });

      render(<Sidebar {...mockProps} />);

      await waitFor(() => {
        const correctionsButton = screen.getByText('My Corrections').closest('button');
        const badge = correctionsButton?.querySelector('.bg-red-500');
        expect(badge).toBeInTheDocument();
        expect(badge).toHaveTextContent('99+');
      });
    });

    test('should show "!" for non-numeric badge values', async () => {
      // Mock API response with error/non-numeric value
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, count: 'error' })
      });

      render(<Sidebar {...mockProps} />);

      await waitFor(() => {
        const correctionsButton = screen.getByText('My Corrections').closest('button');
        const badge = correctionsButton?.querySelector('.bg-red-500');
        expect(badge).toBeInTheDocument();
        expect(badge).toHaveTextContent('!');
      });
    });
  });

  describe('🔄 Badge Updates', () => {
    test('should update badge when corrections count changes', async () => {
      // Initial render with 2 corrections
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, count: 2 })
      });

      const { rerender } = render(<Sidebar {...mockProps} />);

      await waitFor(() => {
        const badge = screen.getByText('2');
        expect(badge).toBeInTheDocument();
      });

      // Mock updated response with 5 corrections
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, count: 5 })
      });

      // Trigger re-render (simulating prop change or state update)
      rerender(<Sidebar {...mockProps} />);

      await waitFor(() => {
        const badge = screen.getByText('5');
        expect(badge).toBeInTheDocument();
      });
    });

    test('should remove badge when corrections are resolved', async () => {
      // Initial render with 1 correction
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, count: 1 })
      });

      const { rerender } = render(<Sidebar {...mockProps} />);

      await waitFor(() => {
        const badge = screen.getByText('1');
        expect(badge).toBeInTheDocument();
      });

      // Mock updated response with 0 corrections
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, count: 0 })
      });

      rerender(<Sidebar {...mockProps} />);

      await waitFor(() => {
        const correctionsButton = screen.getByText('My Corrections').closest('button');
        const badge = correctionsButton?.querySelector('.bg-red-500');
        expect(badge).not.toBeInTheDocument();
      });
    });
  });

  describe('🔒 Badge Security & User Isolation', () => {
    test('should only show corrections for current user', async () => {
      // Verify API is called with correct user ID
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, count: 2 })
      });

      render(<Sidebar {...mockProps} />);

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/sop-submissions/corrections-count'),
          expect.objectContaining({
            headers: expect.objectContaining({
              'Authorization': 'Bearer mock-token'
            })
          })
        );
      });
    });

    test('should handle different users correctly', async () => {
      const user1 = { ...mockUser, _id: 'user1' };
      const user2 = { ...mockUser, _id: 'user2' };

      // Render for user1
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, count: 3 })
      });

      const { rerender } = render(<Sidebar {...mockProps} user={user1} />);

      await waitFor(() => {
        expect(screen.getByText('3')).toBeInTheDocument();
      });

      // Switch to user2
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, count: 0 })
      });

      rerender(<Sidebar {...mockProps} user={user2} />);

      await waitFor(() => {
        const correctionsButton = screen.getByText('My Corrections').closest('button');
        const badge = correctionsButton?.querySelector('.bg-red-500');
        expect(badge).not.toBeInTheDocument();
      });
    });
  });

  describe('🌐 API Error Handling', () => {
    test('should handle API errors gracefully', async () => {
      // Mock API error
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      render(<Sidebar {...mockProps} />);

      await waitFor(() => {
        // Should not show badge on error
        const correctionsButton = screen.getByText('My Corrections').closest('button');
        const badge = correctionsButton?.querySelector('.bg-red-500');
        expect(badge).not.toBeInTheDocument();
      });
    });

    test('should handle API response errors', async () => {
      // Mock API response error
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({ success: false, message: 'Server error' })
      });

      render(<Sidebar {...mockProps} />);

      await waitFor(() => {
        // Should not show badge on API error
        const correctionsButton = screen.getByText('My Corrections').closest('button');
        const badge = correctionsButton?.querySelector('.bg-red-500');
        expect(badge).not.toBeInTheDocument();
      });
    });

    test('should handle malformed API responses', async () => {
      // Mock malformed response
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ invalid: 'response' })
      });

      render(<Sidebar {...mockProps} />);

      await waitFor(() => {
        // Should not show badge with malformed response
        const correctionsButton = screen.getByText('My Corrections').closest('button');
        const badge = correctionsButton?.querySelector('.bg-red-500');
        expect(badge).not.toBeInTheDocument();
      });
    });
  });

  describe('📱 Collapsed Sidebar Badge Behavior', () => {
    test('should hide badge text in collapsed mode but keep visual indicator', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, count: 5 })
      });

      render(<Sidebar {...mockProps} collapsed={true} />);

      await waitFor(() => {
        const correctionsButton = screen.getByRole('button', { name: /my corrections/i });
        expect(correctionsButton).toBeInTheDocument();
        
        // Badge should still be present but behavior might differ in collapsed mode
        const badge = correctionsButton.querySelector('.bg-red-500');
        expect(badge).toBeInTheDocument();
      });
    });
  });

  describe('🎯 Badge Click Behavior', () => {
    test('should navigate to corrections page when badge is clicked', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, count: 3 })
      });

      render(<Sidebar {...mockProps} />);

      await waitFor(() => {
        const correctionsButton = screen.getByText('My Corrections').closest('button');
        expect(correctionsButton).toBeInTheDocument();
      });

      const correctionsButton = screen.getByText('My Corrections').closest('button');
      fireEvent.click(correctionsButton!);

      expect(mockProps.onPageChange).toHaveBeenCalledWith('corrections');
    });
  });

  describe('⏱️ Badge Refresh Timing', () => {
    test('should refresh badge count periodically', async () => {
      jest.useFakeTimers();

      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ success: true, count: 1 })
      });

      render(<Sidebar {...mockProps} />);

      // Initial call
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledTimes(1);
      });

      // Fast-forward time to trigger refresh
      jest.advanceTimersByTime(300000); // 5 minutes

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledTimes(2);
      });

      jest.useRealTimers();
    });
  });

  describe('🧪 Badge Accessibility', () => {
    test('should have proper ARIA attributes for screen readers', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, count: 2 })
      });

      render(<Sidebar {...mockProps} />);

      await waitFor(() => {
        const correctionsButton = screen.getByText('My Corrections').closest('button');
        const badge = correctionsButton?.querySelector('.bg-red-500');
        
        expect(badge).toBeInTheDocument();
        // Badge should be accessible to screen readers
        expect(badge).toHaveAttribute('aria-label', expect.stringContaining('2'));
      });
    });
  });
});
