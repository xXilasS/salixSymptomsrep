import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// Define the feature flags
interface FeatureFlags {
  aiCompliance: boolean;
  batchAnalysis: boolean;
  complianceTrends: boolean;
}

// Define the context shape
interface FeatureFlagContextType {
  features: FeatureFlags;
  isFeatureEnabled: (featureName: keyof FeatureFlags) => boolean;
  toggleFeature: (featureName: keyof FeatureFlags) => void;
}

// Create the context with default values
const FeatureFlagContext = createContext<FeatureFlagContextType>({
  features: {
    aiCompliance: true,
    batchAnalysis: false,
    complianceTrends: true
  },
  isFeatureEnabled: () => false,
  toggleFeature: () => {}
});

// Hook for using the feature flag context
export const useFeatureFlag = () => useContext(FeatureFlagContext);

// Provider component
interface FeatureFlagProviderProps {
  children: ReactNode;
}

export const FeatureFlagProvider: React.FC<FeatureFlagProviderProps> = ({ children }) => {
  // Initialize state from localStorage or defaults
  const [features, setFeatures] = useState<FeatureFlags>(() => {
    const savedFeatures = localStorage.getItem('featureFlags');
    return savedFeatures 
      ? JSON.parse(savedFeatures) 
      : {
          aiCompliance: true,
          batchAnalysis: false,
          complianceTrends: true
        };
  });

  // Save to localStorage when features change
  useEffect(() => {
    localStorage.setItem('featureFlags', JSON.stringify(features));
  }, [features]);

  // Check if a feature is enabled
  const isFeatureEnabled = (featureName: keyof FeatureFlags): boolean => {
    return features[featureName];
  };

  // Toggle a feature on/off
  const toggleFeature = (featureName: keyof FeatureFlags): void => {
    setFeatures(prev => ({
      ...prev,
      [featureName]: !prev[featureName]
    }));
  };

  return (
    <FeatureFlagContext.Provider value={{ features, isFeatureEnabled, toggleFeature }}>
      {children}
    </FeatureFlagContext.Provider>
  );
};

export default FeatureFlagProvider;