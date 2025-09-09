#!/usr/bin/env node

/**
 * 🔍 AUTH MIDDLEWARE TESTER
 * 
 * Test the authentication middleware directly
 */

const axios = require('axios');

const API_BASE = 'http://localhost:3001/api';

async function testAuthMiddleware() {
  try {
    console.log('🔍 Testing Authentication Middleware...\n');

    // Step 1: Login and get token
    console.log('1️⃣ Getting auth token...');
    const loginResponse = await axios.post(`${API_BASE}/auth/login`, {
      email: 'admin@salix.com',
      password: 'admin123'
    });

    const token = loginResponse.data.token;
    console.log(`✅ Token obtained: ${token.substring(0, 50)}...`);

    // Step 2: Test different protected endpoints to see which ones work
    const endpoints = [
      '/sop-templates',
      '/sop-submissions', 
      '/admin/stats',
      '/users',
      '/auth/me'
    ];

    for (const endpoint of endpoints) {
      try {
        console.log(`\n2️⃣ Testing ${endpoint}...`);
        const response = await axios.get(`${API_BASE}${endpoint}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        console.log(`✅ ${endpoint}: ${response.status} - Success`);
        if (response.data.data) {
          console.log(`   Data count: ${Array.isArray(response.data.data) ? response.data.data.length : 'Object'}`);
        }
      } catch (error) {
        console.log(`❌ ${endpoint}: ${error.response?.status || 'Network Error'} - ${error.response?.data?.message || error.message}`);
        
        if (error.response?.data?.error) {
          console.log(`   Error details: ${error.response.data.error}`);
        }
      }
    }

    // Step 3: Test with invalid token
    console.log('\n3️⃣ Testing with invalid token...');
    try {
      const response = await axios.get(`${API_BASE}/sop-templates`, {
        headers: { 'Authorization': `Bearer invalid-token` }
      });
      console.log(`❌ Invalid token accepted: ${response.status}`);
    } catch (error) {
      console.log(`✅ Invalid token rejected: ${error.response?.status} - ${error.response?.data?.message}`);
    }

    // Step 4: Test with no token
    console.log('\n4️⃣ Testing with no token...');
    try {
      const response = await axios.get(`${API_BASE}/sop-templates`);
      console.log(`❌ No token accepted: ${response.status}`);
    } catch (error) {
      console.log(`✅ No token rejected: ${error.response?.status} - ${error.response?.data?.message}`);
    }

  } catch (error) {
    console.log('❌ Test failed:', error.message);
  }
}

testAuthMiddleware();
