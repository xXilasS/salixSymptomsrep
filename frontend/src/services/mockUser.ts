/**
 * 🧪 Mock User Service
 * Provides mock user data for frontend development without backend
 */

export interface MockUser {
  _id: string;
  name: string;
  email: string;
  role: string;
  tenant: string;
  profile?: {
    firstName?: string;
    lastName?: string;
    title?: string;
    department?: string;
  };
}

// Mock users for testing
const mockUsers: MockUser[] = [
  {
    _id: 'user_admin_001',
    name: 'System Administrator',
    email: 'admin@salix.local',
    role: 'admin',
    tenant: 'salix-demo',
    profile: {
      firstName: 'System',
      lastName: 'Administrator',
      title: 'System Administrator',
      department: 'IT'
    }
  },
  {
    _id: 'user_qa_001',
    name: 'Quality Assurance Manager',
    email: 'qa@salix.local',
    role: 'qa',
    tenant: 'salix-demo',
    profile: {
      firstName: 'Quality',
      lastName: 'Manager',
      title: 'QA Manager',
      department: 'Quality Assurance'
    }
  },
  {
    _id: 'user_safety_001',
    name: 'Safety Manager',
    email: 'safety@salix.local',
    role: 'safety-manager',
    tenant: 'salix-demo',
    profile: {
      firstName: 'Safety',
      lastName: 'Manager',
      title: 'Safety Manager',
      department: 'Safety'
    }
  },
  {
    _id: 'user_worker_001',
    name: 'Plant Worker',
    email: 'worker@salix.local',
    role: 'user',
    tenant: 'salix-demo',
    profile: {
      firstName: 'Plant',
      lastName: 'Worker',
      title: 'Production Worker',
      department: 'Production'
    }
  }
];

// Current mock user (can be changed for testing different roles)
let currentMockUser: MockUser = mockUsers[0]; // Default to admin

export const mockUserService = {
  // Get current user
  getCurrentUser(): MockUser {
    return currentMockUser;
  },

  // Set current user (for testing different roles)
  setCurrentUser(userId: string): MockUser | null {
    const user = mockUsers.find(u => u._id === userId);
    if (user) {
      currentMockUser = user;
      console.log('🧪 Mock User: Switched to', user.name, `(${user.role})`);
      return user;
    }
    return null;
  },

  // Login with email (mock authentication)
  login(email: string, password: string): MockUser | null {
    console.log('🧪 Mock User: Login attempt for', email);
    
    // Simple mock authentication - any password works
    const user = mockUsers.find(u => u.email === email);
    if (user) {
      currentMockUser = user;
      console.log('🧪 Mock User: Login successful for', user.name);
      
      // Store in localStorage for persistence
      localStorage.setItem('mockUser', JSON.stringify(user));
      
      return user;
    }
    
    console.log('🧪 Mock User: Login failed - user not found');
    return null;
  },

  // Logout
  logout(): void {
    console.log('🧪 Mock User: Logout');
    localStorage.removeItem('mockUser');
    currentMockUser = mockUsers[0]; // Reset to default
  },

  // Check if user is logged in
  isLoggedIn(): boolean {
    const stored = localStorage.getItem('mockUser');
    if (stored) {
      try {
        currentMockUser = JSON.parse(stored);
        return true;
      } catch (error) {
        localStorage.removeItem('mockUser');
      }
    }
    return false;
  },

  // Get all available mock users (for testing)
  getAllUsers(): MockUser[] {
    return mockUsers;
  },

  // Initialize from localStorage
  initialize(): MockUser | null {
    const stored = localStorage.getItem('mockUser');
    if (stored) {
      try {
        currentMockUser = JSON.parse(stored);
        console.log('🧪 Mock User: Restored from localStorage:', currentMockUser.name);
        return currentMockUser;
      } catch (error) {
        console.error('🧪 Mock User: Error restoring from localStorage:', error);
        localStorage.removeItem('mockUser');
      }
    }
    return null;
  }
};

export default mockUserService;
