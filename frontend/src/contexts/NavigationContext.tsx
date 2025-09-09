import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';

interface NavigationState {
  modalStack: string[];
  currentView: string;
  previousView: string | null;
  canGoBack: boolean;
  canGoForward: boolean;
}

interface NavigationContextType {
  navigationState: NavigationState;
  openModal: (modalId: string) => void;
  closeModal: (modalId?: string) => void;
  closeAllModals: () => void;
  navigateToView: (viewId: string) => void;
  goBack: () => void;
  goForward: () => void;
  getCurrentModal: () => string | null;
  isModalOpen: (modalId: string) => boolean;
}

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

interface NavigationProviderProps {
  children: ReactNode;
}

export const NavigationProvider: React.FC<NavigationProviderProps> = ({ children }) => {
  const [navigationState, setNavigationState] = useState<NavigationState>({
    modalStack: [],
    currentView: 'dashboard',
    previousView: null,
    canGoBack: false,
    canGoForward: false
  });

  const [viewHistory, setViewHistory] = useState<string[]>(['dashboard']);
  const [historyIndex, setHistoryIndex] = useState(0);

  const openModal = useCallback((modalId: string) => {
    setNavigationState(prev => ({
      ...prev,
      modalStack: [...prev.modalStack, modalId]
    }));
  }, []);

  const closeModal = useCallback((modalId?: string) => {
    setNavigationState(prev => {
      if (modalId) {
        // Close specific modal
        return {
          ...prev,
          modalStack: prev.modalStack.filter(id => id !== modalId)
        };
      } else {
        // Close top modal
        return {
          ...prev,
          modalStack: prev.modalStack.slice(0, -1)
        };
      }
    });
  }, []);

  const closeAllModals = useCallback(() => {
    setNavigationState(prev => ({
      ...prev,
      modalStack: []
    }));
  }, []);

  const navigateToView = useCallback((viewId: string) => {
    setViewHistory(prev => {
      const newHistory = prev.slice(0, historyIndex + 1);
      newHistory.push(viewId);
      setHistoryIndex(newHistory.length - 1);
      return newHistory;
    });

    setNavigationState(prev => ({
      ...prev,
      previousView: prev.currentView,
      currentView: viewId,
      canGoBack: true,
      canGoForward: false
    }));
  }, [historyIndex]);

  const goBack = useCallback(() => {
    // First try to close modals
    if (navigationState.modalStack.length > 0) {
      closeModal();
      return;
    }

    // Then navigate back in view history
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      const previousView = viewHistory[newIndex];

      setHistoryIndex(newIndex);
      setNavigationState(prev => ({
        ...prev,
        previousView: prev.currentView,
        currentView: previousView,
        canGoBack: newIndex > 0,
        canGoForward: true
      }));
    }
  }, [navigationState.modalStack, historyIndex, viewHistory, closeModal]);

  const goForward = useCallback(() => {
    if (historyIndex < viewHistory.length - 1) {
      const newIndex = historyIndex + 1;
      const nextView = viewHistory[newIndex];

      setHistoryIndex(newIndex);
      setNavigationState(prev => ({
        ...prev,
        previousView: prev.currentView,
        currentView: nextView,
        canGoBack: true,
        canGoForward: newIndex < viewHistory.length - 1
      }));
    }
  }, [historyIndex, viewHistory]);

  const getCurrentModal = useCallback(() => {
    return navigationState.modalStack.length > 0
      ? navigationState.modalStack[navigationState.modalStack.length - 1]
      : null;
  }, [navigationState.modalStack]);

  const isModalOpen = useCallback((modalId: string) => {
    return navigationState.modalStack.includes(modalId);
  }, [navigationState.modalStack]);

  const contextValue: NavigationContextType = {
    navigationState,
    openModal,
    closeModal,
    closeAllModals,
    navigateToView,
    goBack,
    goForward,
    getCurrentModal,
    isModalOpen
  };

  return (
    <NavigationContext.Provider value={contextValue}>
      {children}
    </NavigationContext.Provider>
  );
};

export const useNavigation = (): NavigationContextType => {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error('useNavigation must be used within a NavigationProvider');
  }
  return context;
};

export default NavigationContext;
