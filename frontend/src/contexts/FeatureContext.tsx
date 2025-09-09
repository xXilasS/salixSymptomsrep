/**
 * Feature Context
 * Provides feature flag functionality throughout the application
 */
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { FEATURES } from '../config';

// Define the shape of our feature flags
interface FeatureFlags {
  aiInsightsEnabled: boolean;
  realTimeAnalytics: boolean;
  contextualCollaboration: boolean;
  adaptiveSOPSystem: boolean;
  regulatoryIntelligence: boolean;
  [key: string]: boolean;
}

// Define the context shape
interface FeatureContextType {
  features: FeatureFlags;
  isEnabled: (featureName: string) => boolean;
  enableFeature: (featureName: string) => void;
  disableFeature: (featureName: string) => void;
  toggleFeature: (featureName: string) => void;
}

// Create the context with default values
const FeatureContext = createContext<FeatureContextType>({
  features: {
    aiInsightsEnabled: false,
    realTimeAnalytics: false,
    contextualCollaboration: false,
    adaptiveSOPSystem: false,
    regulatoryIntelligence: false
  },
  isEnabled: () => false,
  enableFeature: () => {},
  disableFeature: () => {},
  toggleFeature: () => {}
});

// Provider component
interface FeatureProviderProps {
  children: ReactNode;
}

export const FeatureProvider: React.FC<FeatureProviderProps> = ({ children }) => {
  // Initialize state from config and localStorage
  const [features, setFeatures] = useState<FeatureFlags>(() => {
    // Try to get stored feature flags from localStorage
    const storedFeatures = localStorage.getItem('featureFlags');
    const parsedFeatures = storedFeatures ? JSON.parse(storedFeatures) : {};
    
    // Merge with default config
    return {
      aiInsightsEnabled: FEATURES.AI_INSIGHTS_ENABLED,
      realTimeAnalytics: FEATURES.REAL_TIME_ANALYTICS,
      contextualCollaboration: FEATURES.CONTEXTUAL_COLLABORATION,
      adaptiveSOPSystem: FEATURES.ADAPTIVE_SOP_SYSTEM,
      regulatoryIntelligence: FEATURES.REGULATORY_INTELLIGENCE,
      ...parsedFeatures
    };
  });

  // Save to localStorage when features change
  useEffect(() => {
    localStorage.setItem('featureFlags', JSON.stringify(features));
  }, [features]);

  // Check if a feature is enabled
  const isEnabled = (featureName: string): boolean => {
    return features[featureName] === true;
  };

  // Enable a feature
  const enableFeature = (featureName: string): void => {
    setFeatures(prev => ({
      ...prev,
      [featureName]: true
    }));
  };

  // Disable a feature
  const disableFeature = (featureName: string): void => {
    setFeatures(prev => ({
      ...prev,
      [featureName]: false
    }));
  };

  // Toggle a feature
  const toggleFeature = (featureName: string): void => {
    setFeatures(prev => ({
      ...prev,
      [featureName]: !prev[featureName]
    }));
  };

  // Context value
  const value = {
    features,
    isEnabled,
    enableFeature,
    disableFeature,
    toggleFeature
  };

  return (
    <FeatureContext.Provider value={value}>
      {children}
    </FeatureContext.Provider>
  );
};

// Custom hook for using the feature context
export const useFeatures = () => useContext(FeatureContext);

export default FeatureContext;