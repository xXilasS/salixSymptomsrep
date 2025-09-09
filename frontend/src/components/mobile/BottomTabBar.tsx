import React from 'react';
import { motion } from 'framer-motion';

interface TabItem {
  id: string;
  label: string;
  icon: string;
  badge?: number;
  onClick: () => void;
}

interface BottomTabBarProps {
  activeTab: string;
  tabs: TabItem[];
}

const BottomTabBar: React.FC<BottomTabBarProps> = ({ activeTab, tabs }) => {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-sm border-t border-teal-200 z-50 sm:hidden mobile-safe-area mobile-bottom-bar-compact">
      <div className="flex justify-around items-center py-1 xs:py-2 px-0.5 xs:px-1">
        {tabs.map((tab) => (
          <motion.button
            key={tab.id}
            whileTap={{ scale: 0.95 }}
            onClick={tab.onClick}
            className={`flex flex-col items-center justify-center p-1 xs:p-2 rounded-lg transition-all duration-200 min-w-0 flex-1 mobile-touch-target ${
              activeTab === tab.id
                ? 'text-teal-600 bg-teal-50'
                : 'text-gray-500 hover:text-gray-700 hover:bg-teal-50'
            }`}
          >
            <div className="relative">
              <i className={`${tab.icon} text-lg xs:text-xl mb-0.5 xs:mb-1`}></i>
              {tab.badge && tab.badge > 0 && (
                <span className="absolute -top-0.5 xs:-top-1 -right-0.5 xs:-right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 xs:h-5 xs:w-5 flex items-center justify-center">
                  {tab.badge > 99 ? '99+' : tab.badge}
                </span>
              )}
            </div>
            <span className={`text-xs font-medium mobile-text-ellipsis max-w-full mobile-text-responsive ${
              activeTab === tab.id ? 'text-teal-600' : 'text-gray-500'
            }`}>
              {tab.label}
            </span>
          </motion.button>
        ))}
      </div>
    </nav>
  );
};

export default BottomTabBar;
