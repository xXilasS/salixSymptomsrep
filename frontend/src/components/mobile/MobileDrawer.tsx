import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface DrawerItem {
  id: string;
  label: string;
  icon: string;
  onClick: () => void;
  active?: boolean;
  badge?: number;
}

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user?: any;
  menuItems: DrawerItem[];
  onLogout?: () => void;
}

const MobileDrawer: React.FC<MobileDrawerProps> = ({
  isOpen,
  onClose,
  user,
  menuItems,
  onLogout
}) => {
  // Debug logging and body scroll lock
  React.useEffect(() => {
    if (isOpen) {
      console.log('🍔 Mobile Drawer opened with', menuItems.length, 'menu items');
      console.log('👤 User:', user?.name, 'Role:', user?.role);

      // Lock body scroll when drawer is open
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.width = '100%';
    } else {
      // Restore body scroll when drawer is closed
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
    }

    // Cleanup on unmount
    return () => {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
    };
  }, [isOpen, menuItems.length, user]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black bg-opacity-50 mobile-drawer-backdrop"
            style={{ zIndex: 9998 }}
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed top-0 left-0 h-full w-80 max-w-[85vw] shadow-xl mobile-drawer-panel"
            style={{
              zIndex: 9999,
              background: 'linear-gradient(180deg, #f8fafc 0%, #e2e8f0 50%, #cbd5e1 100%)'
            }}
          >
            {/* Header */}
            <div className="p-6 border-b border-gray-300">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-4">
                  <img
                    src="/final_logo.png"
                    alt="Salix SOP"
                    className="h-14 w-auto max-w-14 object-contain drop-shadow-lg"
                  />
                  <div>
                    <h2 className="text-lg font-bold drop-shadow-lg">
                      <span className="text-gray-800">Salix </span><span className="text-teal-600">SOP</span>
                    </h2>
                    <p className="text-gray-600 text-sm">SOP Documentation</p>
                  </div>
                </div>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={onClose}
                  className="p-2 rounded-lg hover:bg-gray-200 transition-colors text-gray-700"
                >
                  <i className="fas fa-times text-xl"></i>
                </motion.button>
              </div>

              {/* User Info */}
              <div className="flex items-center space-x-3 p-3 bg-gray-200/50 rounded-lg">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-teal-500 to-teal-700 flex items-center justify-center">
                  <span className="text-white text-lg font-bold">
                    {user?.name ? user.name.split(' ').map((n: string) => n[0]).join('') : 'U'}
                  </span>
                </div>
                <div>
                  <p className="font-semibold text-gray-800">{user?.name || 'User'}</p>
                  <p className="text-gray-600 text-sm">{user?.role || 'Admin'}</p>
                </div>
              </div>
            </div>

            {/* Menu Items */}
            <div className="flex-1 overflow-y-auto py-4">
              {menuItems.map((item) => (
                <motion.button
                  key={item.id}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    item.onClick();
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between px-6 py-4 text-left transition-colors ${
                    item.active
                      ? 'bg-teal-50 text-teal-700 border-r-4 border-teal-600'
                      : 'text-gray-700 hover:bg-teal-50 hover:text-teal-700'
                  }`}
                >
                  <div className="flex items-center space-x-4">
                    <i className={`${item.icon} text-xl w-6 text-center`}></i>
                    <span className="font-medium">{item.label}</span>
                  </div>
                  {item.badge && item.badge > 0 && (
                    <span className="bg-red-500 text-white text-xs rounded-full h-6 w-6 flex items-center justify-center">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </motion.button>
              ))}

              {/* Divider */}
              <div className="border-t border-gray-200 my-4"></div>

              {/* Additional Quick Actions */}
              <div className="px-6 py-2">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Quick Actions</p>

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    // Handle search
                    onClose();
                  }}
                  className="w-full flex items-center space-x-4 px-4 py-3 text-gray-700 hover:bg-teal-50 hover:text-teal-700 rounded-lg transition-colors mb-2"
                >
                  <i className="fas fa-search text-lg w-6 text-center"></i>
                  <span className="font-medium">Search SOPs</span>
                </motion.button>

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    // Handle help
                    onClose();
                  }}
                  className="w-full flex items-center space-x-4 px-4 py-3 text-gray-700 hover:bg-teal-50 hover:text-teal-700 rounded-lg transition-colors"
                >
                  <i className="fas fa-question-circle text-lg w-6 text-center"></i>
                  <span className="font-medium">Help & Support</span>
                </motion.button>
              </div>
            </div>

            {/* Footer */}
            <div className="border-t border-gray-200 p-4 space-y-2">
              {/* Settings Button */}
              <motion.button
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  // Handle settings - this will be handled by the settings button in header
                  onClose();
                }}
                className="w-full flex items-center space-x-3 px-4 py-3 text-gray-600 hover:bg-teal-50 hover:text-teal-700 rounded-lg transition-colors"
              >
                <i className="fas fa-cog text-xl"></i>
                <span className="font-medium">Settings</span>
              </motion.button>

              {/* Logout Button */}
              <motion.button
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  onLogout?.();
                  onClose();
                }}
                className="w-full flex items-center space-x-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              >
                <i className="fas fa-sign-out-alt text-xl"></i>
                <span className="font-medium">Logout</span>
              </motion.button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default MobileDrawer;
