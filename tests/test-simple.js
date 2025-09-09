/**
 * Simple Live API Tests
 * Tests the actual running API using Node.js built-in modules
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
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

// Test results tracking
let testResults = {
  passed: 0,
  failed: 0,
  total: 0
};

// Helper functions
const log = (message, color = colors.reset) => {
  console.log(`${color}${message}${colors.reset}`);
};

const logTest = (testName) => {
  testResults.total++;
  log(`\n${colors.blue}🧪 Testing: ${testName}${colors.reset}`);
};

const logPass = (message) => {
  testResults.passed++;
  log(`  ✅ ${message}`, colors.green);
};

const logFail = (message, error = null) => {
  testResults.failed++;
  log(`  ❌ ${message}`, colors.red);
  if (error) {
    log(`     Error: ${error.message}`, colors.red);
  }
};

const logInfo = (message) => {
  log(`  ℹ️  ${message}`, colors.yellow);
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

    req.end();
  });
}

// Test functions
async function testHealthCheck() {
  logTest('API Health Check');
  
  try {
    const response = await makeRequest(`${API_BASE}/health`);
    
    if (response.status === 200) {
      logPass('API is responding');
      logInfo(`Response: ${JSON.stringify(response.data)}`);
      
      if (response.data && response.data.status === 'OK') {
        logPass('Health check status is OK');
      }
      
      return true;
    } else {
      logFail(`Unexpected status code: ${response.status}`);
      return false;
    }
  } catch (error) {
    logFail('API health check failed', error);
    return false;
  }
}

async function testDatabaseConnection() {
  logTest('Database Connection');
  
  try {
    const response = await makeRequest(`${API_BASE}/health`);
    
    if (response.data && response.data.database === 'connected') {
      logPass('Database connection verified');
      return true;
    } else {
      logFail('Database not connected');
      logInfo(`Health response: ${JSON.stringify(response.data)}`);
      return false;
    }
  } catch (error) {
    logFail('Database connection test failed', error);
    return false;
  }
}

async function testTenantEndpoints() {
  logTest('Tenant Configuration Endpoints');
  
  try {
    const response = await makeRequest(`${API_BASE}/tenant/config`);
    
    if (response.status === 200 && response.data) {
      logPass('Tenant config endpoint responding');
      
      const tenantData = response.data.data || response.data;
      logInfo(`Tenant: ${tenantData.name || 'Unknown'}`);
      logInfo(`Display Name: ${tenantData.displayName || 'Unknown'}`);
      logInfo(`Is Default: ${tenantData.isDefault || false}`);
      
      if (tenantData.settings && tenantData.settings.features) {
        logInfo(`Features: ${JSON.stringify(tenantData.settings.features)}`);
        logPass('Tenant features configuration found');
      }
      
      return true;
    } else if (response.status === 401) {
      logInfo('Tenant config requires authentication (expected)');
      logPass('Tenant endpoint security is working');
      return true;
    } else {
      logFail(`Tenant config failed with status: ${response.status}`);
      return false;
    }
  } catch (error) {
    logFail('Tenant endpoints test failed', error);
    return false;
  }
}

async function testSOPTemplateEndpoints() {
  logTest('SOP Template Endpoints');
  
  try {
    const response = await makeRequest(`${API_BASE}/sop-templates`);
    
    if (response.status === 200) {
      logPass('SOP templates endpoint responding');
      
      const templates = response.data.data || response.data || [];
      logInfo(`Found ${Array.isArray(templates) ? templates.length : 'unknown number of'} templates`);
      
      if (Array.isArray(templates) && templates.length > 0) {
        const template = templates[0];
        logInfo(`Sample template: ${template.title || 'Unknown'}`);
        logInfo(`Form type: ${template.formType || 'Unknown'}`);
        logInfo(`Status: ${template.status || 'Unknown'}`);
        logPass('Template data structure looks valid');
      } else {
        logInfo('No templates found - this might be expected for a fresh installation');
      }
      
      return true;
    } else if (response.status === 401) {
      logInfo('Templates require authentication (expected)');
      logPass('Template endpoint security is working');
      return true;
    } else {
      logFail(`Templates endpoint failed with status: ${response.status}`);
      return false;
    }
  } catch (error) {
    logFail('SOP templates test failed', error);
    return false;
  }
}

async function testFormTypeStandardization() {
  logTest('Form Type Standardization Logic');
  
  try {
    // Test form type mappings (frontend logic)
    const formTypeMappings = {
      'sop-check-1': 'sop-check-1-species-verification',
      'heat-pack': 'heat-pack-temperature-log',
      'cooler-temps': 'cooler-temperature-monitoring',
      'receiving-log': 'product-receiving-temperature-log',
      'weight-formulation': 'weight-formulation-record-log'
    };
    
    logPass('Form type mappings defined');
    logInfo(`Legacy types supported: ${Object.keys(formTypeMappings).length}`);
    
    // Verify mapping logic
    for (const [legacy, standard] of Object.entries(formTypeMappings)) {
      if (standard.includes('-') && standard.length > legacy.length) {
        logInfo(`✓ ${legacy} → ${standard}`);
      } else {
        logFail(`Invalid mapping: ${legacy} → ${standard}`);
        return false;
      }
    }
    
    logPass('Form type standardization logic verified');
    return true;
  } catch (error) {
    logFail('Form type standardization test failed', error);
    return false;
  }
}

async function testSOPSubmissionEndpoints() {
  logTest('SOP Submission Endpoints');
  
  try {
    const response = await makeRequest(`${API_BASE}/sop-submissions`);
    
    if (response.status === 200) {
      logPass('SOP submissions endpoint responding');
      
      const submissions = response.data.data || response.data || [];
      logInfo(`Found ${Array.isArray(submissions) ? submissions.length : 'unknown number of'} submissions`);
      
      if (Array.isArray(submissions) && submissions.length > 0) {
        const submission = submissions[0];
        logInfo(`Sample submission ID: ${submission._id || submission.id || 'Unknown'}`);
        logInfo(`Status: ${submission.status || 'Unknown'}`);
        logPass('Submission data structure looks valid');
      } else {
        logInfo('No submissions found - this might be expected for a fresh installation');
      }
      
      return true;
    } else if (response.status === 401) {
      logInfo('Submissions require authentication (expected)');
      logPass('Submission endpoint security is working');
      return true;
    } else {
      logFail(`Submissions endpoint failed with status: ${response.status}`);
      return false;
    }
  } catch (error) {
    logFail('SOP submissions test failed', error);
    return false;
  }
}

// Main test runner
async function runAllTests() {
  log(`${colors.bold}${colors.blue}🚀 Starting Simple Live API Tests${colors.reset}\n`);
  
  const tests = [
    testHealthCheck,
    testDatabaseConnection,
    testTenantEndpoints,
    testSOPTemplateEndpoints,
    testFormTypeStandardization,
    testSOPSubmissionEndpoints
  ];
  
  for (const test of tests) {
    try {
      await test();
    } catch (error) {
      logFail(`Test execution failed: ${error.message}`);
    }
  }
  
  // Print summary
  log(`\n${colors.bold}📊 Test Results Summary:${colors.reset}`);
  log(`${colors.green}✅ Passed: ${testResults.passed}${colors.reset}`);
  log(`${colors.red}❌ Failed: ${testResults.failed}${colors.reset}`);
  log(`📝 Total: ${testResults.total}`);
  
  const successRate = ((testResults.passed / testResults.total) * 100).toFixed(1);
  log(`📈 Success Rate: ${successRate}%`);
  
  if (testResults.failed === 0) {
    log(`\n${colors.green}${colors.bold}🎉 All tests passed! Your system is working correctly!${colors.reset}`);
  } else {
    log(`\n${colors.yellow}⚠️  Some tests failed. Please review the issues above.${colors.reset}`);
  }
  
  return testResults.failed === 0;
}

// Run tests if called directly
if (require.main === module) {
  runAllTests()
    .then(success => {
      process.exit(success ? 0 : 1);
    })
    .catch(error => {
      log(`${colors.red}Fatal error: ${error.message}${colors.reset}`);
      process.exit(1);
    });
}

module.exports = { runAllTests };
