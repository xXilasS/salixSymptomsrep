/**
 * LoginModal Component Tests
 * Tests the login functionality and user interactions
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import LoginModal from '../LoginModal';
import { createMockUser } from '../../test/setup';

// Mock the API service
jest.mock('../../services/api', () => ({
  post: jest.fn(),
}));

// Mock the store
const createMockStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      auth: (state = { user: null, token: null, isLoading: false }, action: any) => {
        switch (action.type) {
          case 'auth/loginStart':
            return { ...state, isLoading: true };
          case 'auth/loginSuccess':
            return { ...state, user: action.payload?.user, token: action.payload?.token, isLoading: false };
          case 'auth/loginFailure':
            return { ...state, isLoading: false, error: action.payload };
          default:
            return state;
        }
      },
    },
    preloadedState: initialState,
  });
};

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode; store?: any }> = ({ 
  children, 
  store = createMockStore() 
}) => (
  <Provider store={store}>
    {children}
  </Provider>
);

describe('LoginModal Component', () => {
  const mockOnLogin = jest.fn();
  
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const renderLoginModal = (props = {}) => {
    const defaultProps = {
      onLogin: mockOnLogin,
      ...props,
    };

    return render(
      <TestWrapper>
        <LoginModal {...defaultProps} />
      </TestWrapper>
    );
  };

  describe('Rendering', () => {
    test('should render login form elements', () => {
      renderLoginModal();

      expect(screen.getByRole('textbox', { name: /email/i })).toBeInTheDocument();
      expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    });

    test('should render Salix SOP branding', () => {
      renderLoginModal();

      expect(screen.getByText(/salix/i)).toBeInTheDocument();
      expect(screen.getByText(/sop/i)).toBeInTheDocument();
    });

    test('should render animated wave background', () => {
      renderLoginModal();

      // Check for wave animation container
      const waveContainer = screen.getByTestId('wave-background');
      expect(waveContainer).toBeInTheDocument();
    });
  });

  describe('Form Validation', () => {
    test('should show validation errors for empty fields', async () => {
      const user = userEvent.setup();
      renderLoginModal();

      const submitButton = screen.getByRole('button', { name: /sign in/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/email is required/i)).toBeInTheDocument();
        expect(screen.getByText(/password is required/i)).toBeInTheDocument();
      });
    });

    test('should show validation error for invalid email format', async () => {
      const user = userEvent.setup();
      renderLoginModal();

      const emailInput = screen.getByRole('textbox', { name: /email/i });
      await user.type(emailInput, 'invalid-email');

      const submitButton = screen.getByRole('button', { name: /sign in/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/please enter a valid email/i)).toBeInTheDocument();
      });
    });

    test('should show validation error for short password', async () => {
      const user = userEvent.setup();
      renderLoginModal();

      const passwordInput = screen.getByLabelText(/password/i);
      await user.type(passwordInput, '123');

      const submitButton = screen.getByRole('button', { name: /sign in/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/password must be at least 6 characters/i)).toBeInTheDocument();
      });
    });
  });

  describe('Form Submission', () => {
    test('should submit form with valid credentials', async () => {
      const user = userEvent.setup();
      const mockApi = require('../../services/api');
      const mockUser = createMockUser();
      
      mockApi.post.mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            user: mockUser,
            token: 'mock-jwt-token',
          },
        },
      });

      renderLoginModal();

      const emailInput = screen.getByRole('textbox', { name: /email/i });
      const passwordInput = screen.getByLabelText(/password/i);
      const submitButton = screen.getByRole('button', { name: /sign in/i });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'password123');
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockApi.post).toHaveBeenCalledWith('/auth/login', {
          email: 'test@example.com',
          password: 'password123',
        });
      });

      await waitFor(() => {
        expect(mockOnLogin).toHaveBeenCalledWith(mockUser, 'mock-jwt-token');
      });
    });

    test('should handle login failure', async () => {
      const user = userEvent.setup();
      const mockApi = require('../../services/api');
      
      mockApi.post.mockRejectedValueOnce({
        response: {
          data: {
            success: false,
            message: 'Invalid credentials',
          },
        },
      });

      renderLoginModal();

      const emailInput = screen.getByRole('textbox', { name: /email/i });
      const passwordInput = screen.getByLabelText(/password/i);
      const submitButton = screen.getByRole('button', { name: /sign in/i });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'wrongpassword');
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/invalid credentials/i)).toBeInTheDocument();
      });

      expect(mockOnLogin).not.toHaveBeenCalled();
    });

    test('should show loading state during submission', async () => {
      const user = userEvent.setup();
      const mockApi = require('../../services/api');
      
      // Create a promise that we can control
      let resolvePromise: (value: any) => void;
      const mockPromise = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      
      mockApi.post.mockReturnValueOnce(mockPromise);

      renderLoginModal();

      const emailInput = screen.getByRole('textbox', { name: /email/i });
      const passwordInput = screen.getByLabelText(/password/i);
      const submitButton = screen.getByRole('button', { name: /sign in/i });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'password123');
      await user.click(submitButton);

      // Check loading state
      expect(screen.getByText(/signing in/i)).toBeInTheDocument();
      expect(submitButton).toBeDisabled();

      // Resolve the promise
      resolvePromise!({
        data: {
          success: true,
          data: {
            user: createMockUser(),
            token: 'mock-token',
          },
        },
      });

      await waitFor(() => {
        expect(screen.queryByText(/signing in/i)).not.toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    test('should have proper ARIA labels', () => {
      renderLoginModal();

      const emailInput = screen.getByRole('textbox', { name: /email/i });
      const passwordInput = screen.getByLabelText(/password/i);
      const submitButton = screen.getByRole('button', { name: /sign in/i });

      expect(emailInput).toHaveAttribute('aria-label');
      expect(passwordInput).toHaveAttribute('aria-label');
      expect(submitButton).toHaveAttribute('type', 'submit');
    });

    test('should support keyboard navigation', async () => {
      const user = userEvent.setup();
      renderLoginModal();

      const emailInput = screen.getByRole('textbox', { name: /email/i });
      const passwordInput = screen.getByLabelText(/password/i);
      const submitButton = screen.getByRole('button', { name: /sign in/i });

      // Tab through form elements
      await user.tab();
      expect(emailInput).toHaveFocus();

      await user.tab();
      expect(passwordInput).toHaveFocus();

      await user.tab();
      expect(submitButton).toHaveFocus();
    });

    test('should announce errors to screen readers', async () => {
      const user = userEvent.setup();
      renderLoginModal();

      const submitButton = screen.getByRole('button', { name: /sign in/i });
      await user.click(submitButton);

      await waitFor(() => {
        const errorMessage = screen.getByText(/email is required/i);
        expect(errorMessage).toHaveAttribute('role', 'alert');
      });
    });
  });

  describe('Mobile Responsiveness', () => {
    test('should render mobile-friendly layout', () => {
      // Mock mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });

      renderLoginModal();

      const container = screen.getByTestId('login-container');
      expect(container).toHaveClass('mobile-responsive');
    });
  });
});
