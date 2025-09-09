import React, { createContext, useContext, useState, useEffect } from 'react';

interface UserSettings {
  fontSize: 'small' | 'medium' | 'large';
  compactMode: boolean;
  notificationsEnabled: boolean;
  soundsEnabled: boolean;
  autoSave: boolean;
  keyboardShortcutsEnabled: boolean;
  overrideBrowserShortcuts: boolean;
  dateFormat: 'MM/DD/YYYY' | 'DD/MM/YYYY' | 'YYYY-MM-DD';
  language: 'en' | 'es' | 'fr';
  dashboardLayout: 'grid' | 'list';
  defaultView: 'dashboard' | 'sop-forms' | 'submissions';
}

interface UserSettingsContextType {
  settings: UserSettings;
  updateSettings: (newSettings: Partial<UserSettings>) => void;
  resetSettings: () => void;
}

const defaultSettings: UserSettings = {
  fontSize: 'medium',
  compactMode: false,
  notificationsEnabled: true,
  soundsEnabled: true,
  autoSave: true,
  keyboardShortcutsEnabled: true,
  overrideBrowserShortcuts: false,
  dateFormat: 'MM/DD/YYYY',
  language: 'en',
  dashboardLayout: 'grid',
  defaultView: 'dashboard'
};

const UserSettingsContext = createContext<UserSettingsContextType | undefined>(undefined);

export const UserSettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Load settings from localStorage or use defaults
  const loadSettings = (): UserSettings => {
    const savedSettings = localStorage.getItem('userSettings');
    if (savedSettings) {
      try {
        return { ...defaultSettings, ...JSON.parse(savedSettings) };
      } catch (error) {
        console.error('Failed to parse user settings:', error);
      }
    }
    return defaultSettings;
  };

  const [settings, setSettings] = useState<UserSettings>(loadSettings);

  // Apply settings to document
  useEffect(() => {
    const root = window.document.documentElement;
    
    // Apply font size
    root.style.setProperty('--user-font-size', 
      settings.fontSize === 'small' ? '0.9rem' : 
      settings.fontSize === 'large' ? '1.1rem' : '1rem'
    );
    
    // Apply compact mode
    root.classList.toggle('compact-mode', settings.compactMode);
    
    // Save settings to localStorage
    localStorage.setItem('userSettings', JSON.stringify(settings));
  }, [settings]);

  const updateSettings = (newSettings: Partial<UserSettings>) => {
    setSettings(prevSettings => ({
      ...prevSettings,
      ...newSettings
    }));
  };

  const resetSettings = () => {
    setSettings(defaultSettings);
  };

  return (
    <UserSettingsContext.Provider value={{ settings, updateSettings, resetSettings }}>
      {children}
    </UserSettingsContext.Provider>
  );
};

export const useUserSettings = (): UserSettingsContextType => {
  const context = useContext(UserSettingsContext);
  if (context === undefined) {
    throw new Error('useUserSettings must be used within a UserSettingsProvider');
  }
  return context;
};