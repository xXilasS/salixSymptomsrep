import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
// Import original App component with working Dashboard
import App from './App.tsx'
import { FeatureProvider } from './contexts/FeatureContext'
import { FeatureFlagProvider } from './contexts/FeatureFlagContext'

// FORCE LOAD API SERVICE - ENSURE IT INITIALIZES v12.0
import './services/api';
import './store/api/sopApi';

// Create axios instance with default configuration
import axios from 'axios';

// REMOVE AXIOS DEFAULTS - LET API SERVICE HANDLE IT v9.0
// Environment and API configuration handled by centralized config

createRoot(document.getElementById('root')!).render(
  <FeatureProvider>
    <FeatureFlagProvider>
      <App />
    </FeatureFlagProvider>
  </FeatureProvider>
)
