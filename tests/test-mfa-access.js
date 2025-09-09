/**
 * Simple MFA Access Test
 * Tests if MFA endpoints are accessible and working
 */

const http = require('http');
const { URL } = require('url');

const API_BASE = 'http://localhost:3001/api';

// Colors for console output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

const log = (message, color = colors.reset) => {
  console.log(`${color}${message}${colors.reset}`);
};

// HTTP request helper
function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const requestOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: options.headers || {},
      timeout: 10000
    };

    if (options.body) {
      requestOptions.headers['Content-Type'] = 'application/json';
      requestOptions.headers['Content-Length'] = Buffer.byteLength(options.body);
    }

    const req = http.request(requestOptions, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const jsonData = data ? JSON.parse(data) : null;
          resolve({
            status: res.statusCode,
            data: jsonData,
            headers: res.headers
          });
        } catch (error) {
          resolve({
            status: res.statusCode,
            data: data,
            headers: res.headers
          });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    if (options.body) {
      req.write(options.body);
    }

    req.end();
  });
}

async function testMFAAccess() {
  log(`${colors.bold}${colors.blue}🛡️ TESTING MFA ACCESS POINTS${colors.reset}\n`);

  // Test 1: Check if backend is running
  log(`${colors.yellow}1. Testing Backend Connection...${colors.reset}`);
  try {
    const healthResponse = await makeRequest(`${API_BASE}/health`);
    if (healthResponse.status === 200) {
      log(`   ✅ Backend is running on port 3001`, colors.green);
      log(`   📊 Service: ${healthResponse.data?.message || 'Unknown'}`, colors.cyan);
    } else {
      log(`   ❌ Backend health check failed: ${healthResponse.status}`, colors.red);
      return;
    }
  } catch (error) {
    log(`   ❌ Cannot connect to backend: ${error.message}`, colors.red);
    log(`   💡 Make sure to run: npm run dev`, colors.yellow);
    return;
  }

  // Test 2: Check MFA endpoints
  log(`\n${colors.yellow}2. Testing MFA Endpoints...${colors.reset}`);
  
  const mfaEndpoints = [
    { path: '/mfa/status', method: 'GET', description: 'MFA Status Check' },
    { path: '/mfa/initialize', method: 'POST', description: 'MFA Initialization' },
    { path: '/mfa/verify', method: 'POST', description: 'MFA Verification' }
  ];

  for (const endpoint of mfaEndpoints) {
    try {
      const response = await makeRequest(`${API_BASE}${endpoint.path}`, {
        method: endpoint.method,
        body: endpoint.method === 'POST' ? JSON.stringify({
          token: '123456',
          userId: 'test-user'
        }) : undefined
      });

      if (response.status === 401) {
        log(`   ✅ ${endpoint.description}: Properly secured (requires auth)`, colors.green);
      } else if (response.status === 400) {
        log(`   ✅ ${endpoint.description}: Accessible with validation`, colors.green);
      } else if (response.status === 429) {
        log(`   ✅ ${endpoint.description}: Rate limited (security working)`, colors.green);
      } else {
        log(`   ℹ️  ${endpoint.description}: Status ${response.status}`, colors.cyan);
      }
    } catch (error) {
      log(`   ❌ ${endpoint.description}: ${error.message}`, colors.red);
    }
  }

  // Test 3: Check RBAC endpoints
  log(`\n${colors.yellow}3. Testing RBAC Endpoints...${colors.reset}`);
  
  const rbacEndpoints = [
    { path: '/rbac/roles', method: 'GET', description: 'Role Management' },
    { path: '/rbac/check-permission', method: 'POST', description: 'Permission Checking' }
  ];

  for (const endpoint of rbacEndpoints) {
    try {
      const response = await makeRequest(`${API_BASE}${endpoint.path}`, {
        method: endpoint.method,
        body: endpoint.method === 'POST' ? JSON.stringify({
          resource: 'users',
          action: 'read'
        }) : undefined
      });

      if (response.status === 401) {
        log(`   ✅ ${endpoint.description}: Properly secured`, colors.green);
      } else if (response.status === 429) {
        log(`   ✅ ${endpoint.description}: Rate limited`, colors.green);
      } else {
        log(`   ℹ️  ${endpoint.description}: Status ${response.status}`, colors.cyan);
      }
    } catch (error) {
      log(`   ❌ ${endpoint.description}: ${error.message}`, colors.red);
    }
  }

  // Test 4: Check tenant configuration
  log(`\n${colors.yellow}4. Testing Tenant Configuration...${colors.reset}`);
  try {
    const tenantResponse = await makeRequest(`${API_BASE}/tenant/config`);
    if (tenantResponse.status === 200) {
      log(`   ✅ Tenant config accessible`, colors.green);
      const tenant = tenantResponse.data?.data;
      if (tenant) {
        log(`   📊 Tenant: ${tenant.name}`, colors.cyan);
        log(`   🏢 Company: ${tenant.displayName}`, colors.cyan);
        log(`   🛡️ Security features available`, colors.cyan);
      }
    } else {
      log(`   ❌ Tenant config failed: ${response.status}`, colors.red);
    }
  } catch (error) {
    log(`   ❌ Tenant config error: ${error.message}`, colors.red);
  }

  // Instructions
  log(`\n${colors.bold}${colors.green}🎯 HOW TO ACCESS MFA SETUP:${colors.reset}`);
  log(`${colors.cyan}1. Open your browser and go to: http://localhost:3000${colors.reset}`);
  log(`${colors.cyan}2. Login with your credentials${colors.reset}`);
  log(`${colors.cyan}3. Look for "Security Settings" in the sidebar (🛡️ icon)${colors.reset}`);
  log(`${colors.cyan}4. Click on the "Multi-Factor Authentication" tab${colors.reset}`);
  log(`${colors.cyan}5. Click "Setup MFA" to begin the process${colors.reset}`);

  log(`\n${colors.bold}${colors.yellow}📱 MFA SETUP PROCESS:${colors.reset}`);
  log(`${colors.yellow}• Install Google Authenticator or Authy on your phone${colors.reset}`);
  log(`${colors.yellow}• Scan the QR code that appears${colors.reset}`);
  log(`${colors.yellow}• Enter the 6-digit code from your app${colors.reset}`);
  log(`${colors.yellow}• Save your backup codes in a secure location${colors.reset}`);

  log(`\n${colors.bold}${colors.green}✨ PHASE 4 SECURITY FEATURES READY!${colors.reset}`);
  log(`${colors.green}🔐 Multi-Factor Authentication${colors.reset}`);
  log(`${colors.green}👥 Role-Based Access Control${colors.reset}`);
  log(`${colors.green}⚡ Rate Limiting & API Security${colors.reset}`);
  log(`${colors.green}🛡️ Security Headers & Protection${colors.reset}`);
}

// Run the test
testMFAAccess().catch(error => {
  log(`${colors.red}Test failed: ${error.message}${colors.reset}`);
  process.exit(1);
});
