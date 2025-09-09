// Advanced Redux Store with RTK Query
// Enterprise-grade state management for scalable applications

import { configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import { sopApi } from './api/sopApi';
import { reportsApi } from './api/reportsApi';
import { authSlice } from './slices/authSlice';
import { uiSlice } from './slices/uiSlice';
import { notificationSlice } from './slices/notificationSlice';
import { cacheSlice } from './slices/cacheSlice';

// Advanced middleware for performance monitoring
const performanceMiddleware = (_store: any) => (next: any) => (action: any) => {
  const start = performance.now();
  const result = next(action);
  const end = performance.now();

  if (end - start > 16) { // Log slow actions (>16ms)
    console.warn(`Slow action detected: ${action.type} took ${(end - start).toFixed(2)}ms`);
  }

  return result;
};

// Advanced error handling middleware
const errorMiddleware = (store: any) => (next: any) => (action: any) => {
  try {
    return next(action);
  } catch (error) {
    console.error('Redux action error:', error);
    store.dispatch(notificationSlice.actions.addError({
      title: 'Redux Error',
      message: 'An unexpected error occurred'
    }));
    throw error;
  }
};

export const store = configureStore({
  reducer: {
    // API slices
    [sopApi.reducerPath]: sopApi.reducer,
    [reportsApi.reducerPath]: reportsApi.reducer,

    // Feature slices
    auth: authSlice.reducer,
    ui: uiSlice.reducer,
    notifications: notificationSlice.reducer,
    cache: cacheSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
        ignoredPaths: ['cache.timestamps'],
      },
    })
    .concat(sopApi.middleware)
    .concat(reportsApi.middleware)
    .concat(performanceMiddleware)
    .concat(errorMiddleware),

  devTools: typeof window !== 'undefined' && (window as any).__REDUX_DEVTOOLS_EXTENSION__ && {
    trace: true,
    traceLimit: 25,
    actionSanitizer: (action) => ({
      ...action,
      // Sanitize sensitive data in dev tools
      payload: (action as any).type.includes('auth') ? '[REDACTED]' : (action as any).payload
    }),
  },
});

// Enable listener behavior for RTK Query
setupListeners(store.dispatch);

// Advanced type definitions
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Performance monitoring - optimized for production
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  let lastStateSize = 0;
  let warningCount = 0;
  const MAX_WARNINGS = 3; // Limit warnings to prevent spam

  store.subscribe(() => {
    if (warningCount >= MAX_WARNINGS) return;

    const state = store.getState();
    const stateSize = JSON.stringify(state).length;

    // Only warn if state grows by more than 100% and is larger than 100KB
    if (stateSize > lastStateSize * 2 && stateSize > 100000) {
      console.warn('State size increased significantly:', {
        previous: (lastStateSize / 1024).toFixed(2) + 'KB',
        current: (stateSize / 1024).toFixed(2) + 'KB',
        increase: ((stateSize - lastStateSize) / lastStateSize * 100).toFixed(2) + '%'
      });
      warningCount++;

      if (warningCount >= MAX_WARNINGS) {
        console.info('State size monitoring disabled after', MAX_WARNINGS, 'warnings');
      }
    }

    lastStateSize = stateSize;
  });
}

export default store;
