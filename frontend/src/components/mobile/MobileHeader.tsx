import React, { useState } from 'react';
import { motion } from 'framer-motion';

interface MobileHeaderProps {
  title: string;
  onMenuClick: () => void;
  onSearchClick?: () => void;
  onSettingsClick?: () => void;
  showSearch?: boolean;
  user?: any;
}

const MobileHeader: React.FC<MobileHeaderProps> = ({
  title,
  onMenuClick,
  onSearchClick,
  onSettingsClick,
  showSearch = true,
  user
}) => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  return (
    <>
      {/* Mobile Header - Responsive for all screen sizes */}
      <header className="sticky top-0 bg-white/90 backdrop-blur-sm z-50 border-b border-teal-200 mobile-header-show mobile-safe-area">
        <div className="flex items-center justify-between p-2 xs:p-3 sm:p-4 mobile-header-compact">
          {/* Left: Menu Button */}
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('🍔 Hamburger menu clicked!');
              onMenuClick();
            }}
            className="p-1.5 xs:p-2 rounded-lg hover:bg-teal-50 transition-colors mobile-touch-target"
            aria-label="Open navigation menu"
            type="button"
          >
            <i className="fas fa-bars text-lg xs:text-xl text-gray-700"></i>
          </motion.button>

          {/* Center: App Title */}
          <div className="flex-1 text-center px-2">
            <h1 className="text-sm xs:text-base sm:text-lg font-bold text-gray-900 mobile-text-ellipsis mobile-heading-responsive">{title}</h1>
          </div>

          {/* Right: Search & Profile */}
          <div className="flex items-center space-x-1 xs:space-x-2">
            {showSearch && (
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setIsSearchOpen(!isSearchOpen);
                  onSearchClick?.();
                }}
                className="p-1.5 xs:p-2 rounded-lg hover:bg-teal-50 transition-colors mobile-touch-target"
              >
                <i className="fas fa-search text-lg xs:text-xl text-gray-700"></i>
              </motion.button>
            )}
            
            {/* Settings Button */}
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={onSettingsClick}
              className="p-1.5 xs:p-2 rounded-lg hover:bg-teal-50 transition-colors mobile-touch-target"
            >
              <i className="fas fa-cog text-lg xs:text-xl text-gray-700"></i>
            </motion.button>

            {/* User Avatar */}
            <div className="w-7 h-7 xs:w-8 xs:h-8 rounded-full bg-gradient-to-br from-teal-500 to-teal-700 flex items-center justify-center">
              <span className="text-white text-xs xs:text-sm font-bold">
                {user?.name ? user.name.split(' ').map((n: string) => n[0]).join('') : 'U'}
              </span>
            </div>
          </div>
        </div>

        {/* Search Bar - Expandable */}
        {isSearchOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="px-4 pb-4"
          >
            <div className="relative">
              <input
                type="text"
                placeholder="Search SOPs, submissions..."
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                autoFocus
              />
              <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
            </div>
          </motion.div>
        )}
      </header>
    </>
  );
};

export default MobileHeader;
