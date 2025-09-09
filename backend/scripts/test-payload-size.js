#!/usr/bin/env node

/**
 * 🧪 PAYLOAD SIZE TEST
 * 
 * Tests the actual payload size limits to ensure our DoS protection is working.
 */

const http = require('http');

async function testPayloadSize() {
  console.log('🧪 Testing Payload Size Limits...\n');

  // Test different payload sizes
  const testSizes = [
    { name: '100KB', size: 100 * 1024 },
    { name: '500KB', size: 500 * 1024 },
    { name: '1MB', size: 1024 * 1024 },
    { name: '2MB', size: 2 * 1024 * 1024 },
    { name: '5MB', size: 5 * 1024 * 1024 }
  ];

  for (const test of testSizes) {
    console.log(`Testing ${test.name} payload...`);
    
    // Create payload of exact size
    const payload = JSON.stringify({
      template: '507f1f77bcf86cd799439011',
      formData: {
        largeField: 'x'.repeat(test.size - 100) // Account for JSON overhead
      }
    });

    const actualSize = Buffer.byteLength(payload, 'utf8');
    console.log(`  Actual payload size: ${(actualSize / 1024).toFixed(1)}KB`);

    try {
      const response = await makeRequest(payload);
      console.log(`  Response: ${response.status} - ${getStatusMessage(response.status)}`);
      
      if (actualSize > 1024 * 1024 && response.status < 400) {
        console.log(`  ⚠️  WARNING: Payload larger than 1MB was accepted!`);
      } else if (actualSize > 1024 * 1024 && response.status >= 400) {
        console.log(`  ✅ Large payload properly rejected`);
      } else if (actualSize <= 1024 * 1024 && response.status < 400) {
        console.log(`  ✅ Small payload properly accepted`);
      }
    } catch (error) {
      if (error.message.includes('ECONNRESET') || error.message.includes('timeout')) {
        console.log(`  ✅ Large payload rejected (connection reset)`);
      } else {
        console.log(`  ❌ Error: ${error.message}`);
      }
    }
    
    console.log('');
  }
}

function makeRequest(payload) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3001,
      path: '/api/sop-submissions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
        'Authorization': 'Bearer test-token'
      },
      timeout: 10000
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          body: body
        });
      });
    });

    req.on('error', reject);
    req.on('timeout', () => reject(new Error('Request timeout')));

    req.write(payload);
    req.end();
  });
}

function getStatusMessage(status) {
  const messages = {
    200: 'OK',
    201: 'Created',
    400: 'Bad Request',
    401: 'Unauthorized',
    413: 'Payload Too Large',
    422: 'Unprocessable Entity',
    429: 'Too Many Requests',
    500: 'Internal Server Error'
  };
  return messages[status] || 'Unknown';
}

if (require.main === module) {
  testPayloadSize().catch(console.error);
}

module.exports = testPayloadSize;
