// Advanced UI State Management
// Features: Modal management, loading states, theme, responsive design

import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface Modal {
  id: string;
  type: string;
  props?: any;
  zIndex: number;
}

interface LoadingState {
  [key: string]: boolean;
}

interface UIState {
  // Modal management
  modals: Modal[];
  modalCounter: number;

  // Loading states
  loading: LoadingState;
  globalLoading: boolean;

  // Layout
  sidebarCollapsed: boolean;
  sidebarWidth: number;
  headerHeight: number;

  // Theme and appearance
  theme: 'light' | 'dark' | 'auto';
  colorScheme: 'blue' | 'green' | 'purple' | 'red';
  fontSize: 'small' | 'medium' | 'large';

  // Responsive design
  isMobile: boolean;
  isTablet: boolean;
  screenWidth: number;
  screenHeight: number;

  // User preferences
  preferences: {
    animations: boolean;
    soundEffects: boolean;
    notifications: boolean;
    autoSave: boolean;
    compactMode: boolean;
  };

  // Page-specific UI state
  currentPage: string;
  pageHistory: string[];
  breadcrumbs: Array<{ label: string; path: string }>;

  // Search and filters
  searchQuery: string;
  activeFilters: Record<string, any>;

  // Data grid states
  gridStates: Record<string, {
    sortColumn?: string;
    sortDirection?: 'asc' | 'desc';
    pageSize: number;
    currentPage: number;
    selectedRows: string[];
    columnWidths: Record<string, number>;
    hiddenColumns: string[];
  }>;
}

const initialState: UIState = {
  modals: [],
  modalCounter: 0,
  loading: {},
  globalLoading: false,
  sidebarCollapsed: false,
  sidebarWidth: 256,
  headerHeight: 64,
  theme: 'light',
  colorScheme: 'blue',
  fontSize: 'medium',
  isMobile: false,
  isTablet: false,
  screenWidth: window.innerWidth,
  screenHeight: window.innerHeight,
  preferences: {
    animations: true,
    soundEffects: false,
    notifications: true,
    autoSave: true,
    compactMode: false,
  },
  currentPage: 'dashboard',
  pageHistory: ['dashboard'],
  breadcrumbs: [{ label: 'Dashboard', path: '/dashboard' }],
  searchQuery: '',
  activeFilters: {},
  gridStates: {},
};

export const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    // Modal management
    openModal: (state, action: PayloadAction<{ type: string; props?: any }>) => {
      const modal: Modal = {
        id: `modal-${state.modalCounter++}`,
        type: action.payload.type,
        props: action.payload.props,
        zIndex: 1000 + state.modals.length,
      };
      state.modals.push(modal);
    },

    closeModal: (state, action: PayloadAction<string | undefined>) => {
      if (action.payload) {
        // Close specific modal by ID
        state.modals = state.modals.filter(modal => modal.id !== action.payload);
      } else {
        // Close top modal
        state.modals.pop();
      }
    },

    closeAllModals: (state) => {
      state.modals = [];
    },

    // Loading states
    setLoading: (state, action: PayloadAction<{ key: string; loading: boolean }>) => {
      state.loading[action.payload.key] = action.payload.loading;
    },

    setGlobalLoading: (state, action: PayloadAction<boolean>) => {
      state.globalLoading = action.payload;
    },

    clearAllLoading: (state) => {
      state.loading = {};
      state.globalLoading = false;
    },

    // Layout
    toggleSidebar: (state) => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },

    setSidebarCollapsed: (state, action: PayloadAction<boolean>) => {
      state.sidebarCollapsed = action.payload;
    },

    setSidebarWidth: (state, action: PayloadAction<number>) => {
      state.sidebarWidth = action.payload;
    },

    // Theme and appearance
    setTheme: (state, action: PayloadAction<'light' | 'dark' | 'auto'>) => {
      state.theme = action.payload;
      localStorage.setItem('theme', action.payload);
    },

    setColorScheme: (state, action: PayloadAction<'blue' | 'green' | 'purple' | 'red'>) => {
      state.colorScheme = action.payload;
      localStorage.setItem('colorScheme', action.payload);
    },

    setFontSize: (state, action: PayloadAction<'small' | 'medium' | 'large'>) => {
      state.fontSize = action.payload;
      localStorage.setItem('fontSize', action.payload);
    },

    // Responsive design
    updateScreenSize: (state, action: PayloadAction<{ width: number; height: number }>) => {
      state.screenWidth = action.payload.width;
      state.screenHeight = action.payload.height;
      state.isMobile = action.payload.width < 768;
      state.isTablet = action.payload.width >= 768 && action.payload.width < 1024;
    },

    // User preferences
    updatePreferences: (state, action: PayloadAction<Partial<UIState['preferences']>>) => {
      state.preferences = { ...state.preferences, ...action.payload };
      localStorage.setItem('uiPreferences', JSON.stringify(state.preferences));
    },

    // Navigation
    setCurrentPage: (state, action: PayloadAction<string>) => {
      if (state.currentPage !== action.payload) {
        state.pageHistory.push(action.payload);
        // Keep only last 10 pages in history
        if (state.pageHistory.length > 10) {
          state.pageHistory = state.pageHistory.slice(-10);
        }
      }
      state.currentPage = action.payload;
    },

    setBreadcrumbs: (state, action: PayloadAction<Array<{ label: string; path: string }>>) => {
      state.breadcrumbs = action.payload;
    },

    goBack: (state) => {
      if (state.pageHistory.length > 1) {
        state.pageHistory.pop(); // Remove current page
        const previousPage = state.pageHistory[state.pageHistory.length - 1];
        state.currentPage = previousPage;
      }
    },

    // Search and filters
    setSearchQuery: (state, action: PayloadAction<string>) => {
      state.searchQuery = action.payload;
    },

    setActiveFilters: (state, action: PayloadAction<Record<string, any>>) => {
      state.activeFilters = action.payload;
    },

    addFilter: (state, action: PayloadAction<{ key: string; value: any }>) => {
      state.activeFilters[action.payload.key] = action.payload.value;
    },

    removeFilter: (state, action: PayloadAction<string>) => {
      delete state.activeFilters[action.payload];
    },

    clearFilters: (state) => {
      state.activeFilters = {};
    },

    // Data grid states
    setGridState: (state, action: PayloadAction<{
      gridId: string;
      gridState: Partial<UIState['gridStates'][string]>
    }>) => {
      const { gridId, gridState } = action.payload;
      state.gridStates[gridId] = {
        ...state.gridStates[gridId],
        ...gridState,
      };
    },

    resetGridState: (state, action: PayloadAction<string>) => {
      delete state.gridStates[action.payload];
    },

    // Initialize from localStorage
    initializeUI: (state) => {
      try {
        const theme = localStorage.getItem('theme') as 'light' | 'dark' | 'auto';
        const colorScheme = localStorage.getItem('colorScheme') as 'blue' | 'green' | 'purple' | 'red';
        const fontSize = localStorage.getItem('fontSize') as 'small' | 'medium' | 'large';
        const preferences = localStorage.getItem('uiPreferences');

        if (theme) state.theme = theme;
        if (colorScheme) state.colorScheme = colorScheme;
        if (fontSize) state.fontSize = fontSize;
        if (preferences) {
          state.preferences = { ...state.preferences, ...JSON.parse(preferences) };
        }
      } catch (error) {
        console.warn('Failed to load UI preferences:', error);
      }
    },
  },
});

export const {
  openModal,
  closeModal,
  closeAllModals,
  setLoading,
  setGlobalLoading,
  clearAllLoading,
  toggleSidebar,
  setSidebarCollapsed,
  setSidebarWidth,
  setTheme,
  setColorScheme,
  setFontSize,
  updateScreenSize,
  updatePreferences,
  setCurrentPage,
  setBreadcrumbs,
  goBack,
  setSearchQuery,
  setActiveFilters,
  addFilter,
  removeFilter,
  clearFilters,
  setGridState,
  resetGridState,
  initializeUI,
} = uiSlice.actions;

// Advanced selectors
export const selectUI = (state: { ui: UIState }) => state.ui;
export const selectModals = (state: { ui: UIState }) => state.ui.modals;
export const selectTopModal = (state: { ui: UIState }) =>
  state.ui.modals[state.ui.modals.length - 1];
export const selectIsLoading = (key: string) => (state: { ui: UIState }) =>
  state.ui.loading[key] || false;
export const selectTheme = (state: { ui: UIState }) => state.ui.theme;
export const selectIsMobile = (state: { ui: UIState }) => state.ui.isMobile;
export const selectGridState = (gridId: string) => (state: { ui: UIState }) =>
  state.ui.gridStates[gridId] || {
    pageSize: 25,
    currentPage: 1,
    selectedRows: [],
    columnWidths: {},
    hiddenColumns: [],
  };

export default uiSlice.reducer;
