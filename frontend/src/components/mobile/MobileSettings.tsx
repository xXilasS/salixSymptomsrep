import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { useUserSettings } from '../../contexts/UserSettingsContext';

interface MobileSettingsProps {
  isOpen: boolean;
  onClose: () => void;
}

const MobileSettings: React.FC<MobileSettingsProps> = ({ isOpen, onClose }) => {
  const { theme, toggleTheme } = useTheme();
  const { settings, updateSettings, resetSettings } = useUserSettings();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-gray-900 bg-opacity-95 overflow-y-auto">
      <div className="min-h-screen px-4 py-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white">Settings</h2>
          <button 
            onClick={onClose}
            className="text-white p-2"
          >
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        <div className="space-y-8">
          {/* Theme Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-white border-b border-gray-700 pb-2">
              Appearance
            </h3>
            
            <div className="flex justify-between items-center">
              <div>
                <p className="text-white font-medium">Dark Mode</p>
                <p className="text-gray-400 text-sm">Switch between light and dark theme</p>
              </div>
              <div className="relative inline-block w-12 mr-2 align-middle select-none">
                <input 
                  type="checkbox" 
                  name="toggle" 
                  id="mobile-theme-toggle" 
                  className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer"
                  checked={theme === 'dark'}
                  onChange={toggleTheme}
                />
                <label 
                  htmlFor="mobile-theme-toggle" 
                  className="toggle-label block overflow-hidden h-6 rounded-full bg-gray-600 cursor-pointer"
                ></label>
              </div>
            </div>
            
            <div className="space-y-2">
              <p className="text-white font-medium">Font Size</p>
              <select 
                className="w-full bg-gray-800 text-white border border-gray-700 rounded-md py-2 px-3"
                value={settings.fontSize}
                onChange={(e) => updateSettings({ fontSize: e.target.value as 'small' | 'medium' | 'large' })}
              >
                <option value="small">Small</option>
                <option value="medium">Medium</option>
                <option value="large">Large</option>
              </select>
            </div>
            
            <div className="flex justify-between items-center">
              <div>
                <p className="text-white font-medium">Compact Mode</p>
                <p className="text-gray-400 text-sm">Reduce spacing for more content</p>
              </div>
              <div className="relative inline-block w-12 mr-2 align-middle select-none">
                <input 
                  type="checkbox" 
                  name="toggle" 
                  id="mobile-compact-toggle" 
                  className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer"
                  checked={settings.compactMode}
                  onChange={() => updateSettings({ compactMode: !settings.compactMode })}
                />
                <label 
                  htmlFor="mobile-compact-toggle" 
                  className="toggle-label block overflow-hidden h-6 rounded-full bg-gray-600 cursor-pointer"
                ></label>
              </div>
            </div>
          </div>
          
          {/* Notifications Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-white border-b border-gray-700 pb-2">
              Notifications
            </h3>
            
            <div className="flex justify-between items-center">
              <div>
                <p className="text-white font-medium">Enable Notifications</p>
                <p className="text-gray-400 text-sm">Receive system notifications</p>
              </div>
              <div className="relative inline-block w-12 mr-2 align-middle select-none">
                <input 
                  type="checkbox" 
                  name="toggle" 
                  id="mobile-notifications-toggle" 
                  className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer"
                  checked={settings.notificationsEnabled}
                  onChange={() => updateSettings({ notificationsEnabled: !settings.notificationsEnabled })}
                />
                <label 
                  htmlFor="mobile-notifications-toggle" 
                  className="toggle-label block overflow-hidden h-6 rounded-full bg-gray-600 cursor-pointer"
                ></label>
              </div>
            </div>
            
            <div className="flex justify-between items-center">
              <div>
                <p className="text-white font-medium">Sound Effects</p>
                <p className="text-gray-400 text-sm">Play sounds for notifications</p>
              </div>
              <div className="relative inline-block w-12 mr-2 align-middle select-none">
                <input 
                  type="checkbox" 
                  name="toggle" 
                  id="mobile-sounds-toggle" 
                  className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer"
                  checked={settings.soundsEnabled}
                  onChange={() => updateSettings({ soundsEnabled: !settings.soundsEnabled })}
                />
                <label 
                  htmlFor="mobile-sounds-toggle" 
                  className="toggle-label block overflow-hidden h-6 rounded-full bg-gray-600 cursor-pointer"
                ></label>
              </div>
            </div>
          </div>
          
          {/* Keyboard Shortcuts Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-white border-b border-gray-700 pb-2">
              Keyboard Shortcuts
            </h3>
            
            <div className="flex justify-between items-center">
              <div>
                <p className="text-white font-medium">Enable Shortcuts</p>
                <p className="text-gray-400 text-sm">Use keyboard shortcuts for faster navigation</p>
              </div>
              <div className="relative inline-block w-12 mr-2 align-middle select-none">
                <input 
                  type="checkbox" 
                  name="toggle" 
                  id="mobile-shortcuts-toggle" 
                  className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer"
                  checked={settings.keyboardShortcutsEnabled}
                  onChange={() => updateSettings({ keyboardShortcutsEnabled: !settings.keyboardShortcutsEnabled })}
                />
                <label 
                  htmlFor="mobile-shortcuts-toggle" 
                  className="toggle-label block overflow-hidden h-6 rounded-full bg-gray-600 cursor-pointer"
                ></label>
              </div>
            </div>
            
            {settings.keyboardShortcutsEnabled && (
              <div className="flex justify-between items-center ml-4 border-l border-gray-700 pl-4">
                <div>
                  <p className="text-white font-medium">Override Browser Shortcuts</p>
                  <p className="text-gray-400 text-sm">Allow app shortcuts to override browser defaults</p>
                </div>
                <div className="relative inline-block w-12 mr-2 align-middle select-none">
                  <input 
                    type="checkbox" 
                    name="toggle" 
                    id="mobile-override-toggle" 
                    className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer"
                    checked={settings.overrideBrowserShortcuts}
                    onChange={() => updateSettings({ overrideBrowserShortcuts: !settings.overrideBrowserShortcuts })}
                  />
                  <label 
                    htmlFor="mobile-override-toggle" 
                    className="toggle-label block overflow-hidden h-6 rounded-full bg-gray-600 cursor-pointer"
                  ></label>
                </div>
              </div>
            )}
          </div>
          
          {/* Preferences Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-white border-b border-gray-700 pb-2">
              Preferences
            </h3>
            
            <div className="space-y-2">
              <p className="text-white font-medium">Date Format</p>
              <select 
                className="w-full bg-gray-800 text-white border border-gray-700 rounded-md py-2 px-3"
                value={settings.dateFormat}
                onChange={(e) => updateSettings({ dateFormat: e.target.value as 'MM/DD/YYYY' | 'DD/MM/YYYY' | 'YYYY-MM-DD' })}
              >
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              </select>
            </div>
            
            <div className="space-y-2">
              <p className="text-white font-medium">Language</p>
              <select 
                className="w-full bg-gray-800 text-white border border-gray-700 rounded-md py-2 px-3"
                value={settings.language}
                onChange={(e) => updateSettings({ language: e.target.value as 'en' | 'es' | 'fr' })}
              >
                <option value="en">English</option>
                <option value="es">Español</option>
                <option value="fr">Français</option>
              </select>
            </div>
          </div>
        </div>
        
        <div className="mt-8 space-y-4">
          <button 
            onClick={resetSettings}
            className="w-full bg-gray-700 text-white py-3 rounded-md"
          >
            Reset to Defaults
          </button>
          
          <button 
            onClick={onClose}
            className="w-full bg-blue-600 text-white py-3 rounded-md"
          >
            Save & Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default MobileSettings;