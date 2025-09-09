/**
 * Lazy-loaded Components for Route-based Code Splitting
 * Implements dynamic imports to reduce initial bundle size
 */

import React, { Suspense, ComponentType } from 'react';
import { motion } from 'framer-motion';

// Loading component with animation
const LoadingSpinner: React.FC = () => (
  <div className="flex items-center justify-center min-h-[400px]">
    <motion.div
      className="flex flex-col items-center space-y-4"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div className="relative">
        <div className="w-12 h-12 border-4 border-gray-200 rounded-full"></div>
        <div className="absolute top-0 left-0 w-12 h-12 border-4 border-teal-500 rounded-full animate-spin border-t-transparent"></div>
      </div>
      <p className="text-gray-600 text-sm font-medium">Loading...</p>
    </motion.div>
  </div>
);

// Error boundary for lazy components
interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class LazyComponentErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ComponentType<{ error?: Error }> },
  ErrorBoundaryState
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Lazy component loading error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      const FallbackComponent = this.props.fallback || DefaultErrorFallback;
      return <FallbackComponent error={this.state.error} />;
    }

    return this.props.children;
  }
}

// Default error fallback component
const DefaultErrorFallback: React.FC<{ error?: Error }> = ({ error }) => (
  <div className="flex items-center justify-center min-h-[400px]">
    <motion.div
      className="text-center p-8 bg-red-50 rounded-lg border border-red-200"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="text-red-500 text-4xl mb-4">
        <i className="fas fa-exclamation-triangle"></i>
      </div>
      <h3 className="text-lg font-semibold text-red-800 mb-2">
        Failed to Load Component
      </h3>
      <p className="text-red-600 text-sm mb-4">
        {error?.message || 'An unexpected error occurred while loading this page.'}
      </p>
      <button
        onClick={() => window.location.reload()}
        className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
      >
        Reload Page
      </button>
    </motion.div>
  </div>
);

// Higher-order component for lazy loading with error boundary
export const withLazyLoading = <P extends object>(
  importFunc: () => Promise<{ default: ComponentType<P> }>,
  fallback?: React.ComponentType<{ error?: Error }>
) => {
  const LazyComponent = React.lazy(importFunc);

  return React.forwardRef<any, P>((props, ref) => (
    <LazyComponentErrorBoundary fallback={fallback}>
      <Suspense fallback={<LoadingSpinner />}>
        <LazyComponent {...props} ref={ref} />
      </Suspense>
    </LazyComponentErrorBoundary>
  ));
};

// Lazy-loaded route components with dynamic imports
export const LazyDashboard = withLazyLoading(
  () => import('../components/Dashboard'),
  ({ error }) => (
    <div className="p-8 text-center">
      <h2 className="text-xl font-semibold text-gray-800 mb-2">Dashboard Unavailable</h2>
      <p className="text-gray-600">Unable to load dashboard. Please try refreshing the page.</p>
    </div>
  )
);

export const LazySOPForms = withLazyLoading(
  () => import('../components/SOPForms'),
  ({ error }) => (
    <div className="p-8 text-center">
      <h2 className="text-xl font-semibold text-gray-800 mb-2">SOP Forms Unavailable</h2>
      <p className="text-gray-600">Unable to load SOP forms. Please try refreshing the page.</p>
    </div>
  )
);

export const LazySubmissions = withLazyLoading(
  () => import('../components/Submissions'),
  ({ error }) => (
    <div className="p-8 text-center">
      <h2 className="text-xl font-semibold text-gray-800 mb-2">Submissions Unavailable</h2>
      <p className="text-gray-600">Unable to load submissions. Please try refreshing the page.</p>
    </div>
  )
);

export const LazyApprovals = withLazyLoading(
  () => import('../components/Approvals'),
  ({ error }) => (
    <div className="p-8 text-center">
      <h2 className="text-xl font-semibold text-gray-800 mb-2">Approvals Unavailable</h2>
      <p className="text-gray-600">Unable to load approvals. Please try refreshing the page.</p>
    </div>
  )
);

export const LazyRevisions = withLazyLoading(
  () => import('../components/Revisions'),
  ({ error }) => (
    <div className="p-8 text-center">
      <h2 className="text-xl font-semibold text-gray-800 mb-2">Revisions Unavailable</h2>
      <p className="text-gray-600">Unable to load revisions. Please try refreshing the page.</p>
    </div>
  )
);

export const LazySOPCorrectionManager = withLazyLoading(
  () => import('../components/SOPCorrectionManager'),
  ({ error }) => (
    <div className="p-8 text-center">
      <h2 className="text-xl font-semibold text-gray-800 mb-2">Corrections Unavailable</h2>
      <p className="text-gray-600">Unable to load corrections. Please try refreshing the page.</p>
    </div>
  )
);

export const LazyReports = withLazyLoading(
  () => import('../components/Reports'),
  ({ error }) => (
    <div className="p-8 text-center">
      <h2 className="text-xl font-semibold text-gray-800 mb-2">Reports Unavailable</h2>
      <p className="text-gray-600">Unable to load reports. Please try refreshing the page.</p>
    </div>
  )
);

export const LazyAdminPanel = withLazyLoading(
  () => import('../components/AdminPanel'),
  ({ error }) => (
    <div className="p-8 text-center">
      <h2 className="text-xl font-semibold text-gray-800 mb-2">Admin Panel Unavailable</h2>
      <p className="text-gray-600">Unable to load admin panel. Please try refreshing the page.</p>
    </div>
  )
);

export const LazySecuritySettings = withLazyLoading(
  () => import('../pages/SecuritySettings'),
  ({ error }) => (
    <div className="p-8 text-center">
      <h2 className="text-xl font-semibold text-gray-800 mb-2">Security Settings Unavailable</h2>
      <p className="text-gray-600">Unable to load security settings. Please try refreshing the page.</p>
    </div>
  )
);

// Preload functions for better UX
export const preloadComponents = {
  dashboard: () => import('../components/Dashboard'),
  sopForms: () => import('../components/SOPForms'),
  submissions: () => import('../components/Submissions'),
  approvals: () => import('../components/Approvals'),
  revisions: () => import('../components/Revisions'),
  corrections: () => import('../components/SOPCorrectionManager'),
  reports: () => import('../components/Reports'),
  admin: () => import('../components/AdminPanel'),
  security: () => import('../pages/SecuritySettings'),
};

// Preload critical components on app initialization
export const preloadCriticalComponents = () => {
  // Preload dashboard and forms as they're most commonly used
  preloadComponents.dashboard();
  preloadComponents.sopForms();
};

// Preload component based on user interaction (hover, focus, etc.)
export const preloadComponent = (componentName: keyof typeof preloadComponents) => {
  if (preloadComponents[componentName]) {
    preloadComponents[componentName]();
  }
};

export default {
  LazyDashboard,
  LazySOPForms,
  LazySubmissions,
  LazyApprovals,
  LazyRevisions,
  LazySOPCorrectionManager,
  LazyReports,
  LazyAdminPanel,
  LazySecuritySettings,
  preloadComponent,
  preloadCriticalComponents,
};
