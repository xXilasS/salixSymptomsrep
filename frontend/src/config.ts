/**
 * Application Configuration
 * Central place for configuration values
 */

// API URL - automatically detects environment
export const API_URL = process.env.NODE_ENV === 'production'
  ? 'https://salix-sop-system-production-c0b2.up.railway.app/api'
  : 'http://localhost:3000/api';

// Feature flags
export const FEATURES = {
  AI_INSIGHTS_ENABLED: true,
  REAL_TIME_ANALYTICS: true,
  CONTEXTUAL_COLLABORATION: false,
  ADAPTIVE_SOP_SYSTEM: false,
  REGULATORY_INTELLIGENCE: false
};

// Application version
export const APP_VERSION = '1.1.0';

// Default pagination settings
export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 100
};

// Date format settings
export const DATE_FORMAT = {
  DISPLAY: 'MMM D, YYYY',
  FORM: 'YYYY-MM-DD',
  API: 'YYYY-MM-DD'
};

// Authentication settings
export const AUTH = {
  TOKEN_EXPIRY: 15 * 60 * 1000, // 15 minutes in milliseconds
  REFRESH_TOKEN_EXPIRY: 7 * 24 * 60 * 60 * 1000 // 7 days in milliseconds
};

// Export default config object
export default {
  API_URL,
  FEATURES,
  APP_VERSION,
  PAGINATION,
  DATE_FORMAT,
  AUTH
};