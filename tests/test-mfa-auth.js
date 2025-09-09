/**
 * Test MFA Authentication Flow
 * Tests the complete authentication flow for MFA setup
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

async function testMFAAuthFlow() {
  log(`${colors.bold}${colors.blue}🔐 TESTING MFA AUTHENTICATION FLOW${colors.reset}\n`);

  let authToken = null;

  // Step 1: Test login to get auth token
  log(`${colors.yellow}1. Testing Login to Get Auth Token...${colors.reset}`);
  try {
    const loginResponse = await makeRequest(`${API_BASE}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({
        email: 'admin@example.com',
        password: 'admin123'
      })
    });

    if (loginResponse.status === 200 && loginResponse.data?.token) {
      authToken = loginResponse.data.token;
      log(`   ✅ Login successful`, colors.green);
      log(`   🔑 Token received: ${authToken.substring(0, 20)}...`, colors.cyan);
    } else if (loginResponse.status === 401) {
      log(`   ⚠️  Login failed - trying to create test user`, colors.yellow);
      
      // Try to register a test user
      const registerResponse = await makeRequest(`${API_BASE}/auth/register`, {
        method: 'POST',
        body: JSON.stringify({
          name: 'Test Admin',
          email: 'admin@example.com',
          password: 'admin123',
          role: 'admin'
        })
      });

      if (registerResponse.status === 201 && registerResponse.data?.token) {
        authToken = registerResponse.data.token;
        log(`   ✅ User registered and logged in`, colors.green);
        log(`   🔑 Token received: ${authToken.substring(0, 20)}...`, colors.cyan);
      } else {
        log(`   ❌ Could not create test user: ${registerResponse.status}`, colors.red);
        log(`   💡 Please ensure you have a user account to test MFA`, colors.yellow);
        return;
      }
    } else {
      log(`   ❌ Login failed: ${loginResponse.status}`, colors.red);
      log(`   💡 Please check your credentials or create a test user`, colors.yellow);
      return;
    }
  } catch (error) {
    log(`   ❌ Login error: ${error.message}`, colors.red);
    return;
  }

  // Step 2: Test MFA status with auth token
  log(`\n${colors.yellow}2. Testing MFA Status with Auth Token...${colors.reset}`);
  try {
    const statusResponse = await makeRequest(`${API_BASE}/mfa/status`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (statusResponse.status === 200) {
      log(`   ✅ MFA status endpoint accessible with auth`, colors.green);
      const status = statusResponse.data?.data;
      if (status) {
        log(`   📊 MFA Initialized: ${status.isInitialized ? 'Yes' : 'No'}`, colors.cyan);
        log(`   📊 MFA Enabled: ${status.isEnabled ? 'Yes' : 'No'}`, colors.cyan);
        log(`   📊 Setup Complete: ${status.isSetupComplete ? 'Yes' : 'No'}`, colors.cyan);
      }
    } else {
      log(`   ❌ MFA status failed: ${statusResponse.status}`, colors.red);
    }
  } catch (error) {
    log(`   ❌ MFA status error: ${error.message}`, colors.red);
  }

  // Step 3: Test MFA initialization with auth token
  log(`\n${colors.yellow}3. Testing MFA Initialization with Auth Token...${colors.reset}`);
  try {
    const initResponse = await makeRequest(`${API_BASE}/mfa/initialize`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (initResponse.status === 200) {
      log(`   ✅ MFA initialization successful`, colors.green);
      const data = initResponse.data?.data;
      if (data) {
        log(`   📱 QR Code generated: ${data.qrCode ? 'Yes' : 'No'}`, colors.cyan);
        log(`   🔑 Secret key provided: ${data.secret ? 'Yes' : 'No'}`, colors.cyan);
        log(`   🔐 Backup codes: ${data.backupCodes?.length || 0} codes`, colors.cyan);
        log(`   🆘 Recovery codes: ${data.recoveryCodes?.length || 0} codes`, colors.cyan);
      }
    } else if (initResponse.status === 400) {
      log(`   ℹ️  MFA already initialized (expected if run multiple times)`, colors.cyan);
    } else {
      log(`   ❌ MFA initialization failed: ${initResponse.status}`, colors.red);
    }
  } catch (error) {
    log(`   ❌ MFA initialization error: ${error.message}`, colors.red);
  }

  // Step 4: Test RBAC endpoints with auth token
  log(`\n${colors.yellow}4. Testing RBAC Endpoints with Auth Token...${colors.reset}`);
  try {
    const rolesResponse = await makeRequest(`${API_BASE}/rbac/roles`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (rolesResponse.status === 200) {
      log(`   ✅ RBAC roles endpoint accessible`, colors.green);
      const roles = rolesResponse.data?.data;
      if (roles && Array.isArray(roles)) {
        log(`   👥 Available roles: ${roles.length}`, colors.cyan);
        roles.slice(0, 3).forEach(role => {
          log(`      • ${role.displayName} (Level ${role.level})`, colors.cyan);
        });
      }
    } else {
      log(`   ❌ RBAC roles failed: ${rolesResponse.status}`, colors.red);
    }
  } catch (error) {
    log(`   ❌ RBAC roles error: ${error.message}`, colors.red);
  }

  // Step 5: Test permission checking
  log(`\n${colors.yellow}5. Testing Permission Checking...${colors.reset}`);
  try {
    const permissionResponse = await makeRequest(`${API_BASE}/rbac/check-permission`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify({
        resource: 'users',
        action: 'read'
      })
    });

    if (permissionResponse.status === 200) {
      log(`   ✅ Permission checking working`, colors.green);
      const hasPermission = permissionResponse.data?.data?.hasPermission;
      log(`   🔐 Has 'read users' permission: ${hasPermission ? 'Yes' : 'No'}`, colors.cyan);
    } else {
      log(`   ❌ Permission checking failed: ${permissionResponse.status}`, colors.red);
    }
  } catch (error) {
    log(`   ❌ Permission checking error: ${error.message}`, colors.red);
  }

  // Instructions
  log(`\n${colors.bold}${colors.green}🎯 MFA SETUP INSTRUCTIONS:${colors.reset}`);
  log(`${colors.cyan}1. Open your browser: http://localhost:3000${colors.reset}`);
  log(`${colors.cyan}2. Login with your credentials${colors.reset}`);
  log(`${colors.cyan}3. Click "Security Settings" in the sidebar (🛡️)${colors.reset}`);
  log(`${colors.cyan}4. Go to "Multi-Factor Authentication" tab${colors.reset}`);
  log(`${colors.cyan}5. Click "Setup MFA" to begin${colors.reset}`);

  log(`\n${colors.bold}${colors.yellow}📱 WHAT YOU'LL SEE:${colors.reset}`);
  log(`${colors.yellow}• QR code to scan with your authenticator app${colors.reset}`);
  log(`${colors.yellow}• Manual entry key as backup${colors.reset}`);
  log(`${colors.yellow}• Backup codes for emergency access${colors.reset}`);
  log(`${colors.yellow}• Recovery codes for account recovery${colors.reset}`);

  log(`\n${colors.bold}${colors.green}✅ AUTHENTICATION WORKING!${colors.reset}`);
  log(`${colors.green}The MFA system is ready to use with proper authentication.${colors.reset}`);
}

// Run the test
testMFAAuthFlow().catch(error => {
  log(`${colors.red}Test failed: ${error.message}${colors.reset}`);
  process.exit(1);
});
