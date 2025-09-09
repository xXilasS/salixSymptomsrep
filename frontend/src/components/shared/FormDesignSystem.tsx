/**
 * SOP Form Design System
 * Shared components and utilities for consistent form styling across all SOP forms
 */

import React from 'react';

// Color themes for different form types
export const FORM_THEMES = {
  'pest-control-log': {
    primary: 'emerald',
    gradient: 'from-emerald-600 to-teal-700',
    ring: 'ring-emerald-500',
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    button: 'bg-emerald-600 hover:bg-emerald-700'
  },
  'sop-check-1-species-verification': {
    primary: 'blue',
    gradient: 'from-blue-600 to-blue-800',
    ring: 'ring-blue-500',
    bg: 'bg-blue-100',
    text: 'text-blue-800',
    button: 'bg-blue-600 hover:bg-blue-700'
  },
  'heat-pack-temperature-log': {
    primary: 'red',
    gradient: 'from-red-600 to-red-800',
    ring: 'ring-red-500',
    bg: 'bg-red-100',
    text: 'text-red-800',
    button: 'bg-red-600 hover:bg-red-700'
  },
  'cooler-temperature-monitoring': {
    primary: 'cyan',
    gradient: 'from-cyan-600 to-blue-700',
    ring: 'ring-cyan-500',
    bg: 'bg-cyan-50',
    text: 'text-cyan-800',
    button: 'bg-cyan-600 hover:bg-cyan-700'
  },
  'product-receiving-temperature-log': {
    primary: 'lime',
    gradient: 'from-lime-600 to-green-700',
    ring: 'ring-lime-500',
    bg: 'bg-lime-50',
    text: 'text-lime-800',
    button: 'bg-lime-600 hover:bg-lime-700'
  },
  'weight-formulation-record-log': {
    primary: 'violet',
    gradient: 'from-violet-600 to-purple-700',
    ring: 'ring-violet-500',
    bg: 'bg-violet-50',
    text: 'text-violet-800',
    button: 'bg-violet-600 hover:bg-violet-700'
  },
  'haccp-process-verification-log': {
    primary: 'amber',
    gradient: 'from-amber-500 to-orange-600',
    ring: 'ring-amber-500',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    button: 'bg-amber-600 hover:bg-amber-700'
  },
  'haccp-fully-cooked-nss': {
    primary: 'teal',
    gradient: 'from-teal-600 to-cyan-800',
    ring: 'ring-teal-500',
    bg: 'bg-teal-100',
    text: 'text-teal-800',
    button: 'bg-teal-600 hover:bg-teal-700'
  },
  'haccp-heat-treated-nfc': {
    primary: 'indigo',
    gradient: 'from-indigo-600 to-purple-800',
    ring: 'ring-indigo-500',
    bg: 'bg-indigo-100',
    text: 'text-indigo-800',
    button: 'bg-indigo-600 hover:bg-indigo-700'
  }
} as const;

// Form icons for different types
export const FORM_ICONS = {
  'sop-check-1-species-verification': 'fas fa-check-circle',
  'heat-pack-temperature-log': 'fas fa-thermometer-half',
  'cooler-temperature-monitoring': 'fas fa-snowflake',
  'product-receiving-temperature-log': 'fas fa-truck-loading',
  'weight-formulation-record-log': 'fas fa-weight',
  'haccp-process-verification-log': 'fas fa-shield-alt',
  'haccp-fully-cooked-nss': 'fas fa-fire',
  'haccp-heat-treated-nfc': 'fas fa-temperature-high'
} as const;

// Form titles and descriptions
export const FORM_METADATA = {
  'sop-check-1-species-verification': {
    title: 'SOP Check 1 - Species Verification',
    description: 'Critical control point verification for species and age requirements'
  },
  'heat-pack-temperature-log': {
    title: 'Heat Pack Temperature Log',
    description: 'Temperature monitoring for heat treatment and packaging processes'
  },
  'cooler-temperature-monitoring': {
    title: 'Cooler Temperature Monitoring',
    description: 'Continuous temperature monitoring for refrigeration systems'
  },
  'product-receiving-temperature-log': {
    title: 'Product Receiving Temperature Log',
    description: 'CCP-1B: Temperature verification for incoming products'
  },
  'weight-formulation-record-log': {
    title: 'Weight Formulation Record Log',
    description: 'Batch weight tracking and formulation verification'
  },
  'haccp-process-verification-log': {
    title: 'HACCP Process Verification',
    description: 'Critical Control Point Monitoring and Verification'
  },
  'haccp-fully-cooked-nss': {
    title: 'HACCP Fully Cooked NSS',
    description: 'Ready-To-Eat Fully Cooked Not Shelf Stable Product Classification'
  },
  'haccp-heat-treated-nfc': {
    title: 'HACCP Heat Treated NFC',
    description: 'Heat Treated Not Fully Cooked Product Classification'
  }
} as const;

// Shared component interfaces
interface FormHeaderProps {
  formType: keyof typeof FORM_THEMES;
  children?: React.ReactNode;
}

interface StyledInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  formType: keyof typeof FORM_THEMES;
  error?: string;
  label?: string;
  required?: boolean;
}

interface StyledSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  formType: keyof typeof FORM_THEMES;
  error?: string;
  label?: string;
  required?: boolean;
  children: React.ReactNode;
}

interface FormWrapperProps {
  formType: keyof typeof FORM_THEMES;
  children: React.ReactNode;
  className?: string;
}

interface ActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  formType: keyof typeof FORM_THEMES;
  variant?: 'primary' | 'secondary' | 'success' | 'danger';
  icon?: string;
  children: React.ReactNode;
}

// Form Header Component
export const FormHeader: React.FC<FormHeaderProps> = ({ formType, children }) => {
  const theme = FORM_THEMES[formType];
  const icon = FORM_ICONS[formType];
  const metadata = FORM_METADATA[formType];

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden">
      <div className={`bg-gradient-to-r ${theme.gradient} px-6 py-4`}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">{metadata.title}</h2>
            <p className="text-white/90 text-sm mt-1">{metadata.description}</p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
            <i className={`${icon} text-3xl text-white`}></i>
          </div>
        </div>
      </div>
      {children && (
        <div className="p-6 space-y-6">
          {children}
        </div>
      )}
    </div>
  );
};

// Styled Input Component
export const StyledInput = React.forwardRef<HTMLInputElement, StyledInputProps>(({
  formType,
  error,
  label,
  required,
  className = '',
  ...props
}, ref) => {
  const theme = FORM_THEMES[formType];

  return (
    <div>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <input
        ref={ref}
        className={`w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:${theme.ring} ${className}`}
        {...props}
      />
      {error && (
        <p className="text-red-600 text-sm mt-1">{error}</p>
      )}
    </div>
  );
});

StyledInput.displayName = 'StyledInput';

// Styled Select Component
export const StyledSelect: React.FC<StyledSelectProps> = ({ 
  formType, 
  error, 
  label, 
  required, 
  className = '', 
  children,
  ...props 
}) => {
  const theme = FORM_THEMES[formType];
  
  return (
    <div>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <select
        className={`w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:${theme.ring} ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p className="text-red-600 text-sm mt-1">{error}</p>
      )}
    </div>
  );
};

// Form Wrapper Component
export const FormWrapper: React.FC<FormWrapperProps> = ({ formType, children, className = '' }) => {
  return (
    <div className={`space-y-6 ${className}`}>
      {children}
    </div>
  );
};

// Action Button Component
export const ActionButton: React.FC<ActionButtonProps> = ({ 
  formType, 
  variant = 'primary', 
  icon, 
  children, 
  className = '', 
  ...props 
}) => {
  const theme = FORM_THEMES[formType];
  
  const getVariantClasses = () => {
    switch (variant) {
      case 'primary':
        return `${theme.button} text-white`;
      case 'secondary':
        return 'bg-gray-600 hover:bg-gray-700 text-white';
      case 'success':
        return 'bg-green-600 hover:bg-green-700 text-white';
      case 'danger':
        return 'bg-red-600 hover:bg-red-700 text-white';
      default:
        return `${theme.button} text-white`;
    }
  };

  return (
    <button
      className={`flex items-center px-4 py-2 rounded-md transition-colors duration-200 ${getVariantClasses()} ${className}`}
      {...props}
    >
      {icon && <i className={`${icon} mr-2`}></i>}
      {children}
    </button>
  );
};

// Entry Counter Badge
export const EntryCounter: React.FC<{ formType: keyof typeof FORM_THEMES; count: number }> = ({ 
  formType, 
  count 
}) => {
  const theme = FORM_THEMES[formType];
  
  return (
    <span className={`px-3 py-1 ${theme.bg} ${theme.text} rounded-full text-sm font-medium`}>
      {count} {count === 1 ? 'Entry' : 'Entries'}
    </span>
  );
};

// Section Card Component
export const SectionCard: React.FC<{ 
  title: string; 
  children: React.ReactNode; 
  className?: string;
}> = ({ title, children, className = '' }) => {
  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-6 ${className}`}>
      <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
      {children}
    </div>
  );
};

// Table styles for consistent data tables
export const TABLE_CLASSES = {
  container: 'overflow-x-auto',
  table: 'min-w-full border border-gray-300',
  thead: 'bg-gray-50',
  th: 'px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-r border-gray-300',
  tbody: 'bg-white divide-y divide-gray-200',
  tr: 'hover:bg-gray-50',
  td: 'px-3 py-2',
  input: 'w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1'
};
