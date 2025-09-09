import { useState } from 'react';
import Waves from './Waves';

interface LoginModalProps {
  onLogin: (userData: any, token: string) => void;
}

const LoginModal: React.FC<LoginModalProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('admin@salix.com');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Use the centralized API service from environment variable
      const apiUrl = import.meta.env.VITE_API_URL;
      console.log('🔧 LoginModal apiUrl:', apiUrl);
      const response = await fetch(`${apiUrl}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.success) {
        onLogin(data.user, data.token);
      } else {
        setError(data.message || 'Login failed');
      }
    } catch (err) {
      setError('Network error: Could not connect to backend');
      console.error('Login error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 mobile-full-height mobile-safe-area" style={{
      background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 50%, #cbd5e1 100%)'
    }}>
      {/* Animated Waves Background - Mobile Optimized */}
      <Waves
        lineColor="rgba(20, 184, 166, 0.4)"
        backgroundColor="transparent"
        waveSpeedX={0.02}
        waveSpeedY={0.01}
        waveAmpX={window.innerWidth <= 480 ? 25 : 40}
        waveAmpY={window.innerWidth <= 480 ? 15 : 20}
        friction={0.9}
        tension={0.01}
        maxCursorMove={window.innerWidth <= 480 ? 80 : 120}
        xGap={window.innerWidth <= 480 ? 8 : 12}
        yGap={window.innerWidth <= 480 ? 24 : 36}
      />

      {/* Login Form - Mobile Responsive */}
      <div className="bg-white/95 backdrop-blur-sm rounded-xl shadow-2xl p-4 sm:p-8 w-full max-w-md mx-4 sm:mx-0 relative z-10 border border-white/20 mobile-portrait-card">
        <div className="text-center mb-6 sm:mb-8">
          <div className="mb-3 sm:mb-4">
            <img src="/final_logo.png" alt="Salix Logo" className="mx-auto h-16 w-auto max-w-16 sm:h-20 sm:max-w-20 object-contain drop-shadow-lg" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold mb-2 mobile-portrait-header">
            <span className="text-gray-800">Salix </span>
            <span className="text-teal-600">SOP</span>
          </h2>
          <h3 className="text-base sm:text-lg font-medium text-gray-600 mobile-portrait-text">SOP Documentation System</h3>
          <div className="mt-2 sm:mt-3 h-1 w-12 sm:w-16 bg-gradient-to-r from-teal-500 to-teal-600 rounded-full mx-auto"></div>
        </div>

        <form onSubmit={handleLogin}>
          <div className="mb-3 sm:mb-4">
            <label htmlFor="email" className="block text-gray-700 text-sm font-bold mb-2 mobile-portrait-text">
              Email Address
            </label>
            <input
              type="email"
              id="email"
              className="w-full px-3 sm:px-4 py-2 sm:py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all duration-200 bg-white/80 backdrop-blur-sm text-base mobile-portrait-text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="Enter your email address"
            />
          </div>

          <div className="mb-4 sm:mb-6">
            <label htmlFor="password" className="block text-gray-700 text-sm font-bold mb-2 mobile-portrait-text">
              Password
            </label>
            <input
              type="password"
              id="password"
              className="w-full px-3 sm:px-4 py-2 sm:py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all duration-200 bg-white/80 backdrop-blur-sm text-base mobile-portrait-text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Enter your password"
            />
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 text-white font-bold py-2 sm:py-3 px-4 sm:px-6 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-opacity-50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-[1.02] shadow-lg mobile-portrait-button mobile-touch-target"
          >
            {loading ? (
              <div className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Signing In...
              </div>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <div className="mt-6 sm:mt-8 p-3 sm:p-4 bg-gray-50/80 backdrop-blur-sm rounded-lg border border-gray-200/50">
          <div className="text-sm font-semibold text-gray-700 mb-3 text-center mobile-portrait-text">
            🔑 Demo Credentials
          </div>
          <div className="text-xs text-gray-600 space-y-2">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center p-2 bg-white/60 rounded border space-y-1 sm:space-y-0">
              <span className="font-medium">Admin:</span>
              <span className="text-teal-600 text-xs">admin@salix.com / admin123</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center p-2 bg-white/60 rounded border space-y-1 sm:space-y-0">
              <span className="font-medium">QA:</span>
              <span className="text-green-600 text-xs">john@salix.com / password123</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center p-2 bg-white/60 rounded border space-y-1 sm:space-y-0">
              <span className="font-medium">Manager:</span>
              <span className="text-purple-600 text-xs">jane@salix.com / password123</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginModal;
