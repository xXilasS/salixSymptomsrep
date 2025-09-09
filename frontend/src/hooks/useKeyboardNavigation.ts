import { useEffect, useCallback } from 'react';

interface UseKeyboardNavigationProps {
  onEscape?: () => void;
  onBack?: () => void;
  onForward?: () => void;
  onHome?: () => void;
  onHelp?: () => void;
  onSettings?: () => void;
  onSave?: () => void;
  onRefresh?: () => void;
  onSearch?: () => void;
  onToggleTheme?: () => void;
  onToggleSidebar?: () => void;
  onNotifications?: () => void;
  enabled?: boolean;
  overrideBrowserShortcuts?: boolean;
}

export const useKeyboardNavigation = ({
  onEscape,
  onBack,
  onForward,
  onHome,
  onHelp,
  onSettings,
  onSave,
  onRefresh,
  onSearch,
  onToggleTheme,
  onToggleSidebar,
  onNotifications,
  enabled = true,
  overrideBrowserShortcuts = false
}: UseKeyboardNavigationProps) => {
  
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!enabled) return;

    // Don't trigger shortcuts when typing in input fields
    if (
      event.target instanceof HTMLInputElement || 
      event.target instanceof HTMLTextAreaElement ||
      (event.target instanceof HTMLElement && event.target.isContentEditable)
    ) {
      return;
    }
    
    // Check if the user is holding the meta key (Command on Mac, Windows key on Windows)
    // We should avoid intercepting these as they're often system-level shortcuts
    if (event.metaKey) {
      return;
    }
    
    // For browser-conflicting shortcuts, only proceed if overrideBrowserShortcuts is enabled
    const isBrowserConflictingShortcut = 
      (event.ctrlKey && ['n', 'r', 't', 'b', 'w', 'p', 'j', 'u', 'h', 'o'].includes(event.key)) ||
      (event.ctrlKey && event.shiftKey && ['t', 'n', 'j', 'i'].includes(event.key));
      
    if (isBrowserConflictingShortcut && !overrideBrowserShortcuts) {
      return;
    }

    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        onEscape?.();
        break;
      case 'ArrowLeft':
        if (event.altKey) {
          event.preventDefault();
          onBack?.();
        }
        break;
      case 'ArrowRight':
        if (event.altKey) {
          event.preventDefault();
          onForward?.();
        }
        break;
      case 'Home':
        if (event.ctrlKey) {
          event.preventDefault();
          onHome?.();
        }
        break;
      case 'F1':
        event.preventDefault();
        onHelp?.();
        break;
      case ',':
        if (event.ctrlKey) {
          event.preventDefault();
          onSettings?.();
        }
        break;
      case 's':
        if (event.ctrlKey) {
          event.preventDefault();
          onSave?.();
        }
        break;
      case 'r':
        if (event.ctrlKey) {
          // Ctrl+R refreshes the page in most browsers
          event.preventDefault();
          event.stopPropagation();
          onRefresh?.();
          return false;
        }
        break;
      case 'k':
        if (event.ctrlKey) {
          event.preventDefault();
          onSearch?.();
        }
        break;
      case 't':
        if (event.ctrlKey && event.shiftKey) {
          // Ctrl+Shift+T reopens closed tabs in most browsers
          event.preventDefault();
          event.stopPropagation();
          onToggleTheme?.();
          return false;
        }
        break;
      case 'b':
        if (event.ctrlKey) {
          // Ctrl+B opens bookmarks in some browsers
          event.preventDefault();
          event.stopPropagation();
          onToggleSidebar?.();
          return false;
        }
        break;
      case 'n':
        if (event.ctrlKey) {
          // Ctrl+N opens a new window in most browsers
          // We need to make sure to prevent this default behavior
          event.preventDefault();
          event.stopPropagation(); // Extra measure to stop propagation
          onNotifications?.();
          return false; // Try to prevent default in older browsers
        }
        break;
      default:
        break;
    }
  }, [
    onEscape, 
    onBack, 
    onForward, 
    onHome, 
    onHelp, 
    onSettings, 
    onSave, 
    onRefresh, 
    onSearch, 
    onToggleTheme, 
    onToggleSidebar, 
    onNotifications, 
    enabled,
    overrideBrowserShortcuts
  ]);

  const handleMouseButton = useCallback((event: MouseEvent) => {
    if (!enabled) return;

    // Mouse button 3 = back button, 4 = forward button
    switch (event.button) {
      case 3:
        event.preventDefault();
        onBack?.();
        break;
      case 4:
        event.preventDefault();
        onForward?.();
        break;
      default:
        break;
    }
  }, [onBack, onForward, enabled]);

  const handlePopState = useCallback((event: PopStateEvent) => {
    if (!enabled) return;
    
    // Handle browser back/forward navigation
    const direction = event.state?.direction;
    if (direction === 'back') {
      onBack?.();
    } else if (direction === 'forward') {
      onForward?.();
    }
  }, [onBack, onForward, enabled]);

  useEffect(() => {
    if (!enabled) return;

    // Add event listeners
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleMouseButton);
    window.addEventListener('popstate', handlePopState);

    // Cleanup
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleMouseButton);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [handleKeyDown, handleMouseButton, handlePopState, enabled]);

  // Helper function to push state for navigation
  const pushNavigationState = useCallback((state: any, title: string, url?: string) => {
    window.history.pushState({ ...state, direction: 'forward' }, title, url);
  }, []);

  // Helper function to go back
  const navigateBack = useCallback(() => {
    window.history.back();
  }, []);

  // Helper function to go forward
  const navigateForward = useCallback(() => {
    window.history.forward();
  }, []);

  return {
    pushNavigationState,
    navigateBack,
    navigateForward
  };
};

export default useKeyboardNavigation;
