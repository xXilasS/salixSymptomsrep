/**
 * Comprehensive AdminPanel Component Tests
 * Tests all functionality including edge cases and error handling
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import AdminPanel from '../AdminPanel';

// Mock the alert manager
jest.mock('../AlertManager', () => ({
  showSuccessAlert: jest.fn(),
  showErrorAlert: jest.fn(),
  showWarningAlert: jest.fn(),
}));

// Mock the child components
jest.mock('../admin/TenantManagement', () => {
  return function MockTenantManagement() {
    return <div data-testid="tenant-management">Tenant Management</div>;
  };
});

jest.mock('../admin/LocationManagement', () => {
  return function MockLocationManagement() {
    return <div data-testid="location-management">Location Management</div>;
  };
});

// Mock fetch
global.fetch = jest.fn();

describe('AdminPanel Component', () => {
  const mockAdminUser = {
    _id: 'admin-123',
    name: 'Admin User',
    email: 'admin@example.com',
    role: 'admin'
  };

  const mockNonAdminUser = {
    _id: 'user-123',
    name: 'Regular User',
    email: 'user@example.com',
    role: 'qa'
  };

  const mockUsers = [
    {
      _id: 'user-1',
      name: 'John Doe',
      email: 'john@example.com',
      role: 'qa',
      isActive: true,
      createdAt: '2023-01-01',
      lastLogin: '2023-12-01'
    },
    {
      _id: 'user-2',
      name: 'Jane Smith',
      email: 'jane@example.com',
      role: undefined, // Test undefined role
      isActive: false,
      createdAt: '2023-01-02',
      lastLogin: null
    },
    {
      _id: 'user-3',
      name: 'Bob Wilson',
      email: 'bob@example.com',
      role: 'manager',
      isActive: true,
      createdAt: '2023-01-03'
    }
  ];

  const mockSystemStats = {
    totalUsers: 150,
    totalSubmissions: 1250,
    totalTemplates: 45,
    activeUsers: 120,
    pendingApprovals: 23,
    systemUptime: '99.9%'
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: { users: mockUsers, stats: mockSystemStats }
      })
    });
  });

  describe('Access Control', () => {
    test('should deny access to non-admin users', () => {
      render(<AdminPanel user={mockNonAdminUser} />);
      
      expect(screen.getByText('Access Denied')).toBeInTheDocument();
      expect(screen.getByText("You don't have permission to access the admin panel.")).toBeInTheDocument();
      expect(screen.getByRole('generic', { name: /lock/i })).toBeInTheDocument();
    });

    test('should allow access to admin users', async () => {
      render(<AdminPanel user={mockAdminUser} />);
      
      await waitFor(() => {
        expect(screen.getByText('Admin Panel')).toBeInTheDocument();
        expect(screen.getByText('System administration and management')).toBeInTheDocument();
      });
    });

    test('should allow access to users with admin email domain', async () => {
      const adminEmailUser = {
        ...mockNonAdminUser,
        email: 'user@willowstechs.com'
      };
      
      render(<AdminPanel user={adminEmailUser} />);
      
      await waitFor(() => {
        expect(screen.getByText('Admin Panel')).toBeInTheDocument();
      });
    });

    test('should handle null user gracefully', () => {
      render(<AdminPanel user={null} />);
      
      expect(screen.getByText('Access Denied')).toBeInTheDocument();
    });
  });

  describe('Role Badge Functionality', () => {
    test('should handle undefined role gracefully', async () => {
      render(<AdminPanel user={mockAdminUser} />);
      
      // Wait for users to load and check that undefined role is handled
      await waitFor(() => {
        expect(screen.getByText('User Management')).toBeInTheDocument();
      });

      // The user with undefined role should show as "VIEWER"
      const roleBadges = screen.getAllByText(/VIEWER|QA|MANAGER/i);
      expect(roleBadges.length).toBeGreaterThan(0);
    });

    test('should display correct role badges for different roles', async () => {
      render(<AdminPanel user={mockAdminUser} />);
      
      await waitFor(() => {
        expect(screen.getByText('QA')).toBeInTheDocument();
        expect(screen.getByText('MANAGER')).toBeInTheDocument();
        expect(screen.getByText('VIEWER')).toBeInTheDocument(); // For undefined role
      });
    });
  });

  describe('Tab Navigation', () => {
    test('should render all tabs', async () => {
      render(<AdminPanel user={mockAdminUser} />);
      
      await waitFor(() => {
        expect(screen.getByText('Overview')).toBeInTheDocument();
        expect(screen.getByText('User Management')).toBeInTheDocument();
        expect(screen.getByText('SOP Templates')).toBeInTheDocument();
        expect(screen.getByText('Tenant Management')).toBeInTheDocument();
        expect(screen.getByText('Location Management')).toBeInTheDocument();
        expect(screen.getByText('System Settings')).toBeInTheDocument();
      });
    });

    test('should switch between tabs correctly', async () => {
      render(<AdminPanel user={mockAdminUser} />);
      
      await waitFor(() => {
        expect(screen.getByText('System Overview')).toBeInTheDocument();
      });

      // Click on Users tab
      fireEvent.click(screen.getByText('User Management'));
      await waitFor(() => {
        expect(screen.getByText('User Management')).toBeInTheDocument();
      });

      // Click on Tenants tab
      fireEvent.click(screen.getByText('Tenant Management'));
      await waitFor(() => {
        expect(screen.getByTestId('tenant-management')).toBeInTheDocument();
      });

      // Click on Locations tab
      fireEvent.click(screen.getByText('Location Management'));
      await waitFor(() => {
        expect(screen.getByTestId('location-management')).toBeInTheDocument();
      });
    });
  });

  describe('System Overview', () => {
    test('should display system statistics', async () => {
      render(<AdminPanel user={mockAdminUser} />);
      
      await waitFor(() => {
        expect(screen.getByText('150')).toBeInTheDocument(); // Total Users
        expect(screen.getByText('1250')).toBeInTheDocument(); // Total Submissions
        expect(screen.getByText('45')).toBeInTheDocument(); // Total Templates
        expect(screen.getByText('120')).toBeInTheDocument(); // Active Users
        expect(screen.getByText('23')).toBeInTheDocument(); // Pending Approvals
        expect(screen.getByText('99.9%')).toBeInTheDocument(); // System Uptime
      });
    });

    test('should show loading state when stats are not available', () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          data: { users: mockUsers, stats: null }
        })
      });

      render(<AdminPanel user={mockAdminUser} />);
      
      expect(screen.getByRole('status')).toBeInTheDocument(); // Loading spinner
    });
  });

  describe('User Management', () => {
    test('should display user list correctly', async () => {
      render(<AdminPanel user={mockAdminUser} />);
      
      // Switch to Users tab
      fireEvent.click(screen.getByText('User Management'));
      
      await waitFor(() => {
        expect(screen.getByText('John Doe')).toBeInTheDocument();
        expect(screen.getByText('john@example.com')).toBeInTheDocument();
        expect(screen.getByText('Jane Smith')).toBeInTheDocument();
        expect(screen.getByText('jane@example.com')).toBeInTheDocument();
        expect(screen.getByText('Bob Wilson')).toBeInTheDocument();
        expect(screen.getByText('bob@example.com')).toBeInTheDocument();
      });
    });

    test('should handle user status correctly', async () => {
      render(<AdminPanel user={mockAdminUser} />);
      
      fireEvent.click(screen.getByText('User Management'));
      
      await waitFor(() => {
        expect(screen.getByText('Active')).toBeInTheDocument();
        expect(screen.getByText('Inactive')).toBeInTheDocument();
      });
    });

    test('should handle last login dates', async () => {
      render(<AdminPanel user={mockAdminUser} />);
      
      fireEvent.click(screen.getByText('User Management'));
      
      await waitFor(() => {
        expect(screen.getByText('12/1/2023')).toBeInTheDocument(); // John's last login
        expect(screen.getAllByText('Never')).toHaveLength(2); // Jane and Bob never logged in
      });
    });
  });

  describe('Error Handling', () => {
    test('should handle API errors gracefully', async () => {
      (global.fetch as jest.Mock).mockRejectedValue(new Error('API Error'));
      
      render(<AdminPanel user={mockAdminUser} />);
      
      // Should still render the component without crashing
      await waitFor(() => {
        expect(screen.getByText('Admin Panel')).toBeInTheDocument();
      });
    });

    test('should handle malformed API responses', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({ error: 'Server Error' })
      });
      
      render(<AdminPanel user={mockAdminUser} />);
      
      await waitFor(() => {
        expect(screen.getByText('Admin Panel')).toBeInTheDocument();
      });
    });
  });

  describe('User Modal', () => {
    test('should open and close user edit modal', async () => {
      render(<AdminPanel user={mockAdminUser} />);
      
      fireEvent.click(screen.getByText('User Management'));
      
      await waitFor(() => {
        expect(screen.getByText('John Doe')).toBeInTheDocument();
      });

      // Click edit button for first user
      const editButtons = screen.getAllByText('Edit');
      fireEvent.click(editButtons[0]);
      
      await waitFor(() => {
        expect(screen.getByText('Edit User')).toBeInTheDocument();
      });

      // Close modal
      fireEvent.click(screen.getByText('Cancel'));
      
      await waitFor(() => {
        expect(screen.queryByText('Edit User')).not.toBeInTheDocument();
      });
    });

    test('should handle user with undefined role in modal', async () => {
      render(<AdminPanel user={mockAdminUser} />);
      
      fireEvent.click(screen.getByText('User Management'));
      
      await waitFor(() => {
        expect(screen.getByText('Jane Smith')).toBeInTheDocument();
      });

      // Click edit button for user with undefined role (Jane Smith)
      const editButtons = screen.getAllByText('Edit');
      fireEvent.click(editButtons[1]); // Jane Smith is second user
      
      await waitFor(() => {
        expect(screen.getByText('Edit User')).toBeInTheDocument();
        // Should default to 'viewer' for undefined role
        expect(screen.getByDisplayValue('viewer')).toBeInTheDocument();
      });
    });
  });
});
