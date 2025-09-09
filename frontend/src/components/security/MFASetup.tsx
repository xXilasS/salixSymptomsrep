import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';

interface MFASetupProps {
  onComplete?: () => void;
}

interface MFAStatus {
  isInitialized: boolean;
  isEnabled: boolean;
  isSetupComplete: boolean;
  preferredMethod: string;
  methods: {
    totp: boolean;
    sms: boolean;
    email: boolean;
  };
  backupCodesRemaining: number;
  recoveryCodesRemaining: number;
}

interface MFASetupData {
  secret: string;
  qrCode: string;
  backupCodes: string[];
  recoveryCodes: string[];
  manualEntryKey: string;
}

const MFASetup: React.FC<MFASetupProps> = ({ onComplete }) => {
  const [step, setStep] = useState<'status' | 'initialize' | 'verify' | 'complete'>('status');
  const [mfaStatus, setMfaStatus] = useState<MFAStatus | null>(null);
  const [setupData, setSetupData] = useState<MFASetupData | null>(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Use the existing API service from your app
  const apiCall = async (endpoint: string, options: RequestInit = {}) => {
    const token = localStorage.getItem('token');
    const apiUrl = import.meta.env.VITE_API_URL;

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
      // Handle authentication errors
      if (response.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
      throw new Error(data.message || 'Request failed');
    }

    return data;
  };

  // Check MFA status
  const checkMFAStatus = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await apiCall('/mfa/status');
      setMfaStatus(response.data);

      if (response.data.isEnabled) {
        setStep('complete');
      } else if (response.data.isInitialized) {
        setStep('verify');
      } else {
        setStep('status');
      }
    } catch (err: any) {
      console.error('MFA status check failed:', err);
      setError(`Failed to check MFA status: ${err.message}`);
      // Set default status if check fails
      setMfaStatus({
        isInitialized: false,
        isEnabled: false,
        isSetupComplete: false,
        preferredMethod: 'totp',
        methods: { totp: false, sms: false, email: false },
        backupCodesRemaining: 0,
        recoveryCodesRemaining: 0
      });
    } finally {
      setLoading(false);
    }
  };

  // Initialize MFA
  const initializeMFA = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');

      const response = await apiCall('/mfa/initialize', {
        method: 'POST',
      });

      console.log('MFA Initialize Response:', response);

      if (response.data) {
        setSetupData(response.data);
        setStep('verify');
        setSuccess('MFA initialized! Scan the QR code with your authenticator app.');
      } else {
        throw new Error('No data received from MFA initialization');
      }
    } catch (err: any) {
      console.error('MFA initialization failed:', err);
      setError(`Failed to initialize MFA: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Verify and enable MFA
  const verifyAndEnable = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await apiCall('/mfa/verify-enable', {
        method: 'POST',
        body: JSON.stringify({
          token: verificationCode,
          trustDevice: true,
          deviceName: 'Setup Device'
        }),
      });
      
      setStep('complete');
      setSuccess('MFA enabled successfully!');
      
      if (onComplete) {
        onComplete();
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkMFAStatus();
  }, []);

  if (loading && !mfaStatus) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
        <span className="ml-2">Loading MFA status...</span>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">
        🛡️ Multi-Factor Authentication Setup
      </h2>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {success && (
        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-md">
          <p className="text-green-800">{success}</p>
        </div>
      )}

      {step === 'status' && (
        <div>
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-4">Current MFA Status</h3>
            {mfaStatus && (
              <div className="space-y-2">
                <p><strong>Initialized:</strong> {mfaStatus.isInitialized ? '✅ Yes' : '❌ No'}</p>
                <p><strong>Enabled:</strong> {mfaStatus.isEnabled ? '✅ Yes' : '❌ No'}</p>
                <p><strong>Setup Complete:</strong> {mfaStatus.isSetupComplete ? '✅ Yes' : '❌ No'}</p>
                {mfaStatus.isEnabled && (
                  <>
                    <p><strong>Backup Codes Remaining:</strong> {mfaStatus.backupCodesRemaining}</p>
                    <p><strong>Recovery Codes Remaining:</strong> {mfaStatus.recoveryCodesRemaining}</p>
                  </>
                )}
              </div>
            )}
          </div>

          {!mfaStatus?.isEnabled && (
            <button
              onClick={initializeMFA}
              disabled={loading}
              className="w-full bg-teal-600 text-white py-2 px-4 rounded-md hover:bg-teal-700 disabled:opacity-50"
            >
              {loading ? 'Initializing...' : 'Setup MFA'}
            </button>
          )}
        </div>
      )}

      {step === 'initialize' && setupData && (
        <div>
          <h3 className="text-lg font-semibold mb-4">Step 1: Scan QR Code</h3>
          
          <div className="text-center mb-6">
            <div className="inline-block p-4 bg-white border-2 border-gray-300 rounded-lg">
              {setupData.qrCode ? (
                <QRCodeSVG
                  value={setupData.qrCode}
                  size={200}
                  level="M"
                  includeMargin={true}
                />
              ) : (
                <div className="w-[200px] h-[200px] flex items-center justify-center bg-gray-100 rounded">
                  <span className="text-gray-500">QR Code Loading...</span>
                </div>
              )}
            </div>
          </div>

          <div className="mb-6">
            <h4 className="font-semibold mb-2">Manual Entry Key:</h4>
            <code className="block p-2 bg-gray-100 rounded text-sm break-all">
              {setupData.manualEntryKey}
            </code>
          </div>

          <div className="mb-6">
            <h4 className="font-semibold mb-2">Instructions:</h4>
            <ol className="list-decimal list-inside space-y-1 text-sm">
              <li>Install an authenticator app (Google Authenticator, Authy, etc.)</li>
              <li>Scan the QR code above or enter the manual key</li>
              <li>Enter the 6-digit code from your app below</li>
            </ol>
          </div>

          <button
            onClick={() => setStep('verify')}
            className="w-full bg-teal-600 text-white py-2 px-4 rounded-md hover:bg-teal-700"
          >
            Continue to Verification
          </button>
        </div>
      )}

      {step === 'verify' && (
        <div>
          <h3 className="text-lg font-semibold mb-4">Step 2: Verify Setup</h3>
          
          {setupData && (
            <div className="mb-6">
              <div className="text-center mb-4">
                <div className="inline-block p-4 bg-white border-2 border-gray-300 rounded-lg">
                  {setupData.qrCode ? (
                    <QRCodeSVG
                      value={setupData.qrCode}
                      size={150}
                      level="M"
                      includeMargin={true}
                    />
                  ) : (
                    <div className="w-[150px] h-[150px] flex items-center justify-center bg-gray-100 rounded">
                      <span className="text-gray-500 text-sm">Loading...</span>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="mb-4">
                <h4 className="font-semibold mb-2">Manual Entry Key:</h4>
                <code className="block p-2 bg-gray-100 rounded text-sm break-all">
                  {setupData.manualEntryKey}
                </code>
              </div>
            </div>
          )}

          <div className="mb-6">
            <label htmlFor="verification-code" className="block text-sm font-medium text-gray-700 mb-2">
              Enter 6-digit code from your authenticator app:
            </label>
            <input
              type="text"
              id="verification-code"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="123456"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
              maxLength={6}
            />
          </div>

          <button
            onClick={verifyAndEnable}
            disabled={loading || verificationCode.length !== 6}
            className="w-full bg-teal-600 text-white py-2 px-4 rounded-md hover:bg-teal-700 disabled:opacity-50"
          >
            {loading ? 'Verifying...' : 'Enable MFA'}
          </button>
        </div>
      )}

      {step === 'complete' && (
        <div className="text-center">
          <div className="mb-6">
            <div className="text-6xl mb-4">🎉</div>
            <h3 className="text-lg font-semibold text-green-600 mb-2">
              MFA Setup Complete!
            </h3>
            <p className="text-gray-600">
              Your account is now protected with multi-factor authentication.
            </p>
          </div>

          {mfaStatus && (
            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <h4 className="font-semibold mb-2">Security Status:</h4>
              <div className="space-y-1 text-sm">
                <p>✅ MFA Enabled</p>
                <p>🔑 Backup Codes: {mfaStatus.backupCodesRemaining} remaining</p>
                <p>🔐 Recovery Codes: {mfaStatus.recoveryCodesRemaining} remaining</p>
              </div>
            </div>
          )}

          <div className="space-y-3">
            <button
              onClick={checkMFAStatus}
              className="w-full bg-gray-600 text-white py-2 px-4 rounded-md hover:bg-gray-700"
            >
              Refresh Status
            </button>
            
            {onComplete && (
              <button
                onClick={onComplete}
                className="w-full bg-teal-600 text-white py-2 px-4 rounded-md hover:bg-teal-700"
              >
                Continue
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MFASetup;
