import React from 'react';

interface KeyboardShortcutsHelpProps {
  isOpen: boolean;
  onClose: () => void;
}

const KeyboardShortcutsHelp: React.FC<KeyboardShortcutsHelpProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const shortcuts = [
    { key: 'Escape', description: 'Close modals or go back' },
    { key: 'Alt + ←', description: 'Navigate back' },
    { key: 'Alt + →', description: 'Navigate forward' },
    { key: 'Ctrl + Home', description: 'Go to dashboard' },
    { key: 'F1', description: 'Show this help dialog' },
    { key: 'Ctrl + ,', description: 'Open settings' },
    { key: 'Ctrl + S', description: 'Save current form or document' },
    { key: 'Ctrl + R', description: 'Refresh current view' },
    { key: 'Ctrl + K', description: 'Focus search bar' },
    { key: 'Ctrl + Shift + T', description: 'Toggle light/dark theme' },
    { key: 'Ctrl + B', description: 'Toggle sidebar' },
    { key: 'Ctrl + N', description: 'Open notifications' },
    { key: 'Mouse Back Button', description: 'Navigate back' },
    { key: 'Mouse Forward Button', description: 'Navigate forward' },
  ];

  const shortcutCategories = [
    {
      name: 'Navigation',
      shortcuts: shortcuts.filter(s => 
        ['Escape', 'Alt + ←', 'Alt + →', 'Ctrl + Home', 'Mouse Back Button', 'Mouse Forward Button'].includes(s.key)
      )
    },
    {
      name: 'Interface',
      shortcuts: shortcuts.filter(s => 
        ['Ctrl + B', 'Ctrl + Shift + T', 'Ctrl + K', 'Ctrl + N'].includes(s.key)
      )
    },
    {
      name: 'Actions',
      shortcuts: shortcuts.filter(s => 
        ['Ctrl + S', 'Ctrl + R', 'Ctrl + ,', 'F1'].includes(s.key)
      )
    }
  ];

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
              <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 dark:bg-blue-900 sm:mx-0 sm:h-10 sm:w-10">
                <i className="fas fa-keyboard text-blue-600 dark:text-blue-400"></i>
              </div>
              <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left">
                <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white" id="modal-headline">
                  Keyboard Shortcuts
                </h3>
                <div className="mt-2">
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                    Use these keyboard shortcuts to navigate and interact with the application more efficiently.
                  </p>
                  <div className="bg-yellow-50 dark:bg-yellow-900 p-3 rounded-md">
                    <p className="text-sm text-yellow-800 dark:text-yellow-200">
                      <i className="fas fa-exclamation-triangle mr-2"></i>
                      Some shortcuts may conflict with browser defaults. If a shortcut doesn't work, try using an alternative or enable "Override browser shortcuts" in settings.
                    </p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="mt-6 space-y-6">
              {shortcutCategories.map((category) => (
                <div key={category.name} className="space-y-3">
                  <h4 className="text-md font-medium text-gray-900 dark:text-white">{category.name}</h4>
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-md overflow-hidden">
                    <div className="divide-y divide-gray-200 dark:divide-gray-600">
                      {category.shortcuts.map((shortcut) => (
                        <div key={shortcut.key} className="flex justify-between p-3">
                          <div className="flex items-center">
                            <kbd className="px-2 py-1 text-xs font-semibold text-gray-800 bg-gray-100 border border-gray-200 rounded-md dark:bg-gray-600 dark:text-gray-100 dark:border-gray-500">
                              {shortcut.key}
                            </kbd>
                          </div>
                          <div className="text-sm text-gray-700 dark:text-gray-300">
                            {shortcut.description}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="bg-gray-50 dark:bg-gray-700 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
            <button 
              type="button" 
              className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm"
              onClick={onClose}
            >
              Got it
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default KeyboardShortcutsHelp;