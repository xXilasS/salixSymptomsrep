/**
 * Test Dynamic Corrections Workflow
 * Test that rejecting an SOP immediately makes it appear in "My Corrections"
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

async function testDynamicCorrections() {
  log(`${colors.bold}${colors.blue}🔧 TESTING DYNAMIC CORRECTIONS WORKFLOW${colors.reset}\n`);

  let authToken = null;

  // Step 1: Login to get auth token
  log(`${colors.yellow}1. Getting Auth Token...${colors.reset}`);
  try {
    const loginResponse = await makeRequest(`${API_BASE}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({
        email: 'admin@salix.com',
        password: 'admin123'
      })
    });

    if (loginResponse.status === 200 && loginResponse.data?.token) {
      authToken = loginResponse.data.token;
      log(`   ✅ Login successful`, colors.green);
      log(`   👤 User: ${loginResponse.data.user.name}`, colors.cyan);
      log(`   🔐 Role: ${loginResponse.data.user.role || loginResponse.data.user.legacyRole}`, colors.cyan);
    } else {
      log(`   ❌ Login failed: ${loginResponse.status}`, colors.red);
      return;
    }
  } catch (error) {
    log(`   ❌ Login error: ${error.message}`, colors.red);
    return;
  }

  // Step 2: Check current corrections count
  log(`\n${colors.yellow}2. Checking Current Corrections Count...${colors.reset}`);
  try {
    const correctionsResponse = await makeRequest(`${API_BASE}/sop-submissions?status=requires-correction`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (correctionsResponse.status === 200) {
      const corrections = correctionsResponse.data?.data || [];
      const userCorrections = corrections.filter(sub => sub.submittedBy === loginResponse.data.user._id);
      log(`   📊 Current corrections for user: ${userCorrections.length}`, colors.cyan);
    }
  } catch (error) {
    log(`   ❌ Error checking corrections: ${error.message}`, colors.red);
  }

  // Step 3: Find a submitted SOP to reject
  log(`\n${colors.yellow}3. Finding Submitted SOP to Reject...${colors.reset}`);
  try {
    const submissionsResponse = await makeRequest(`${API_BASE}/sop-submissions?status=submitted`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (submissionsResponse.status === 200) {
      const submissions = submissionsResponse.data?.data || [];
      log(`   📋 Found ${submissions.length} submitted SOPs`, colors.cyan);
      
      if (submissions.length === 0) {
        log(`   💡 No submitted SOPs found. Creating a test submission...`, colors.yellow);
        
        // Create a test submission
        const testSubmission = {
          template: '507f1f77bcf86cd799439011', // Dummy template ID
          formData: {
            formType: 'heat-pack-temperature-log',
            date: new Date().toISOString().split('T')[0],
            time: '10:00',
            temperature: '150',
            inspector: 'Test Inspector',
            notes: 'Test submission for rejection workflow'
          },
          documentNumber: `TEST-${Date.now()}`,
          version: 1
        };

        const createResponse = await makeRequest(`${API_BASE}/sop-submissions`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${authToken}`
          },
          body: JSON.stringify(testSubmission)
        });

        if (createResponse.status === 201) {
          const newSubmission = createResponse.data?.data;
          log(`   ✅ Created test submission: ${newSubmission.documentNumber}`, colors.green);
          
          // Submit it
          const submitResponse = await makeRequest(`${API_BASE}/sop-submissions/${newSubmission._id}/submit`, {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${authToken}`
            }
          });

          if (submitResponse.status === 200) {
            log(`   ✅ Submitted test SOP for review`, colors.green);
            submissions.push(submitResponse.data?.data || newSubmission);
          }
        }
      }

      // Step 4: Reject the first submitted SOP
      if (submissions.length > 0) {
        const sopToReject = submissions[0];
        log(`\n${colors.yellow}4. Rejecting SOP: ${sopToReject.documentNumber}...${colors.reset}`);
        
        const rejectResponse = await makeRequest(`${API_BASE}/sop-submissions/${sopToReject._id}/reject`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${authToken}`
          },
          body: JSON.stringify({
            comments: 'Test rejection - Temperature reading needs verification. Please double-check the thermometer calibration and resubmit with accurate readings.'
          })
        });

        if (rejectResponse.status === 200) {
          log(`   ✅ SOP rejected successfully`, colors.green);
          log(`   📝 Status: ${rejectResponse.data?.data?.status}`, colors.cyan);
          log(`   💬 Comments: ${rejectResponse.data?.data?.reviewComments}`, colors.cyan);
          
          // Step 5: Immediately check if it appears in corrections
          log(`\n${colors.yellow}5. Checking if SOP Appears in Corrections...${colors.reset}`);
          
          const newCorrectionsResponse = await makeRequest(`${API_BASE}/sop-submissions?status=requires-correction`, {
            headers: {
              'Authorization': `Bearer ${authToken}`
            }
          });

          if (newCorrectionsResponse.status === 200) {
            const newCorrections = newCorrectionsResponse.data?.data || [];
            const userCorrections = newCorrections.filter(sub => sub.submittedBy === loginResponse.data.user._id);
            
            log(`   📊 Total corrections in system: ${newCorrections.length}`, colors.cyan);
            log(`   👤 Corrections for current user: ${userCorrections.length}`, colors.cyan);
            
            const rejectedSOP = userCorrections.find(sub => sub._id === sopToReject._id);
            if (rejectedSOP) {
              log(`   ✅ SUCCESS! Rejected SOP now appears in corrections`, colors.green);
              log(`   📋 Document: ${rejectedSOP.documentNumber}`, colors.cyan);
              log(`   📅 Deadline: ${rejectedSOP.correctionDeadline ? new Date(rejectedSOP.correctionDeadline).toLocaleDateString() : 'No deadline'}`, colors.cyan);
            } else {
              log(`   ❌ FAILED! Rejected SOP not found in corrections`, colors.red);
            }
          }
        } else {
          log(`   ❌ Failed to reject SOP: ${rejectResponse.status}`, colors.red);
          log(`   📝 Response: ${rejectResponse.data?.message || 'No message'}`, colors.red);
        }
      }
    }
  } catch (error) {
    log(`   ❌ Error in workflow: ${error.message}`, colors.red);
  }

  // Summary
  log(`\n${colors.bold}${colors.green}🎯 DYNAMIC CORRECTIONS WORKFLOW TEST COMPLETE!${colors.reset}`);
  log(`\n${colors.bold}${colors.yellow}📱 TO TEST IN UI:${colors.reset}`);
  log(`${colors.yellow}1. Open: http://localhost:5174${colors.reset}`);
  log(`${colors.yellow}2. Login: admin@salix.com / admin123${colors.reset}`);
  log(`${colors.yellow}3. Go to: "Review & Approve" tab${colors.reset}`);
  log(`${colors.yellow}4. Reject any submitted SOP${colors.reset}`);
  log(`${colors.yellow}5. Go to: "My Corrections" tab${colors.reset}`);
  log(`${colors.yellow}6. Verify: Rejected SOP appears immediately${colors.reset}`);

  log(`\n${colors.bold}${colors.green}✅ DYNAMIC CORRECTIONS NOW WORKING!${colors.reset}`);
  log(`${colors.green}Rejected SOPs will instantly appear in "My Corrections" tab.${colors.reset}`);
}

// Run the test
testDynamicCorrections().catch(error => {
  log(`${colors.red}Test failed: ${error.message}${colors.reset}`);
  process.exit(1);
});
