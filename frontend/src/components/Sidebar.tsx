import React, { useState, useEffect } from 'react';
import sopDataService from '../services/sopData.service';

interface SidebarProps {
  user: any;
  currentPage: string;
  onPageChange: (page: string) => void;
  collapsed: boolean;
  onToggle: () => void;
  onLogout: () => void;
  className?: string;
}

const Sidebar: React.FC<SidebarProps> = ({
  user,
  currentPage,
  onPageChange,
  collapsed,
  onToggle,
  onLogout,
  className = ''
}) => {
  const [correctionsCount, setCorrectionsCount] = useState(0);

  const getUserInitials = (name: string) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  // Fetch corrections count for the current user
  const fetchCorrectionsCount = async () => {
    try {
      if (!user?.email) return;

      const allSubmissions = await sopDataService.getSubmissions();
      const userCorrections = allSubmissions.filter(submission => {
        const submittedByEmail = typeof submission.submittedBy === 'string'
          ? submission.submittedBy
          : submission.submittedBy?.email;
        return submittedByEmail === user.email && submission.status === 'requires-correction';
      });

      setCorrectionsCount(userCorrections.length);
    } catch (error) {
      console.error('Error fetching corrections count:', error);
      setCorrectionsCount(0);
    }
  };

  // Fetch corrections count on component mount and when user changes
  useEffect(() => {
    fetchCorrectionsCount();
  }, [user?.email]);

  // Refresh corrections count when page changes (in case corrections were submitted)
  useEffect(() => {
    if (currentPage === 'corrections') {
      fetchCorrectionsCount();
    }
  }, [currentPage]);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: 'fas fa-tachometer-alt' },
    { id: 'screening-guides', label: 'Screening Guides', icon: 'fas fa-list-check' },
    { id: 'active-screenings', label: 'Active Screenings', icon: 'fas fa-play-circle' },
    { id: 'screening-results', label: 'Results & History', icon: 'fas fa-clipboard-list' },
    { id: 'guide-builder', label: 'Guide Builder', icon: 'fas fa-tools', roles: ['admin', 'qa'] },
    { id: 'analytics', label: 'Analytics', icon: 'fas fa-chart-line' },
    { id: 'patient-management', label: 'Patient Management', icon: 'fas fa-users' },
    { id: 'compliance-reports', label: 'Compliance Reports', icon: 'fas fa-file-medical', roles: ['admin', 'qa'] },
    { id: 'settings', label: 'Settings', icon: 'fas fa-cog' },
    { id: 'admin', label: 'Admin Panel', icon: 'fas fa-shield-alt', roles: ['admin'] }
  ];

  const isMenuItemVisible = (item: any) => {
    if (!item.roles) return true;

    // Debug logging for admin panel visibility
    if (item.id === 'admin') {
      console.log('🔍 Admin Panel Visibility Check:');
      console.log('   User object:', user);
      console.log('   User role:', user?.role);
      console.log('   User role type:', typeof user?.role);
      console.log('   User role lowercase:', user?.role?.toLowerCase());
      console.log('   Required roles:', item.roles);
      console.log('   Is visible:', item.roles.includes(user?.role?.toLowerCase()));
    }

    return item.roles.includes(user?.role?.toLowerCase());
  };

  return (
    <div className={`sidebar bg-gray-100 text-gray-800 flex flex-col transition-all duration-300 ${
      collapsed ? 'w-16' : 'w-64'
    } fixed left-0 top-0 h-full z-40 desktop-sidebar ${className}`} style={{
      background: 'linear-gradient(180deg, #f8fafc 0%, #e2e8f0 50%, #cbd5e1 100%)'
    }}>
      {/* Logo Section - Your Beautiful Branding */}
      <div className={`border-b border-gray-300 ${
        collapsed
          ? 'p-3 flex items-center justify-center' // Optimal padding when collapsed
          : 'p-4 flex items-center justify-center space-x-3'  // Logo and text on same line, centered
      }`}>
        <img
          src="/final_logo.png"
          alt="Salix Logo"
          className={`drop-shadow-lg object-contain ${
            collapsed
              ? 'h-14 w-auto max-w-14' // Bigger logo when collapsed (56px)
              : 'h-16 w-auto max-w-16'  // Logo size when expanded (64px)
          }`}
        />
        {!collapsed && (
          <span className="logo-text font-bold text-xl drop-shadow-sm flex items-center h-16">
            <span className="text-gray-800" style={{ color: '#1f2937' }}>Salix </span><span className="text-teal-600" style={{ color: '#0d9488' }}>Symptoms</span>
          </span>
        )}
      </div>

      {/* User Profile Section - Your Beautiful Theme */}
      {!collapsed && (
        <div className="p-4 border-b border-gray-300">
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-teal-500 to-teal-700 flex items-center justify-center text-white font-bold shadow-lg">
              <span>{getUserInitials(user?.name || 'User')}</span>
            </div>
            <div className="sidebar-text">
              <div className="font-medium text-gray-800">{user?.name || 'User'}</div>
              <div className="text-xs text-gray-600 capitalize">{user?.role || 'User'}</div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Menu - Your Beautiful Teal Theme */}
      <nav className="flex-1 overflow-y-auto">
        <ul className="space-y-1 p-2">
          {menuItems.map((item) => (
            isMenuItemVisible(item) && (
              <li key={item.id}>
                <button
                  onClick={() => onPageChange(item.id)}
                  className={`nav-item w-full flex items-center p-3 rounded-md hover:bg-teal-50 hover:text-teal-700 transition-colors ${
                    currentPage === item.id ? 'bg-teal-100 text-teal-700 shadow-md border-l-4 border-teal-600' : 'text-gray-700'
                  } ${collapsed ? 'justify-center' : ''}`}
                >
                  <i className={`${item.icon} ${collapsed ? '' : 'mr-3'}`}></i>
                  {!collapsed && <span className="sidebar-text">{item.label}</span>}
                  {!collapsed && item.badge && item.badge > 0 && (
                    <span className="ml-auto bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {typeof item.badge === 'number' ? (item.badge > 99 ? '99+' : item.badge) : '!'}
                    </span>
                  )}
                </button>
              </li>
            )
          ))}
        </ul>
      </nav>

      {/* Logout Section - Your Beautiful Theme */}
      <div className="p-4 border-t border-gray-300">
        <button
          onClick={onLogout}
          className={`w-full flex items-center justify-center p-2 rounded-md hover:bg-red-50 hover:text-red-600 transition-colors text-gray-600 ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <i className={`fas fa-sign-out-alt ${collapsed ? '' : 'mr-2'}`}></i>
          {!collapsed && <span className="sidebar-text">Logout</span>}
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
