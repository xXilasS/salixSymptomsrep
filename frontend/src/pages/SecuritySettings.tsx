import React, { useState, useEffect } from 'react';
import MFASetup from '../components/security/MFASetup';

interface SecurityEvent {
  event: string;
  timestamp: string;
  ipAddress: string;
  userAgent: string;
  details: any;
}

interface TrustedDevice {
  deviceId: string;
  deviceName: string;
  location: string;
  trustedAt: string;
  expiresAt: string;
}

const SecuritySettings: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'mfa' | 'devices' | 'events'>('mfa');
  const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>([]);
  const [trustedDevices, setTrustedDevices] = useState<TrustedDevice[]>([]);
  const [loading, setLoading] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Check authentication status
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      // Redirect to login if not authenticated
      window.location.href = '/login';
      return;
    }
    setIsAuthenticated(true);
  }, []);

  // API call helper using existing auth system
  const apiCall = async (endpoint: string, options: RequestInit = {}) => {
    const token = localStorage.getItem('token');
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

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
      if (response.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
      throw new Error(data.message || 'Request failed');
    }

    return data;
  };

  // Load security events
  const loadSecurityEvents = async () => {
    try {
      setLoading(true);
      const response = await apiCall('/mfa/security-events');
      setSecurityEvents(response.data.events || []);
    } catch (error) {
      console.error('Failed to load security events:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load trusted devices
  const loadTrustedDevices = async () => {
    try {
      setLoading(true);
      const response = await apiCall('/mfa/trusted-devices');
      setTrustedDevices(response.data.devices || []);
    } catch (error) {
      console.error('Failed to load trusted devices:', error);
    } finally {
      setLoading(false);
    }
  };

  // Revoke trusted device
  const revokeTrustedDevice = async (deviceId: string) => {
    try {
      await apiCall(`/mfa/trusted-devices/${deviceId}`, {
        method: 'DELETE',
      });
      
      // Reload devices
      loadTrustedDevices();
    } catch (error) {
      console.error('Failed to revoke device:', error);
    }
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  // Format event type
  const formatEventType = (event: string) => {
    const eventMap: { [key: string]: string } = {
      'setup': '🔧 Setup',
      'enable': '✅ Enable',
      'disable': '❌ Disable',
      'verify_success': '✅ Verify Success',
      'verify_fail': '❌ Verify Failed',
      'recovery_used': '🔑 Recovery Used',
      'device_trusted': '📱 Device Trusted'
    };
    
    return eventMap[event] || event;
  };

  useEffect(() => {
    if (activeTab === 'events') {
      loadSecurityEvents();
    } else if (activeTab === 'devices') {
      loadTrustedDevices();
    }
  }, [activeTab]);

  // Show loading while checking authentication
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Checking authentication...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">🛡️ Security Settings</h1>
          <p className="mt-2 text-gray-600">
            Manage your account security, multi-factor authentication, and trusted devices.
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="mb-8">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('mfa')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'mfa'
                  ? 'border-teal-500 text-teal-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              🔐 Multi-Factor Authentication
            </button>
            <button
              onClick={() => setActiveTab('devices')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'devices'
                  ? 'border-teal-500 text-teal-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              📱 Trusted Devices
            </button>
            <button
              onClick={() => setActiveTab('events')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'events'
                  ? 'border-teal-500 text-teal-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              📋 Security Events
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        <div className="bg-white rounded-lg shadow">
          {activeTab === 'mfa' && (
            <div className="p-6">
              <MFASetup />
            </div>
          )}

          {activeTab === 'devices' && (
            <div className="p-6">
              <h2 className="text-xl font-semibold mb-4">📱 Trusted Devices</h2>
              <p className="text-gray-600 mb-6">
                Devices you've marked as trusted won't require MFA verification for a limited time.
              </p>

              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
                  <span className="ml-2">Loading trusted devices...</span>
                </div>
              ) : trustedDevices.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500">No trusted devices found.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {trustedDevices.map((device) => (
                    <div key={device.deviceId} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-medium text-gray-900">{device.deviceName}</h3>
                          <p className="text-sm text-gray-500">
                            Trusted on {formatDate(device.trustedAt)}
                          </p>
                          <p className="text-sm text-gray-500">
                            Expires on {formatDate(device.expiresAt)}
                          </p>
                          {device.location && (
                            <p className="text-sm text-gray-500">Location: {device.location}</p>
                          )}
                        </div>
                        <button
                          onClick={() => revokeTrustedDevice(device.deviceId)}
                          className="px-3 py-1 text-sm text-red-600 hover:text-red-800 border border-red-300 rounded hover:bg-red-50"
                        >
                          Revoke
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'events' && (
            <div className="p-6">
              <h2 className="text-xl font-semibold mb-4">📋 Security Events</h2>
              <p className="text-gray-600 mb-6">
                Recent security-related activities on your account.
              </p>

              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
                  <span className="ml-2">Loading security events...</span>
                </div>
              ) : securityEvents.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500">No security events found.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {securityEvents.map((event, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-medium text-gray-900">
                            {formatEventType(event.event)}
                          </h3>
                          <p className="text-sm text-gray-500">
                            {formatDate(event.timestamp)}
                          </p>
                          <p className="text-sm text-gray-500">
                            IP: {event.ipAddress}
                          </p>
                          {event.userAgent && (
                            <p className="text-xs text-gray-400 mt-1">
                              {event.userAgent.substring(0, 100)}...
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          {event.event.includes('fail') && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              Failed
                            </span>
                          )}
                          {event.event.includes('success') && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              Success
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Security Tips */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-4">🛡️ Security Tips</h3>
          <ul className="space-y-2 text-blue-800">
            <li>• Enable MFA to add an extra layer of security to your account</li>
            <li>• Regularly review your trusted devices and revoke any you don't recognize</li>
            <li>• Monitor your security events for any suspicious activity</li>
            <li>• Use a strong, unique password for your account</li>
            <li>• Keep your authenticator app backed up and secure</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default SecuritySettings;
