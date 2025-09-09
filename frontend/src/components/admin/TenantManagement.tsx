import React, { useState, useEffect } from 'react';

interface TenantConfig {
  _id: string;
  name: string;
  displayName: string;
  subdomain: string;
  isDefault: boolean;
  isActive: boolean;
  settings: {
    allowRegistration: boolean;
    requireEmailVerification: boolean;
    maxUsers: number;
    features: {
      sopManagement: boolean;
      userManagement: boolean;
      basicReporting: boolean;
      multiLocation: boolean;
      advancedAnalytics: boolean;
      digitalSignatures: boolean;
      apiAccess: boolean;
      customBranding: boolean;
    };
  };
  branding: {
    primaryColor: string;
    secondaryColor: string;
    logoUrl?: string;
  };
  compliance: {
    usdaCompliant: boolean;
    haccp: boolean;
    iso22000: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

interface TenantBranding {
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string;
  companyName?: string;
}

const TenantManagement: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'config' | 'branding' | 'features' | 'compliance'>('config');
  const [tenantConfig, setTenantConfig] = useState<TenantConfig | null>(null);
  const [tenantBranding, setTenantBranding] = useState<TenantBranding | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // API helper
  const apiCall = async (endpoint: string, options: RequestInit = {}) => {
    const token = localStorage.getItem('token');
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
    const response = await fetch(`${apiUrl}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : '',
        ...options.headers,
      },
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || 'Request failed');
    }
    
    return data;
  };

  // Load tenant configuration
  const loadTenantConfig = async () => {
    try {
      setLoading(true);
      const response = await apiCall('/tenant/config');
      setTenantConfig(response.data);
    } catch (error: any) {
      setMessage({ type: 'error', text: `Failed to load tenant config: ${error.message}` });
    } finally {
      setLoading(false);
    }
  };

  // Load tenant branding
  const loadTenantBranding = async () => {
    try {
      const response = await apiCall('/tenant/branding');
      setTenantBranding(response.data);
    } catch (error: any) {
      console.error('Failed to load tenant branding:', error);
    }
  };

  // Update tenant branding
  const updateBranding = async (branding: TenantBranding) => {
    try {
      setSaving(true);
      await apiCall('/tenant/branding', {
        method: 'PUT',
        body: JSON.stringify(branding)
      });
      setTenantBranding(branding);
      setMessage({ type: 'success', text: 'Branding updated successfully!' });
    } catch (error: any) {
      setMessage({ type: 'error', text: `Failed to update branding: ${error.message}` });
    } finally {
      setSaving(false);
    }
  };

  // Update tenant features
  const updateFeatures = async (features: any) => {
    try {
      setSaving(true);
      await apiCall('/tenant/features', {
        method: 'PUT',
        body: JSON.stringify(features)
      });
      
      // Reload config to get updated features
      await loadTenantConfig();
      setMessage({ type: 'success', text: 'Features updated successfully!' });
    } catch (error: any) {
      setMessage({ type: 'error', text: `Failed to update features: ${error.message}` });
    } finally {
      setSaving(false);
    }
  };

  // Update tenant compliance
  const updateCompliance = async (compliance: any) => {
    try {
      setSaving(true);
      await apiCall('/tenant/compliance', {
        method: 'PUT',
        body: JSON.stringify(compliance)
      });
      
      // Update local state
      if (tenantConfig) {
        setTenantConfig({
          ...tenantConfig,
          compliance
        });
      }
      setMessage({ type: 'success', text: 'Compliance settings updated successfully!' });
    } catch (error: any) {
      setMessage({ type: 'error', text: `Failed to update compliance: ${error.message}` });
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    loadTenantConfig();
    loadTenantBranding();
  }, []);

  // Clear message after 5 seconds
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
        <span className="ml-2">Loading tenant configuration...</span>
      </div>
    );
  }

  const subTabs = [
    { id: 'config', label: 'Configuration', icon: 'fas fa-cog' },
    { id: 'branding', label: 'Branding', icon: 'fas fa-palette' },
    { id: 'features', label: 'Features', icon: 'fas fa-toggle-on' },
    { id: 'compliance', label: 'Compliance', icon: 'fas fa-shield-alt' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-gray-200 pb-4">
        <h2 className="text-2xl font-bold text-gray-900">🏢 Tenant Management</h2>
        <p className="text-gray-600 mt-1">
          Manage multi-tenant configuration, branding, features, and compliance settings
        </p>
      </div>

      {/* Message */}
      {message && (
        <div className={`p-4 rounded-md ${
          message.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 
          'bg-red-50 text-red-800 border border-red-200'
        }`}>
          <div className="flex">
            <i className={`${
              message.type === 'success' ? 'fas fa-check-circle' : 'fas fa-exclamation-circle'
            } mt-0.5 mr-2`}></i>
            <span>{message.text}</span>
          </div>
        </div>
      )}

      {/* Sub Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {subTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as any)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeSubTab === tab.id
                  ? 'border-teal-500 text-teal-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className={`${tab.icon} mr-2`}></i>
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-lg shadow p-6">
        {activeSubTab === 'config' && tenantConfig && (
          <div>
            <h3 className="text-lg font-semibold mb-4">Tenant Configuration</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Basic Information</h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Company Name</label>
                    <p className="mt-1 text-sm text-gray-900">{tenantConfig.name}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Display Name</label>
                    <p className="mt-1 text-sm text-gray-900">{tenantConfig.displayName}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Subdomain</label>
                    <p className="mt-1 text-sm text-gray-900">{tenantConfig.subdomain}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Status</label>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      tenantConfig.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {tenantConfig.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              </div>
              
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Settings</h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Max Users</label>
                    <p className="mt-1 text-sm text-gray-900">{tenantConfig.settings.maxUsers}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Registration</label>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      tenantConfig.settings.allowRegistration ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {tenantConfig.settings.allowRegistration ? 'Allowed' : 'Disabled'}
                    </span>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Email Verification</label>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      tenantConfig.settings.requireEmailVerification ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {tenantConfig.settings.requireEmailVerification ? 'Required' : 'Optional'}
                    </span>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Created</label>
                    <p className="mt-1 text-sm text-gray-900">
                      {new Date(tenantConfig.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSubTab === 'branding' && (
          <div>
            <h3 className="text-lg font-semibold mb-4">Tenant Branding</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Color Scheme</h4>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Primary Color</label>
                    <div className="flex items-center space-x-3">
                      <div 
                        className="w-8 h-8 rounded border border-gray-300"
                        style={{ backgroundColor: tenantBranding?.primaryColor || '#059669' }}
                      ></div>
                      <input
                        type="color"
                        value={tenantBranding?.primaryColor || '#059669'}
                        onChange={(e) => setTenantBranding(prev => prev ? {...prev, primaryColor: e.target.value} : null)}
                        className="w-16 h-8 border border-gray-300 rounded"
                      />
                      <span className="text-sm text-gray-600">{tenantBranding?.primaryColor || '#059669'}</span>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Secondary Color</label>
                    <div className="flex items-center space-x-3">
                      <div 
                        className="w-8 h-8 rounded border border-gray-300"
                        style={{ backgroundColor: tenantBranding?.secondaryColor || '#6b7280' }}
                      ></div>
                      <input
                        type="color"
                        value={tenantBranding?.secondaryColor || '#6b7280'}
                        onChange={(e) => setTenantBranding(prev => prev ? {...prev, secondaryColor: e.target.value} : null)}
                        className="w-16 h-8 border border-gray-300 rounded"
                      />
                      <span className="text-sm text-gray-600">{tenantBranding?.secondaryColor || '#6b7280'}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => tenantBranding && updateBranding(tenantBranding)}
                    disabled={saving}
                    className="bg-teal-600 text-white px-4 py-2 rounded-md hover:bg-teal-700 disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Update Branding'}
                  </button>
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-3">Logo & Assets</h4>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Logo URL</label>
                    <input
                      type="url"
                      value={tenantBranding?.logoUrl || ''}
                      onChange={(e) => setTenantBranding(prev => prev ? {...prev, logoUrl: e.target.value} : null)}
                      placeholder="https://example.com/logo.png"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  
                  {tenantBranding?.logoUrl && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Logo Preview</label>
                      <img 
                        src={tenantBranding.logoUrl} 
                        alt="Tenant Logo" 
                        className="h-16 w-auto border border-gray-300 rounded"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSubTab === 'features' && tenantConfig && (
          <div>
            <h3 className="text-lg font-semibold mb-4">Feature Management</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Core Features</h4>
                <div className="space-y-3">
                  {Object.entries(tenantConfig.settings.features).slice(0, 4).map(([feature, enabled]) => (
                    <div key={feature} className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700 capitalize">
                        {feature.replace(/([A-Z])/g, ' $1').trim()}
                      </span>
                      <button
                        onClick={() => {
                          const newFeatures = {
                            ...tenantConfig.settings.features,
                            [feature]: !enabled
                          };
                          updateFeatures(newFeatures);
                        }}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          enabled ? 'bg-teal-600' : 'bg-gray-200'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            enabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-3">Advanced Features</h4>
                <div className="space-y-3">
                  {Object.entries(tenantConfig.settings.features).slice(4).map(([feature, enabled]) => (
                    <div key={feature} className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700 capitalize">
                        {feature.replace(/([A-Z])/g, ' $1').trim()}
                      </span>
                      <button
                        onClick={() => {
                          const newFeatures = {
                            ...tenantConfig.settings.features,
                            [feature]: !enabled
                          };
                          updateFeatures(newFeatures);
                        }}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          enabled ? 'bg-teal-600' : 'bg-gray-200'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            enabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSubTab === 'compliance' && tenantConfig && (
          <div>
            <h3 className="text-lg font-semibold mb-4">Compliance Settings</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Food Safety Standards</h4>
                <div className="space-y-4">
                  {Object.entries(tenantConfig.compliance).map(([standard, enabled]) => (
                    <div key={standard} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                      <div>
                        <span className="text-sm font-medium text-gray-900 capitalize">
                          {standard.replace(/([A-Z])/g, ' $1').trim().toUpperCase()}
                        </span>
                        <p className="text-xs text-gray-500 mt-1">
                          {standard === 'usdaCompliant' && 'USDA Food Safety and Inspection Service'}
                          {standard === 'haccp' && 'Hazard Analysis Critical Control Points'}
                          {standard === 'iso22000' && 'ISO 22000 Food Safety Management'}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          const newCompliance = {
                            ...tenantConfig.compliance,
                            [standard]: !enabled
                          };
                          updateCompliance(newCompliance);
                        }}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          enabled ? 'bg-green-600' : 'bg-gray-200'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            enabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-3">Compliance Status</h4>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Overall Compliance</span>
                      <span className="text-sm font-medium text-green-600">
                        {Object.values(tenantConfig.compliance).filter(Boolean).length}/
                        {Object.values(tenantConfig.compliance).length} Standards
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-green-600 h-2 rounded-full transition-all duration-300"
                        style={{ 
                          width: `${(Object.values(tenantConfig.compliance).filter(Boolean).length / Object.values(tenantConfig.compliance).length) * 100}%` 
                        }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TenantManagement;
