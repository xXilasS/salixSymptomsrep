/**
 * 📊 DASHBOARD COMPONENT TESTS
 * Comprehensive testing of dashboard functionality
 */

import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { rest } from 'msw';
import { setupServer } from 'msw/node';
import Dashboard from '../Dashboard';
import { AuthContext } from '../../contexts/AuthContext';
import { AlertContext } from '../../contexts/AlertContext';

// Mock API responses
const mockDashboardData = {
  metrics: {
    totalSubmissions: 156,
    pendingApprovals: 12,
    approvedToday: 8,
    complianceScore: 94.5
  },
  recentSubmissions: [
    {
      _id: '1',
      documentNumber: 'DOC-20250711-001',
      template: { title: 'Daily Sanitation Checklist' },
      submittedBy: { name: 'John Doe' },
      status: 'submitted',
      submissionDate: '2025-07-11T08:00:00Z'
    },
    {
      _id: '2',
      documentNumber: 'DOC-20250711-002',
      template: { title: 'Temperature Monitoring' },
      submittedBy: { name: 'Jane Smith' },
      status: 'approved',
      submissionDate: '2025-07-11T09:30:00Z'
    }
  ],
  notifications: [
    {
      _id: '1',
      type: 'approval_required',
      message: 'SOP submission requires your approval',
      createdAt: '2025-07-11T10:00:00Z',
      read: false
    }
  ]
};

const mockUser = {
  _id: 'user123',
  name: 'Test User',
  email: 'test@example.com',
  role: 'manager',
  permissions: ['view_dashboard', 'approve_sops']
};

// MSW server setup
const server = setupServer(
  rest.get('/api/dashboard/metrics', (req, res, ctx) => {
    return res(ctx.json({
      success: true,
      data: mockDashboardData.metrics
    }));
  }),
  
  rest.get('/api/sop-submissions', (req, res, ctx) => {
    const limit = req.url.searchParams.get('limit');
    const submissions = limit === '5' 
      ? mockDashboardData.recentSubmissions 
      : mockDashboardData.recentSubmissions.slice(0, 10);
    
    return res(ctx.json({
      success: true,
      data: submissions,
      pagination: { total: submissions.length, page: 1, pages: 1 }
    }));
  }),
  
  rest.get('/api/notifications', (req, res, ctx) => {
    return res(ctx.json({
      success: true,
      data: mockDashboardData.notifications
    }));
  })
);

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const mockAuthContext = {
    user: mockUser,
    token: 'mock-token',
    login: jest.fn(),
    logout: jest.fn(),
    loading: false
  };

  const mockAlertContext = {
    showAlert: jest.fn(),
    showErrorAlert: jest.fn(),
    showSuccessAlert: jest.fn(),
    alerts: []
  };

  return (
    <BrowserRouter>
      <AuthContext.Provider value={mockAuthContext}>
        <AlertContext.Provider value={mockAlertContext}>
          {children}
        </AlertContext.Provider>
      </AuthContext.Provider>
    </BrowserRouter>
  );
};

describe('📊 Dashboard Component', () => {
  beforeAll(() => server.listen());
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  describe('Rendering and Layout', () => {
    test('should render dashboard with all main sections', async () => {
      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Check for main dashboard elements
      expect(screen.getByText(/dashboard/i)).toBeInTheDocument();
      
      // Wait for metrics to load
      await waitFor(() => {
        expect(screen.getByText('156')).toBeInTheDocument(); // Total submissions
        expect(screen.getByText('12')).toBeInTheDocument();  // Pending approvals
        expect(screen.getByText('8')).toBeInTheDocument();   // Approved today
        expect(screen.getByText('94.5%')).toBeInTheDocument(); // Compliance score
      });
    });

    test('should display recent submissions table', async () => {
      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Daily Sanitation Checklist')).toBeInTheDocument();
        expect(screen.getByText('Temperature Monitoring')).toBeInTheDocument();
        expect(screen.getByText('John Doe')).toBeInTheDocument();
        expect(screen.getByText('Jane Smith')).toBeInTheDocument();
      });
    });

    test('should show notifications panel', async () => {
      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText(/approval required/i)).toBeInTheDocument();
      });
    });

    test('should be responsive on mobile devices', () => {
      // Mock mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Check that mobile-specific classes are applied
      const dashboard = screen.getByTestId('dashboard-container');
      expect(dashboard).toHaveClass('mobile-responsive');
    });
  });

  describe('Data Loading and Error Handling', () => {
    test('should show loading state while fetching data', () => {
      // Mock delayed response
      server.use(
        rest.get('/api/dashboard/metrics', (req, res, ctx) => {
          return res(ctx.delay(1000), ctx.json({ success: true, data: {} }));
        })
      );

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
    });

    test('should handle API errors gracefully', async () => {
      server.use(
        rest.get('/api/dashboard/metrics', (req, res, ctx) => {
          return res(ctx.status(500), ctx.json({
            success: false,
            message: 'Internal server error'
          }));
        })
      );

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText(/error loading dashboard/i)).toBeInTheDocument();
      });
    });

    test('should retry failed requests', async () => {
      let callCount = 0;
      server.use(
        rest.get('/api/dashboard/metrics', (req, res, ctx) => {
          callCount++;
          if (callCount === 1) {
            return res(ctx.status(500));
          }
          return res(ctx.json({
            success: true,
            data: mockDashboardData.metrics
          }));
        })
      );

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Click retry button
      const retryButton = await screen.findByText(/retry/i);
      fireEvent.click(retryButton);

      await waitFor(() => {
        expect(screen.getByText('156')).toBeInTheDocument();
      });
    });
  });

  describe('User Interactions', () => {
    test('should navigate to submission details when clicked', async () => {
      const mockNavigate = jest.fn();
      jest.mock('react-router-dom', () => ({
        ...jest.requireActual('react-router-dom'),
        useNavigate: () => mockNavigate
      }));

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        const submissionRow = screen.getByText('DOC-20250711-001');
        fireEvent.click(submissionRow);
      });

      expect(mockNavigate).toHaveBeenCalledWith('/submissions/1');
    });

    test('should refresh data when refresh button is clicked', async () => {
      let callCount = 0;
      server.use(
        rest.get('/api/dashboard/metrics', (req, res, ctx) => {
          callCount++;
          return res(ctx.json({
            success: true,
            data: { ...mockDashboardData.metrics, totalSubmissions: 156 + callCount }
          }));
        })
      );

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Wait for initial load
      await waitFor(() => {
        expect(screen.getByText('157')).toBeInTheDocument();
      });

      // Click refresh
      const refreshButton = screen.getByTestId('refresh-button');
      fireEvent.click(refreshButton);

      await waitFor(() => {
        expect(screen.getByText('158')).toBeInTheDocument();
      });
    });

    test('should filter submissions by status', async () => {
      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        const statusFilter = screen.getByTestId('status-filter');
        fireEvent.change(statusFilter, { target: { value: 'pending' } });
      });

      // Should update the submissions list
      await waitFor(() => {
        expect(screen.queryByText('Jane Smith')).not.toBeInTheDocument();
      });
    });

    test('should mark notifications as read', async () => {
      server.use(
        rest.put('/api/notifications/:id/read', (req, res, ctx) => {
          return res(ctx.json({ success: true }));
        })
      );

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        const notification = screen.getByTestId('notification-1');
        fireEvent.click(notification);
      });

      await waitFor(() => {
        expect(notification).toHaveClass('read');
      });
    });
  });

  describe('Performance and Optimization', () => {
    test('should implement virtual scrolling for large datasets', async () => {
      // Mock large dataset
      const largeDataset = Array(1000).fill(null).map((_, index) => ({
        _id: `submission-${index}`,
        documentNumber: `DOC-20250711-${String(index).padStart(3, '0')}`,
        template: { title: `Template ${index}` },
        submittedBy: { name: `User ${index}` },
        status: 'submitted',
        submissionDate: new Date().toISOString()
      }));

      server.use(
        rest.get('/api/sop-submissions', (req, res, ctx) => {
          return res(ctx.json({
            success: true,
            data: largeDataset,
            pagination: { total: 1000, page: 1, pages: 100 }
          }));
        })
      );

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Should only render visible items
      await waitFor(() => {
        const renderedItems = screen.getAllByTestId(/submission-row/);
        expect(renderedItems.length).toBeLessThan(50); // Virtual scrolling limit
      });
    });

    test('should debounce search input', async () => {
      const user = userEvent.setup();
      let searchCallCount = 0;

      server.use(
        rest.get('/api/sop-submissions', (req, res, ctx) => {
          const query = req.url.searchParams.get('search');
          if (query) searchCallCount++;
          
          return res(ctx.json({
            success: true,
            data: mockDashboardData.recentSubmissions,
            pagination: { total: 2, page: 1, pages: 1 }
          }));
        })
      );

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      const searchInput = screen.getByPlaceholderText(/search submissions/i);
      
      // Type quickly
      await user.type(searchInput, 'test search');

      // Should only make one API call after debounce
      await waitFor(() => {
        expect(searchCallCount).toBe(1);
      }, { timeout: 1000 });
    });
  });

  describe('Accessibility', () => {
    test('should have proper ARIA labels', () => {
      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      expect(screen.getByRole('main')).toHaveAttribute('aria-label', 'Dashboard');
      expect(screen.getByRole('table')).toHaveAttribute('aria-label', 'Recent submissions');
      expect(screen.getByRole('region', { name: /notifications/i })).toBeInTheDocument();
    });

    test('should support keyboard navigation', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Tab through interactive elements
      await user.tab();
      expect(screen.getByTestId('refresh-button')).toHaveFocus();

      await user.tab();
      expect(screen.getByTestId('status-filter')).toHaveFocus();
    });

    test('should announce dynamic content changes', async () => {
      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      const liveRegion = screen.getByRole('status');
      
      // Trigger data refresh
      const refreshButton = screen.getByTestId('refresh-button');
      fireEvent.click(refreshButton);

      await waitFor(() => {
        expect(liveRegion).toHaveTextContent(/dashboard updated/i);
      });
    });
  });
});
