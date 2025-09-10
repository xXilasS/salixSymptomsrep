
import { useState, useEffect } from 'react';
import { Provider } from 'react-redux';
import './App.css';
import './styles/mobile-responsive.css';
import './styles/theme.css';
import './styles/toggle-switch.css';

// Advanced State Management
import { store } from './store';

// Theme and Settings
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { UserSettingsProvider, useUserSettings } from './contexts/UserSettingsContext';

// Components
import LoginModal from './components/LoginModal.tsx';
import Sidebar from './components/Sidebar.tsx';
import Dashboard from './components/Dashboard.tsx';
import SymptomDashboard from './components/SymptomDashboard.tsx';
import SOPForms from './components/SOPForms.tsx';
import Submissions from './components/Submissions.tsx';
import Approvals from './components/Approvals.tsx';
import Revisions from './components/Revisions.tsx';
import SearchComponent from './components/SearchComponent.tsx';
import UserSettings from './components/UserSettings.tsx';
import KeyboardShortcutsHelp from './components/KeyboardShortcutsHelp.tsx';

// Mobile Components
import MobileHeader from './components/mobile/MobileHeader.tsx';
import MobileDrawer from './components/mobile/MobileDrawer.tsx';
import BottomTabBar from './components/mobile/BottomTabBar.tsx';
import MobileSettings from './components/mobile/MobileSettings.tsx';

import MessagePanel from './components/MessagePanel.tsx';
import TeamMessenger from './components/TeamMessenger.tsx';
import AlertManager, { showAccessDeniedAlert } from './components/AlertManager.tsx';
import SOPCorrectionManager from './components/SOPCorrectionManager.tsx';
import SOPStatusNotifications from './components/SOPStatusNotifications.tsx';
import Reports from './components/Reports.tsx';
import AdminPanel from './components/AdminPanel.tsx';
import SecuritySettings from './pages/SecuritySettings.tsx';
import SymptomScreening from './components/SymptomScreening.tsx';

// New Symptom-focused components
import ScreeningGuides from './components/ScreeningGuides.tsx';
import ActiveScreenings from './components/ActiveScreenings.tsx';
import ScreeningResultsPage from './components/ScreeningResultsPage.tsx';
import GuideBuilder from './components/GuideBuilder.tsx';
import Analytics from './components/Analytics.tsx';
import PatientManagement from './components/PatientManagement.tsx';
import ComplianceReports from './components/ComplianceReports.tsx';
import Settings from './components/Settings.tsx';


// Services
import notificationService from './services/notification.service';
import messengerService from './services/messenger.service';
import mockUserService from './services/mockUser';

// Navigation
import { NavigationProvider, useNavigation } from './contexts/NavigationContext';
import { AlertProvider, useAlert } from './contexts/AlertContext';
import { setGlobalAlertManager } from './utils/alertUtils';
import useKeyboardNavigation from './hooks/useKeyboardNavigation';

// User interface
interface User {
  _id: string;
  id: string;
  name: string;
  email: string;
  role: string;
  department?: string;
}

// Create the main app component with navigation
const AppContent = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(null);
  const [isMessengerOpen, setIsMessengerOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isShortcutsHelpOpen, setIsShortcutsHelpOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() => {
    // Immediate mobile detection on initial render
    if (typeof window !== 'undefined') {
      return window.innerWidth <= 768;
    }
    return false;
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Navigation context
  const navigation = useNavigation();

  // Alert context
  const alertManager = useAlert();

  // Initialize global alert manager
  useEffect(() => {
    setGlobalAlertManager(alertManager);
  }, [alertManager]);

  // Sync navigation context with current page
  useEffect(() => {
    if (navigation.navigationState.currentView !== currentPage) {
      setCurrentPage(navigation.navigationState.currentView);
    }
  }, [navigation.navigationState.currentView, currentPage]);

  // Import theme and user settings
  const { theme, toggleTheme } = useTheme();
  const { settings } = useUserSettings();

  // Global keyboard navigation
  useKeyboardNavigation({
    onEscape: () => {
      // Close modals or go back (priority order)
      if (mobileDrawerOpen) {
        setMobileDrawerOpen(false);
        document.body.style.overflow = '';
      } else if (isSettingsOpen) {
        setIsSettingsOpen(false);
      } else if (isShortcutsHelpOpen) {
        setIsShortcutsHelpOpen(false);
      } else if (isMessengerOpen) {
        setIsMessengerOpen(false);
      } else if (navigation.getCurrentModal()) {
        navigation.closeModal();
      } else {
        navigation.goBack();
      }
    },
    onBack: () => {
      // Handle back navigation
      if (isSettingsOpen || isShortcutsHelpOpen || isMessengerOpen) {
        setIsSettingsOpen(false);
        setIsShortcutsHelpOpen(false);
        setIsMessengerOpen(false);
      } else if (navigation.getCurrentModal()) {
        navigation.closeModal();
      } else {
        navigation.goBack();
      }
    },
    onForward: () => {
      // Handle forward navigation
      navigation.goForward();
    },
    onHome: () => {
      // Go to dashboard
      handlePageChange('dashboard');
    },
    onHelp: () => {
      // Show keyboard shortcuts help
      setIsShortcutsHelpOpen(true);
    },
    onSettings: () => {
      // Open settings
      setIsSettingsOpen(true);
    },
    onToggleTheme: () => {
      // Toggle light/dark theme
      toggleTheme();
    },
    onToggleSidebar: () => {
      // Toggle sidebar
      toggleSidebar();
    },
    onSearch: () => {
      // Focus search input
      const searchInput = document.querySelector('input[type="search"]') as HTMLInputElement;
      if (searchInput) {
        searchInput.focus();
      }
    },
    enabled: isLoggedIn && settings.keyboardShortcutsEnabled,
    overrideBrowserShortcuts: settings.overrideBrowserShortcuts
  });

  // Enhanced mobile detection with consistent breakpoint
  useEffect(() => {
    const checkMobile = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;

      // Debug viewport size
      console.log(`📱 Viewport: ${width}x${height}px`);

      // Enhanced mobile detection with better breakpoint handling
      // Mobile: <= 768px (tablet and below)
      // This ensures consistent behavior across all screen sizes
      const isMobileWidth = width <= 768;

      // If switching from mobile to desktop, close mobile drawer to prevent glitches
      if (!isMobileWidth && mobileDrawerOpen) {
        console.log('🔄 Switching to desktop mode - closing mobile drawer');
        setMobileDrawerOpen(false);
      }

      setIsMobile(isMobileWidth);

      // Add CSS custom properties for dynamic scaling
      document.documentElement.style.setProperty('--screen-width', `${width}px`);
      document.documentElement.style.setProperty('--screen-height', `${height}px`);
      document.documentElement.style.setProperty('--mobile-scale', width < 375 ? '0.9' : '1');
    };

    checkMobile();

    // Use debounced resize handler to prevent excessive calls during orientation changes
    let resizeTimeout: NodeJS.Timeout;
    const debouncedCheckMobile = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(checkMobile, 100);
    };

    window.addEventListener('resize', debouncedCheckMobile);
    window.addEventListener('orientationchange', () => {
      // Delay for orientation change to complete
      setTimeout(checkMobile, 150);
    });

    return () => {
      window.removeEventListener('resize', debouncedCheckMobile);
      window.removeEventListener('orientationchange', checkMobile);
      clearTimeout(resizeTimeout);
    };
  }, [mobileDrawerOpen]);

  // Check for existing token on app load
  useEffect(() => {
    // Development mode: Auto-login with mock user for symptom screening
    const isDev = import.meta.env.DEV;
    if (isDev) {
      const mockUser = mockUserService.initialize();
      if (mockUser) {
        console.log('🧪 Development Mode: Auto-login with mock user:', mockUser.name);
        setUser(mockUser as any);
        setIsLoggedIn(true);
        return;
      } else {
        // Auto-login with default admin user for development
        const defaultUser = mockUserService.getCurrentUser();
        console.log('🧪 Development Mode: Auto-login with default user:', defaultUser.name);
        setUser(defaultUser as any);
        setIsLoggedIn(true);
        return;
      }
    }

    // Production mode: Check for existing token
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (token && userData) {
      try {
        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);
        setIsLoggedIn(true);
        // Initialize messenger service with user data
        messengerService.initialize(parsedUser);
      } catch (error) {
        console.error('Error parsing user data:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
  }, []);

  const handleLogin = (userData: User, token: string) => {
    setUser(userData);
    setIsLoggedIn(true);
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    // Initialize messenger service with user data
    messengerService.initialize(userData);
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setCurrentPage('dashboard');
  };

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  // Navigation functions for viewing submissions
  const viewSubmission = (submissionId: string) => {
    setSelectedSubmissionId(submissionId);
    setCurrentPage('submissions');
    navigation.navigateToView('submissions');
  };

  const viewAllSubmissions = () => {
    setSelectedSubmissionId(null);
    setCurrentPage('submissions');
    navigation.navigateToView('submissions');
  };

  // Enhanced page navigation with navigation context
  const handlePageChange = (page: string) => {
    setCurrentPage(page);
    navigation.navigateToView(page);
  };

  if (!isLoggedIn) {
    return <LoginModal onLogin={handleLogin} />;
  }

  const renderCurrentPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <SymptomDashboard user={user} />;
      case 'screening-guides':
        return <ScreeningGuides user={user} />;
      case 'active-screenings':
        return <ActiveScreenings user={user} />;
      case 'screening-results':
        return <ScreeningResultsPage user={user} />;
      case 'guide-builder':
        return <GuideBuilder user={user} />;
      case 'analytics':
        return <Analytics user={user} />;
      case 'patient-management':
        return <PatientManagement user={user} />;
      case 'compliance-reports':
        return <ComplianceReports user={user} />;
      case 'settings':
        return <Settings user={user} />;
      case 'admin':
        // Demo access denied for USDA Inspector
        if (user?.role === 'USDA Inspector') {
          // Show access denied alert
          showAccessDeniedAlert('USDA Inspector', '/admin');
          // Create notification
          notificationService.notifyAccessDenied(user.id, '/admin', 'USDA Inspector');
          // Redirect back to dashboard
          handlePageChange('dashboard');
          return null;
        }
        return <AdminPanel user={user} />;
      case 'security':
        return <SecuritySettings />;
      default:
        return <SymptomDashboard user={user} />;
    }
  };

  // Enhanced Mobile navigation configuration with role-based access
  const mobileMenuItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: 'fas fa-tachometer-alt',
      onClick: () => handlePageChange('dashboard'),
      active: currentPage === 'dashboard'
    },
    {
      id: 'screening-guides',
      label: 'Guides',
      icon: 'fas fa-list-check',
      onClick: () => handlePageChange('screening-guides'),
      active: currentPage === 'screening-guides'
    },
    {
      id: 'active-screenings',
      label: 'Active',
      icon: 'fas fa-play-circle',
      onClick: () => handlePageChange('active-screenings'),
      active: currentPage === 'active-screenings'
    },
    {
      id: 'screening-results',
      label: 'Results',
      icon: 'fas fa-clipboard-list',
      onClick: () => handlePageChange('screening-results'),
      active: currentPage === 'screening-results'
    },
    {
      id: 'analytics',
      label: 'Analytics',
      icon: 'fas fa-chart-line',
      onClick: () => handlePageChange('analytics'),
      active: currentPage === 'analytics'
    },
    {
      id: 'admin',
      label: 'Admin Panel',
      icon: 'fas fa-cog',
      onClick: () => handlePageChange('admin'),
      active: currentPage === 'admin',
      roles: ['admin']
    }
  ].filter(item => {
    // Filter menu items based on user role
    if (!item.roles) return true;
    return item.roles.includes(user?.role?.toLowerCase());
  });

  const bottomTabItems = [
    {
      id: 'dashboard',
      label: 'Home',
      icon: 'fas fa-home',
      onClick: () => handlePageChange('dashboard')
    },
    {
      id: 'sop-forms',
      label: 'Forms',
      icon: 'fas fa-file-alt',
      onClick: () => handlePageChange('sop-forms')
    },
    {
      id: 'submissions',
      label: 'Submissions',
      icon: 'fas fa-paper-plane',
      onClick: () => handlePageChange('submissions')
    },
    {
      id: 'approvals',
      label: 'Approvals',
      icon: 'fas fa-check-circle',
      onClick: () => handlePageChange('approvals'),
      badge: 3 // Example badge count
    }
  ];

  return (
    <div className={`${isMobile ? 'flex flex-col h-screen mobile-full-height mobile-no-scroll' : 'flex h-screen'}`} style={{
      background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 50%, #cbd5e1 100%)'
    }}>
      {/* Minimal Development Mode Indicator - Fixed position, unobtrusive */}
      {import.meta.env.DEV && (
        <div className="fixed top-2 right-2 z-50 bg-gray-800 bg-opacity-75 text-white px-2 py-1 rounded text-xs flex items-center space-x-2 shadow-lg">
          <i className="fas fa-flask text-xs"></i>
          <select
            value={user?._id || ''}
            onChange={(e) => {
              const newUser = mockUserService.setCurrentUser(e.target.value);
              if (newUser) {
                setUser(newUser as any);
              }
            }}
            className="bg-gray-700 text-white px-1 py-0.5 rounded text-xs border-none focus:outline-none focus:ring-1 focus:ring-gray-500"
          >
            {mockUserService.getAllUsers().map(u => (
              <option key={u._id} value={u._id} className="bg-gray-700">
                {u.name} ({u.role})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Mobile Header */}
      {isMobile && (
        <MobileHeader
          title={currentPage.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
          onMenuClick={() => {
            console.log('📱 Opening mobile drawer, current state:', mobileDrawerOpen);
            setMobileDrawerOpen(true);
          }}
          onSearchClick={() => {
            // Handle search
            console.log('Search clicked');
          }}
          onSettingsClick={() => setIsSettingsOpen(true)}
          user={user}
        />
      )}

      {/* Mobile Drawer */}
      {isMobile && (
        <MobileDrawer
          isOpen={mobileDrawerOpen}
          onClose={() => {
            console.log('📱 Closing mobile drawer');
            setMobileDrawerOpen(false);
            // Ensure body scroll is restored
            document.body.style.overflow = '';
          }}
          user={user}
          menuItems={mobileMenuItems}
          onLogout={handleLogout}
        />
      )}

      {/* Debug indicator for mobile drawer state */}
      {isMobile && process.env.NODE_ENV === 'development' && (
        <div className="fixed top-20 right-4 z-50 bg-red-500 text-white px-2 py-1 rounded text-xs">
          Drawer: {mobileDrawerOpen ? 'OPEN' : 'CLOSED'}
        </div>
      )}

      {/* Desktop Sidebar - Always show hamburger functionality */}
      {!isMobile && (
        <Sidebar
          user={user}
          currentPage={currentPage}
          onPageChange={handlePageChange}
          collapsed={sidebarCollapsed}
          onToggle={toggleSidebar}
          onLogout={handleLogout}
        />
      )}

      <div className={`${isMobile ? 'flex-1 flex flex-col overflow-hidden' : 'flex-1 overflow-y-auto border-l border-gray-200'} transition-all duration-300 ${
        isMobile ? 'w-full ml-0' : (sidebarCollapsed ? 'ml-16' : 'ml-64')
      }`}>
        {/* Enhanced Top Navigation - Hidden on Mobile */}
        {!isMobile && (
          <header className="bg-white/90 backdrop-blur-sm shadow-lg border-b border-teal-200 relative z-50">
          <div className="flex justify-between items-center px-6 py-4">
            <div className="flex items-center">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  toggleSidebar();
                }}
                className="mr-4 p-2 rounded-lg text-gray-600 hover:text-teal-700 hover:bg-teal-50 transition-all duration-200"
                aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                type="button"
              >
                <i className="fas fa-bars text-lg"></i>
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 capitalize">
                  {currentPage.replace('-', ' ')}
                </h1>
                <p className="text-sm text-gray-500 mt-1">
                  {currentPage === 'dashboard' && 'Overview of your Salix SOP documentation system'}
                  {currentPage === 'sop-forms' && 'Manage and create SOP forms with SSOP'}
                  {currentPage === 'symptom-screening' && 'Conduct symptom screenings and compliance assessments'}
                  {currentPage === 'submissions' && 'Track your submitted SOP forms and their status'}
                  {currentPage === 'approvals' && 'Review and approve SOP submissions'}
                  {currentPage === 'revisions' && 'Track revision requests and updates'}
                  {currentPage === 'corrections' && 'Address rejected SOPs and resubmit corrections'}
                  {currentPage === 'reports' && 'Generate comprehensive compliance and performance reports'}
                  {currentPage === 'admin' && 'System administration and settings'}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              {/* Enhanced Search Bar */}
              <div className="hidden md:block">
                <SearchComponent
                  onNavigate={(url) => {
                    // Handle navigation based on URL
                    if (url.includes('/submissions')) {
                      const urlParams = new URLSearchParams(url.split('?')[1]);
                      const submissionId = urlParams.get('id');
                      if (submissionId) {
                        viewSubmission(submissionId);
                      } else {
                        viewAllSubmissions();
                      }
                    } else if (url.includes('/sop-forms')) {
                      handlePageChange('sop-forms');
                    }
                  }}
                  placeholder="Search SOPs, forms, users..."
                  className="w-64"
                />
              </div>

              {/* Enhanced SOP Status Notifications */}
              <SOPStatusNotifications
                user={user}
                onNotificationClick={(notification) => {
                  // Handle notification navigation
                  if (notification.actionUrl?.includes('/corrections')) {
                    handlePageChange('corrections');
                  } else if (notification.actionUrl?.includes('/approvals')) {
                    handlePageChange('approvals');
                  } else if (notification.actionUrl?.includes('/submissions')) {
                    viewAllSubmissions();
                  }
                }}
              />

              {/* Enhanced Messages - Team Messenger */}
              <div className="relative">
                <button
                  onClick={() => {
                    setIsMessengerOpen(true);
                    navigation.openModal('team-messenger');
                  }}
                  className="relative p-2 rounded-lg text-gray-600 hover:text-teal-700 hover:bg-teal-50 transition-all duration-200"
                >
                  <i className="fas fa-comments text-lg"></i>
                  {messengerService.getTotalUnreadCount() > 0 && (
                    <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-teal-500 text-white text-xs flex items-center justify-center animate-pulse">
                      {messengerService.getTotalUnreadCount() > 9 ? '9+' : messengerService.getTotalUnreadCount()}
                    </span>
                  )}
                </button>
              </div>
              
              {/* Settings Button */}
              <div className="relative">
                <button
                  onClick={() => setIsSettingsOpen(true)}
                  className="relative p-2 rounded-lg text-gray-600 hover:text-teal-700 hover:bg-teal-50 transition-all duration-200"
                  title="User Settings (Ctrl+,)"
                >
                  <i className="fas fa-cog text-lg"></i>
                </button>
              </div>
              
              {/* Keyboard Shortcuts Help Button */}
              <div className="relative">
                <button
                  onClick={() => setIsShortcutsHelpOpen(true)}
                  className="relative p-2 rounded-lg text-gray-600 hover:text-teal-700 hover:bg-teal-50 transition-all duration-200"
                  title="Keyboard Shortcuts (F1)"
                >
                  <i className="fas fa-keyboard text-lg"></i>
                </button>
              </div>

              {/* User Menu */}
              <div className="flex items-center space-x-3 pl-3 border-l border-teal-200">
                <div className="text-right hidden sm:block">
                  <div className="text-sm font-medium text-gray-900">{user?.name || 'User'}</div>
                  <div className="text-xs text-gray-500 capitalize">{user?.role || 'User'}</div>
                </div>
                <div className="h-10 w-10 rounded-full bg-gradient-to-br from-teal-500 to-teal-700 flex items-center justify-center text-white font-bold shadow-lg">
                  {user?.name ? user.name.split(' ').map((n: string) => n[0]).join('').toUpperCase() : 'U'}
                </div>
              </div>
            </div>
          </div>
        </header>
        )}

        {/* Enhanced Main Content Area - Responsive Scaling */}
        <main className={`${isMobile ? 'flex-1 overflow-y-auto p-2 pb-20' : 'min-h-screen p-6'}`} style={{
          background: 'transparent',
          ...(isMobile ? { transform: 'scale(var(--mobile-scale, 1))', transformOrigin: 'top left' } : {})
        }}>
          <div className={isMobile ? 'w-full min-w-0' : 'max-w-7xl mx-auto'}>
            {renderCurrentPage()}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      {isMobile && (
        <BottomTabBar
          activeTab={currentPage}
          tabs={bottomTabItems}
        />
      )}

      {/* Global Alert Manager */}
      <AlertManager position="top-right" maxAlerts={5} />

      {/* Team Messenger Modal */}
      <TeamMessenger
        isOpen={isMessengerOpen}
        onClose={() => {
          setIsMessengerOpen(false);
          navigation.closeModal('team-messenger');
        }}
        currentUser={user}
      />

      {/* User Settings Modal - Desktop */}
      {!isMobile && (
        <UserSettings
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}
      
      {/* User Settings Modal - Mobile */}
      {isMobile && (
        <MobileSettings
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}

      {/* Keyboard Shortcuts Help Modal */}
      <KeyboardShortcutsHelp
        isOpen={isShortcutsHelpOpen}
        onClose={() => setIsShortcutsHelpOpen(false)}
      />
    </div>
  );
};

// Main App component with NavigationProvider and Redux
const App = () => {
  return (
    <Provider store={store}>
      <AlertProvider>
        <NavigationProvider>
          <ThemeProvider>
            <UserSettingsProvider>
              <AppContent />
            </UserSettingsProvider>
          </ThemeProvider>
        </NavigationProvider>
      </AlertProvider>
    </Provider>
  );
};

export default App;
