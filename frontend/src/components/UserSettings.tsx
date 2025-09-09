import React from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { useUserSettings } from '../contexts/UserSettingsContext';

interface UserSettingsProps {
  isOpen: boolean;
  onClose: () => void;
}

const UserSettings: React.FC<UserSettingsProps> = ({ isOpen, onClose }) => {
  const { theme, toggleTheme } = useTheme();
  const { settings, updateSettings, resetSettings } = useUserSettings();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 transition-opacity" aria-hidden="true">
          <div className="absolute inset-0 bg-gray-500 dark:bg-gray-900 opacity-75"></div>
        </div>

        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

        <div 
          className="inline-block align-bottom bg-white dark:bg-gray-800 rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full"
          role="dialog" 
          aria-modal="true" 
          aria-labelledby="modal-headline"
        >
          <div className="bg-white dark:bg-gray-800 px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
            <div className="sm:flex sm:items-start">
              <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white" id="modal-headline">
                  User Settings
                </h3>
                
                <div className="mt-6 space-y-6">
                  <div className="space-y-4">
                    <h4 className="text-md font-medium text-gray-900 dark:text-white">Appearance</h4>
                    
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Theme</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Switch between light and dark mode</p>
                      </div>
                      <div className="relative inline-block w-12 mr-2 align-middle select-none">
                        <input 
                          type="checkbox" 
                          name="toggle" 
                          id="theme-toggle" 
                          className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer"
                          checked={theme === 'dark'}
                          onChange={toggleTheme}
                        />
                        <label 
                          htmlFor="theme-toggle" 
                          className="toggle-label block overflow-hidden h-6 rounded-full bg-gray-300 cursor-pointer"
                        ></label>
                      </div>
                    </div>
                    
                    <div>
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Font Size</p>
                      <select 
                        id="font-size" 
                        className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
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
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Compact Mode</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Reduce spacing for more content</p>
                      </div>
                      <div className="relative inline-block w-12 mr-2 align-middle select-none">
                        <input 
                          type="checkbox" 
                          name="toggle" 
                          id="compact-toggle" 
                          className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer"
                          checked={settings.compactMode}
                          onChange={() => updateSettings({ compactMode: !settings.compactMode })}
                        />
                        <label 
                          htmlFor="compact-toggle" 
                          className="toggle-label block overflow-hidden h-6 rounded-full bg-gray-300 cursor-pointer"
                        ></label>
                      </div>
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t border-gray-200 dark:border-gray-700 space-y-4">
                    <h4 className="text-md font-medium text-gray-900 dark:text-white">Preferences</h4>
                    
                    <div>
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Date Format</p>
                      <select 
                        id="date-format" 
                        className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        value={settings.dateFormat}
                        onChange={(e) => updateSettings({ dateFormat: e.target.value as 'MM/DD/YYYY' | 'DD/MM/YYYY' | 'YYYY-MM-DD' })}
                      >
                        <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                        <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                        <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                      </select>
                    </div>
                    
                    <div>
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Language</p>
                      <select 
                        id="language" 
                        className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        value={settings.language}
                        onChange={(e) => updateSettings({ language: e.target.value as 'en' | 'es' | 'fr' })}
                      >
                        <option value="en">English</option>
                        <option value="es">Español</option>
                        <option value="fr">Français</option>
                      </select>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Notifications</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Enable system notifications</p>
                      </div>
                      <div className="relative inline-block w-12 mr-2 align-middle select-none">
                        <input 
                          type="checkbox" 
                          name="toggle" 
                          id="notifications-toggle" 
                          className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer"
                          checked={settings.notificationsEnabled}
                          onChange={() => updateSettings({ notificationsEnabled: !settings.notificationsEnabled })}
                        />
                        <label 
                          htmlFor="notifications-toggle" 
                          className="toggle-label block overflow-hidden h-6 rounded-full bg-gray-300 cursor-pointer"
                        ></label>
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Sound Effects</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Enable sound effects for notifications</p>
                      </div>
                      <div className="relative inline-block w-12 mr-2 align-middle select-none">
                        <input 
                          type="checkbox" 
                          name="toggle" 
                          id="sounds-toggle" 
                          className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer"
                          checked={settings.soundsEnabled}
                          onChange={() => updateSettings({ soundsEnabled: !settings.soundsEnabled })}
                        />
                        <label 
                          htmlFor="sounds-toggle" 
                          className="toggle-label block overflow-hidden h-6 rounded-full bg-gray-300 cursor-pointer"
                        ></label>
                      </div>
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t border-gray-200 dark:border-gray-700 space-y-4">
                    <h4 className="text-md font-medium text-gray-900 dark:text-white">Keyboard Shortcuts</h4>
                    
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Enable Keyboard Shortcuts</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Use keyboard shortcuts for faster navigation</p>
                      </div>
                      <div className="relative inline-block w-12 mr-2 align-middle select-none">
                        <input 
                          type="checkbox" 
                          name="toggle" 
                          id="shortcuts-toggle" 
                          className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer"
                          checked={settings.keyboardShortcutsEnabled}
                          onChange={() => updateSettings({ keyboardShortcutsEnabled: !settings.keyboardShortcutsEnabled })}
                        />
                        <label 
                          htmlFor="shortcuts-toggle" 
                          className="toggle-label block overflow-hidden h-6 rounded-full bg-gray-300 cursor-pointer"
                        ></label>
                      </div>
                    </div>
                    
                    {settings.keyboardShortcutsEnabled && (
                      <div className="flex justify-between items-center ml-6 mt-2 border-l-2 pl-4 border-gray-200 dark:border-gray-700">
                        <div>
                          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Override Browser Shortcuts</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            Allow app shortcuts to override browser defaults (Ctrl+N, Ctrl+T, etc.)
                          </p>
                        </div>
                        <div className="relative inline-block w-12 mr-2 align-middle select-none">
                          <input 
                            type="checkbox" 
                            name="toggle" 
                            id="override-toggle" 
                            className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer"
                            checked={settings.overrideBrowserShortcuts}
                            onChange={() => updateSettings({ overrideBrowserShortcuts: !settings.overrideBrowserShortcuts })}
                          />
                          <label 
                            htmlFor="override-toggle" 
                            className="toggle-label block overflow-hidden h-6 rounded-full bg-gray-300 cursor-pointer"
                          ></label>
                        </div>
                      </div>
                    )}
                    
                    <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-md">
                      <h5 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Available Shortcuts</h5>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Escape</span>
                          <span className="text-gray-700 dark:text-gray-300">Close / Go Back</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Ctrl+K</span>
                          <span className="text-gray-700 dark:text-gray-300">Search</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Ctrl+,</span>
                          <span className="text-gray-700 dark:text-gray-300">Settings</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Ctrl+Shift+T</span>
                          <span className="text-gray-700 dark:text-gray-300">Toggle Theme</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Alt+←</span>
                          <span className="text-gray-700 dark:text-gray-300">Back</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Alt+→</span>
                          <span className="text-gray-700 dark:text-gray-300">Forward</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Ctrl+Home</span>
                          <span className="text-gray-700 dark:text-gray-300">Dashboard</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">F1</span>
                          <span className="text-gray-700 dark:text-gray-300">Help</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="bg-gray-50 dark:bg-gray-700 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
            <button 
              type="button" 
              className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm"
              onClick={onClose}
            >
              Save
            </button>
            <button 
              type="button" 
              className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white dark:bg-gray-800 text-base font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
              onClick={resetSettings}
            >
              Reset to Defaults
            </button>
            <button 
              type="button" 
              className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white dark:bg-gray-800 text-base font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
              onClick={onClose}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserSettings;