// Advanced Authentication Slice
// Features: Token refresh, role-based permissions, session management

import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  department?: string;
  permissions: string[];
  lastLogin?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  sessionExpiry: number | null;
  loginAttempts: number;
  isLocked: boolean;
  lockExpiry: number | null;
}

const initialState: AuthState = {
  user: null,
  token: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  sessionExpiry: null,
  loginAttempts: 0,
  isLocked: false,
  lockExpiry: null,
};

// HARDCODED Railway API URL - FIX AUTH SLICE v11.0
const HARDCODED_AUTH_SLICE_API_URL = 'https://salix-sop-system-production-c0b2.up.railway.app/api';

// Advanced async thunks
export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async (credentials: { email: string; password: string }, { rejectWithValue }) => {
    try {
      const apiUrl = import.meta.env.PROD ? HARDCODED_AUTH_SLICE_API_URL : '/api';
      console.log('🔧 AuthSlice loginUser apiUrl:', apiUrl);
      const response = await fetch(`${apiUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      });

      if (!response.ok) {
        const error = await response.json();
        return rejectWithValue(error.message || 'Login failed');
      }

      const data = await response.json();

      // Store tokens securely
      localStorage.setItem('token', data.token);
      localStorage.setItem('refreshToken', data.refreshToken);
      localStorage.setItem('user', JSON.stringify(data.user));

      return {
        user: data.user,
        token: data.token,
        refreshToken: data.refreshToken,
        sessionExpiry: Date.now() + (data.expiresIn * 1000),
      };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Network error');
    }
  }
);

export const refreshToken = createAsyncThunk(
  'auth/refreshToken',
  async (_, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { auth: AuthState };
      const refreshToken = state.auth.refreshToken;

      if (!refreshToken) {
        return rejectWithValue('No refresh token available');
      }

      const apiUrl = import.meta.env.PROD ? HARDCODED_AUTH_SLICE_API_URL : '/api';
      const response = await fetch(`${apiUrl}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${refreshToken}`,
        },
      });

      if (!response.ok) {
        return rejectWithValue('Token refresh failed');
      }

      const data = await response.json();

      localStorage.setItem('token', data.token);

      return {
        token: data.token,
        sessionExpiry: Date.now() + (data.expiresIn * 1000),
      };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Token refresh failed');
    }
  }
);

export const logoutUser = createAsyncThunk(
  'auth/logoutUser',
  async (_, { getState }) => {
    try {
      const state = getState() as { auth: AuthState };
      const token = state.auth.token;

      if (token) {
        // Notify server of logout
        const apiUrl = import.meta.env.PROD ? HARDCODED_AUTH_SLICE_API_URL : '/api';
        await fetch(`${apiUrl}/auth/logout`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
        });
      }
    } catch (error) {
      console.warn('Logout notification failed:', error);
    } finally {
      // Clear local storage regardless of server response
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
    }
  }
);

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    // Clear error state
    clearError: (state) => {
      state.error = null;
    },

    // Update user profile
    updateUserProfile: (state, action: PayloadAction<Partial<User>>) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
        localStorage.setItem('user', JSON.stringify(state.user));
      }
    },

    // Check session validity
    checkSession: (state) => {
      const now = Date.now();

      if (state.sessionExpiry && now > state.sessionExpiry) {
        // Session expired
        state.isAuthenticated = false;
        state.user = null;
        state.token = null;
        state.sessionExpiry = null;
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
      }
    },

    // Reset login attempts
    resetLoginAttempts: (state) => {
      state.loginAttempts = 0;
      state.isLocked = false;
      state.lockExpiry = null;
    },

    // Initialize from localStorage
    initializeAuth: (state) => {
      const token = localStorage.getItem('token');
      const userData = localStorage.getItem('user');
      const refreshToken = localStorage.getItem('refreshToken');

      if (token && userData) {
        try {
          const user = JSON.parse(userData);
          state.user = user;
          state.token = token;
          state.refreshToken = refreshToken;
          state.isAuthenticated = true;
        } catch (error) {
          // Clear corrupted data
          localStorage.removeItem('token');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('user');
        }
      }
    },

    // Permission checking
    checkPermission: (state, action: PayloadAction<string>) => {
      // This doesn't modify state, but can be used for permission checks
      if (state.user?.permissions.includes(action.payload)) {
        // Permission exists
      }
    },
  },
  extraReducers: (builder) => {
    // Login cases
    builder
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.refreshToken = action.payload.refreshToken;
        state.sessionExpiry = action.payload.sessionExpiry;
        state.isAuthenticated = true;
        state.loginAttempts = 0;
        state.isLocked = false;
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
        state.loginAttempts += 1;

        // Lock account after 5 failed attempts
        if (state.loginAttempts >= 5) {
          state.isLocked = true;
          state.lockExpiry = Date.now() + (15 * 60 * 1000); // 15 minutes
        }
      })

    // Token refresh cases
    builder
      .addCase(refreshToken.fulfilled, (state, action) => {
        state.token = action.payload.token;
        state.sessionExpiry = action.payload.sessionExpiry;
      })
      .addCase(refreshToken.rejected, (state) => {
        // Force logout on refresh failure
        state.isAuthenticated = false;
        state.user = null;
        state.token = null;
        state.refreshToken = null;
        state.sessionExpiry = null;
      })

    // Logout cases
    builder
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.refreshToken = null;
        state.isAuthenticated = false;
        state.sessionExpiry = null;
        state.error = null;
      });
  },
});

export const {
  clearError,
  updateUserProfile,
  checkSession,
  resetLoginAttempts,
  initializeAuth,
  checkPermission,
} = authSlice.actions;

// Advanced selectors
export const selectAuth = (state: { auth: AuthState }) => state.auth;
export const selectUser = (state: { auth: AuthState }) => state.auth.user;
export const selectIsAuthenticated = (state: { auth: AuthState }) => state.auth.isAuthenticated;
export const selectUserPermissions = (state: { auth: AuthState }) => state.auth.user?.permissions || [];
export const selectIsSessionValid = (state: { auth: AuthState }) => {
  const { sessionExpiry } = state.auth;
  return sessionExpiry ? Date.now() < sessionExpiry : false;
};

export default authSlice.reducer;
