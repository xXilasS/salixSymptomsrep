/**
 * API Consistency Test Script
 * 
 * This script tests that all frontend API calls correctly handle the backend's
 * standardized response structure: { success: true, data: [...], message?: string }
 */

// Test URLs (adjust based on your setup)
const API_BASE_URL = 'http://localhost:3000/api';

// Test endpoints that should return the standardized structure
const TEST_ENDPOINTS = [
  {
    url: '/dashboard/stats',
    method: 'GET',
    description: 'Dashboard statistics',
    expectedDataType: 'object'
  },
  {
    url: '/dashboard/recent-submissions?limit=5',
    method: 'GET', 
    description: 'Recent submissions',
    expectedDataType: 'array'
  },
  {
    url: '/sop-submissions',
    method: 'GET',
    description: 'All SOP submissions',
    expectedDataType: 'array'
  },
  {
    url: '/conversations',
    method: 'GET',
    description: 'Conversations',
    expectedDataType: 'array'
  },
  {
    url: '/conversations/team-members',
    method: 'GET',
    description: 'Team members',
    expectedDataType: 'array'
  }
];

async function testEndpoint(endpoint) {
  try {
    console.log(`\n🧪 Testing: ${endpoint.description}`);
    console.log(`   URL: ${API_BASE_URL}${endpoint.url}`);
    
    const response = await fetch(`${API_BASE_URL}${endpoint.url}`, {
      method: endpoint.method,
      headers: {
        'Content-Type': 'application/json',
        // Add auth header if needed
        // 'Authorization': 'Bearer YOUR_TOKEN_HERE'
      }
    });

    if (!response.ok) {
      console.log(`   ❌ HTTP Error: ${response.status} ${response.statusText}`);
      return false;
    }

    const data = await response.json();
    
    // Check if response has the expected structure
    if (typeof data !== 'object' || data === null) {
      console.log(`   ❌ Response is not an object:`, typeof data);
      return false;
    }

    if (!data.hasOwnProperty('success')) {
      console.log(`   ❌ Missing 'success' property`);
      console.log(`   📄 Response:`, JSON.stringify(data, null, 2));
      return false;
    }

    if (data.success !== true) {
      console.log(`   ❌ Success is not true:`, data.success);
      console.log(`   📄 Response:`, JSON.stringify(data, null, 2));
      return false;
    }

    if (!data.hasOwnProperty('data')) {
      console.log(`   ❌ Missing 'data' property`);
      console.log(`   📄 Response:`, JSON.stringify(data, null, 2));
      return false;
    }

    // Check data type
    const actualDataType = Array.isArray(data.data) ? 'array' : typeof data.data;
    if (actualDataType !== endpoint.expectedDataType) {
      console.log(`   ⚠️  Data type mismatch. Expected: ${endpoint.expectedDataType}, Got: ${actualDataType}`);
      console.log(`   📄 Data:`, JSON.stringify(data.data, null, 2));
    } else {
      console.log(`   ✅ Correct data type: ${actualDataType}`);
    }

    // Show data summary
    if (Array.isArray(data.data)) {
      console.log(`   📊 Array length: ${data.data.length}`);
      if (data.data.length > 0) {
        console.log(`   📋 First item keys:`, Object.keys(data.data[0]));
      }
    } else if (typeof data.data === 'object' && data.data !== null) {
      console.log(`   📋 Object keys:`, Object.keys(data.data));
    }

    console.log(`   ✅ ${endpoint.description} - PASSED`);
    return true;

  } catch (error) {
    console.log(`   ❌ Network/Parse Error:`, error.message);
    return false;
  }
}

async function runTests() {
  console.log('🚀 Starting API Consistency Tests...');
  console.log(`📍 Base URL: ${API_BASE_URL}`);
  
  let passed = 0;
  let total = TEST_ENDPOINTS.length;

  for (const endpoint of TEST_ENDPOINTS) {
    const result = await testEndpoint(endpoint);
    if (result) passed++;
  }

  console.log('\n📊 Test Results:');
  console.log(`   ✅ Passed: ${passed}/${total}`);
  console.log(`   ❌ Failed: ${total - passed}/${total}`);
  
  if (passed === total) {
    console.log('\n🎉 All tests passed! API responses are consistent.');
  } else {
    console.log('\n⚠️  Some tests failed. Check the output above for details.');
  }
}

// Run tests if this script is executed directly
if (typeof window === 'undefined') {
  // Node.js environment
  const fetch = require('node-fetch');
  runTests().catch(console.error);
} else {
  // Browser environment
  console.log('Run runTests() in the browser console to test API consistency');
  window.runTests = runTests;
}
