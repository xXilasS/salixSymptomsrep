import React, { useState, useEffect } from 'react';
import TenantManagement from './admin/TenantManagement';
import LocationManagement from './admin/LocationManagement';
import { showSuccessAlert, showErrorAlert, showWarningAlert } from './AlertManager';

interface User {
  _id: string;
  name: string;
  email: string;
  role?: string; // Make role optional to handle undefined cases
  isActive: boolean;
  createdAt: string;
  lastLogin?: string;
}

interface SystemStats {
  totalUsers: number;
  totalSubmissions: number;
  totalTemplates: number;
  activeUsers: number;
  pendingApprovals: number;
  systemUptime: string;
}

interface AdminPanelProps {
  user: {
    _id?: string;
    id?: string;
    name?: string;
    email?: string;
    role?: string;
  } | null;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'templates' | 'tenants' | 'locations' | 'system'>('overview');
  const [users, setUsers] = useState<User[]>([]);
  const [systemStats, setSystemStats] = useState<SystemStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);

  // Check if user has admin access
  console.log('🔍 AdminPanel - User object:', user);
  console.log('🔍 AdminPanel - User role:', user?.role);
  console.log('🔍 AdminPanel - User role type:', typeof user?.role);

  // Temporary fix: Allow access for admin@salix.com while we fix role issue
  const userRole = user?.role?.toString().toLowerCase();
  const isAdminByRole = userRole === 'admin' || userRole === 'administrator' || user?.role === 'admin';
  const isAdminByEmail = user?.email === 'admin@salix.com' || user?.email === 'admin@example.com';
  const isAdmin = isAdminByRole || isAdminByEmail;
  console.log('🔍 AdminPanel - Is admin?', isAdmin, '(by role:', isAdminByRole, ', by email:', isAdminByEmail, ')');

  useEffect(() => {
    if (isAdmin) {
      fetchSystemStats();
      fetchUsers();
    }
  }, [isAdmin]);

  const fetchSystemStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/stats', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setSystemStats(data.data);
      }
    } catch (error) {
      console.error('Error fetching system stats:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/users', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setUsers(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      showErrorAlert('Error', 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleUserStatusToggle = async (userId: string, currentStatus: boolean) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/admin/users/${userId}/toggle-status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ isActive: !currentStatus })
      });

      if (response.ok) {
        showSuccessAlert(
          'User Updated',
          `User has been ${!currentStatus ? 'activated' : 'deactivated'} successfully`
        );
        fetchUsers(); // Refresh the list
      } else {
        throw new Error('Failed to update user status');
      }
    } catch (error) {
      console.error('Error updating user status:', error);
      showErrorAlert('Error', 'Failed to update user status');
    }
  };

  const handleUserRoleChange = async (userId: string, newRole: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ role: newRole })
      });

      if (response.ok) {
        showSuccessAlert('Role Updated', `User role has been changed to ${newRole}`);
        fetchUsers(); // Refresh the list
        setShowUserModal(false);
      } else {
        throw new Error('Failed to update user role');
      }
    } catch (error) {
      console.error('Error updating user role:', error);
      showErrorAlert('Error', 'Failed to update user role');
    }
  };

  const getRoleBadge = (role: string | undefined) => {
    const roleColors = {
      admin: 'bg-red-100 text-red-800',
      qa: 'bg-blue-100 text-blue-800',
      usda: 'bg-green-100 text-green-800',
      manager: 'bg-purple-100 text-purple-800',
      inspector: 'bg-yellow-100 text-yellow-800',
      viewer: 'bg-gray-100 text-gray-800'
    };

    // Handle undefined/null role
    const safeRole = role || 'viewer';

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        roleColors[safeRole as keyof typeof roleColors] || roleColors.viewer
      }`}>
        {safeRole.toUpperCase()}
      </span>
    );
  };

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <i className="fas fa-lock text-gray-400 text-4xl mb-4"></i>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Access Denied</h3>
          <p className="text-gray-500">You don't have permission to access the admin panel.</p>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: 'fas fa-chart-line' },
    { id: 'users', label: 'User Management', icon: 'fas fa-users' },
    { id: 'templates', label: 'SOP Templates', icon: 'fas fa-file-alt' },
    { id: 'tenants', label: 'Tenant Management', icon: 'fas fa-building' },
    { id: 'locations', label: 'Location Management', icon: 'fas fa-map-marker-alt' },
    { id: 'system', label: 'System Settings', icon: 'fas fa-cog' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center">
              <i className="fas fa-shield-alt text-blue-600 mr-3"></i>
              Admin Panel
            </h2>
            <p className="text-gray-600 mt-1">System administration and management</p>
          </div>
          <div className="text-sm text-blue-600 bg-blue-50 px-3 py-2 rounded-lg">
            <i className="fas fa-crown mr-1"></i>
            Administrator Access
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <i className={`${tab.icon} mr-2`}></i>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <h3 className="text-lg font-medium text-gray-900">System Overview</h3>
              
              {systemStats ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <div className="flex items-center">
                      <i className="fas fa-users text-blue-600 text-2xl mr-3"></i>
                      <div>
                        <p className="text-sm font-medium text-blue-600">Total Users</p>
                        <p className="text-2xl font-bold text-blue-900">{systemStats.totalUsers}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-green-50 p-4 rounded-lg">
                    <div className="flex items-center">
                      <i className="fas fa-file-alt text-green-600 text-2xl mr-3"></i>
                      <div>
                        <p className="text-sm font-medium text-green-600">Total Submissions</p>
                        <p className="text-2xl font-bold text-green-900">{systemStats.totalSubmissions}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-purple-50 p-4 rounded-lg">
                    <div className="flex items-center">
                      <i className="fas fa-clipboard-list text-purple-600 text-2xl mr-3"></i>
                      <div>
                        <p className="text-sm font-medium text-purple-600">SOP Templates</p>
                        <p className="text-2xl font-bold text-purple-900">{systemStats.totalTemplates}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-yellow-50 p-4 rounded-lg">
                    <div className="flex items-center">
                      <i className="fas fa-clock text-yellow-600 text-2xl mr-3"></i>
                      <div>
                        <p className="text-sm font-medium text-yellow-600">Pending Approvals</p>
                        <p className="text-2xl font-bold text-yellow-900">{systemStats.pendingApprovals}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-indigo-50 p-4 rounded-lg">
                    <div className="flex items-center">
                      <i className="fas fa-user-check text-indigo-600 text-2xl mr-3"></i>
                      <div>
                        <p className="text-sm font-medium text-indigo-600">Active Users</p>
                        <p className="text-2xl font-bold text-indigo-900">{systemStats.activeUsers}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="flex items-center">
                      <i className="fas fa-server text-gray-600 text-2xl mr-3"></i>
                      <div>
                        <p className="text-sm font-medium text-gray-600">System Uptime</p>
                        <p className="text-lg font-bold text-gray-900">{systemStats.systemUptime}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              )}
            </div>
          )}

          {/* Users Tab */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-gray-900">User Management</h3>
                <button
                  onClick={() => showWarningAlert('Feature Coming Soon', 'User creation will be available in the next update')}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700"
                >
                  <i className="fas fa-plus mr-2"></i>
                  Add User
                </button>
              </div>

              {loading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          User
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Role
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Last Login
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {users.map((user) => (
                        <tr key={user._id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-bold">
                                {user.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                              </div>
                              <div className="ml-4">
                                <div className="text-sm font-medium text-gray-900">{user.name}</div>
                                <div className="text-sm text-gray-500">{user.email}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {getRoleBadge(user.role)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              user.isActive 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-red-100 text-red-800'
                            }`}>
                              <i className={`fas ${user.isActive ? 'fa-check-circle' : 'fa-times-circle'} mr-1`}></i>
                              {user.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'Never'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                            <button
                              onClick={() => {
                                setSelectedUser(user);
                                setShowUserModal(true);
                              }}
                              className="text-blue-600 hover:text-blue-900"
                            >
                              <i className="fas fa-edit mr-1"></i>
                              Edit
                            </button>
                            <button
                              onClick={() => handleUserStatusToggle(user._id, user.isActive)}
                              className={`${
                                user.isActive 
                                  ? 'text-red-600 hover:text-red-900' 
                                  : 'text-green-600 hover:text-green-900'
                              }`}
                            >
                              <i className={`fas ${user.isActive ? 'fa-ban' : 'fa-check'} mr-1`}></i>
                              {user.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Templates Tab */}
          {activeTab === 'templates' && (
            <div className="space-y-6">
              <h3 className="text-lg font-medium text-gray-900">SOP Template Management</h3>
              <div className="text-center py-12">
                <i className="fas fa-file-alt text-gray-400 text-4xl mb-4"></i>
                <h4 className="text-lg font-medium text-gray-900 mb-2">Template Management</h4>
                <p className="text-gray-500 mb-4">Advanced template management features coming soon</p>
                <button
                  onClick={() => showWarningAlert('Feature Coming Soon', 'Template management will be available in the next update')}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700"
                >
                  <i className="fas fa-plus mr-2"></i>
                  Manage Templates
                </button>
              </div>
            </div>
          )}

          {/* Tenants Tab */}
          {activeTab === 'tenants' && (
            <TenantManagement />
          )}

          {/* Locations Tab */}
          {activeTab === 'locations' && (
            <LocationManagement />
          )}

          {/* System Tab */}
          {activeTab === 'system' && (
            <div className="space-y-6">
              <h3 className="text-lg font-medium text-gray-900">System Settings</h3>
              <div className="text-center py-12">
                <i className="fas fa-cog text-gray-400 text-4xl mb-4"></i>
                <h4 className="text-lg font-medium text-gray-900 mb-2">System Configuration</h4>
                <p className="text-gray-500 mb-4">System settings and configuration options coming soon</p>
                <button
                  onClick={() => showWarningAlert('Feature Coming Soon', 'System settings will be available in the next update')}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700"
                >
                  <i className="fas fa-cog mr-2"></i>
                  Configure System
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* User Edit Modal */}
      {showUserModal && selectedUser && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Edit User</h3>
                <button
                  onClick={() => setShowUserModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
                  <input
                    type="text"
                    value={selectedUser.name}
                    disabled
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                  <input
                    type="email"
                    value={selectedUser.email}
                    disabled
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Role</label>
                  <select
                    value={selectedUser.role || 'viewer'}
                    onChange={(e) => setSelectedUser({ ...selectedUser, role: e.target.value })}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="admin">Admin</option>
                    <option value="qa">QA</option>
                    <option value="usda">USDA</option>
                    <option value="manager">Manager</option>
                    <option value="inspector">Inspector</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowUserModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleUserRoleChange(selectedUser._id, selectedUser.role)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
