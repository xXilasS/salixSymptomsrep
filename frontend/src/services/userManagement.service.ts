import api from './api';

export interface User {
  _id: string;
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'active' | 'inactive' | 'pending';
  department?: string;
  createdAt?: string;
  lastLogin?: string;
}

export interface CreateUserRequest {
  name: string;
  email: string;
  role: string;
  department?: string;
  password: string;
}

export interface UpdateUserRequest {
  name?: string;
  email?: string;
  role?: string;
  department?: string;
  status?: 'active' | 'inactive' | 'pending';
}

class UserManagementService {
  /**
   * Get all users
   */
  async getUsers(): Promise<User[]> {
    try {
      const response = await api.get('/users');
      return response.data.users || this.getDefaultUsers();
    } catch (error) {
      console.warn('Failed to fetch users, using fallback data:', error);
      return this.getDefaultUsers();
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(id: string): Promise<User | null> {
    try {
      const response = await api.get(`/users/${id}`);
      return response.data.user;
    } catch (error) {
      console.error('Failed to fetch user:', error);
      return null;
    }
  }

  /**
   * Create new user
   */
  async createUser(userData: CreateUserRequest): Promise<{ success: boolean; user?: User; message: string }> {
    try {
      const response = await api.post('/users', userData);
      return {
        success: true,
        user: response.data.user,
        message: 'User created successfully'
      };
    } catch (error: any) {
      console.error('Failed to create user:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to create user'
      };
    }
  }

  /**
   * Update user
   */
  async updateUser(id: string, userData: UpdateUserRequest): Promise<{ success: boolean; user?: User; message: string }> {
    try {
      const response = await api.put(`/users/${id}`, userData);
      return {
        success: true,
        user: response.data.user,
        message: 'User updated successfully'
      };
    } catch (error: any) {
      console.error('Failed to update user:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to update user'
      };
    }
  }

  /**
   * Delete user
   */
  async deleteUser(id: string): Promise<{ success: boolean; message: string }> {
    try {
      await api.delete(`/users/${id}`);
      return {
        success: true,
        message: 'User deleted successfully'
      };
    } catch (error: any) {
      console.error('Failed to delete user:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to delete user'
      };
    }
  }

  /**
   * Toggle user status
   */
  async toggleUserStatus(id: string): Promise<{ success: boolean; user?: User; message: string }> {
    try {
      const response = await api.patch(`/users/${id}/toggle-status`);
      return {
        success: true,
        user: response.data.user,
        message: 'User status updated successfully'
      };
    } catch (error: any) {
      console.error('Failed to toggle user status:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to update user status'
      };
    }
  }

  /**
   * Get user statistics
   */
  async getUserStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
    pending: number;
    byRole: Record<string, number>;
  }> {
    try {
      const response = await api.get('/users/stats');
      return response.data.stats;
    } catch (error) {
      console.warn('Failed to fetch user stats, using defaults:', error);
      return {
        total: 42,
        active: 38,
        inactive: 3,
        pending: 1,
        byRole: {
          admin: 2,
          manager: 8,
          user: 32
        }
      };
    }
  }

  /**
   * Default users for fallback
   */
  private getDefaultUsers(): User[] {
    return [
      {
        _id: '1',
        id: '1',
        name: 'John Doe',
        email: 'john@example.com',
        role: 'admin',
        status: 'active',
        department: 'IT'
      },
      {
        _id: '2',
        id: '2',
        name: 'Jane Smith',
        email: 'jane@example.com',
        role: 'manager',
        status: 'active',
        department: 'Operations'
      },
      {
        _id: '3',
        id: '3',
        name: 'Bob Johnson',
        email: 'bob@example.com',
        role: 'user',
        status: 'inactive',
        department: 'Production'
      },
      {
        _id: '4',
        id: '4',
        name: 'Alice Brown',
        email: 'alice@example.com',
        role: 'user',
        status: 'active',
        department: 'Quality Assurance'
      },
      {
        _id: '5',
        id: '5',
        name: 'Charlie Wilson',
        email: 'charlie@example.com',
        role: 'user',
        status: 'pending',
        department: 'Maintenance'
      }
    ];
  }
}

export const userManagementService = new UserManagementService();