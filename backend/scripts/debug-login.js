#!/usr/bin/env node

/**
 * 🔍 LOGIN DEBUG SCRIPT
 * 
 * Debug the login process to see why it's using dev mode
 */

const axios = require('axios');
const jwt = require('jsonwebtoken');

const API_BASE = 'http://localhost:3001/api';

async function debugLogin() {
  try {
    console.log('🔍 Debugging Login Process...\n');

    // Test login
    console.log('1️⃣ Attempting login...');
    const loginResponse = await axios.post(`${API_BASE}/auth/login`, {
      email: 'admin@salix.com',
      password: 'admin123'
    });

    console.log('📊 Login Response:');
    console.log(`   Status: ${loginResponse.status}`);
    console.log(`   Success: ${loginResponse.data.success}`);
    console.log(`   User: ${JSON.stringify(loginResponse.data.user, null, 2)}`);
    
    if (loginResponse.data.token) {
      console.log(`   Token: ${loginResponse.data.token.substring(0, 100)}...`);
      
      // Decode the JWT token to see what's inside
      console.log('\n2️⃣ Decoding JWT Token...');
      try {
        const decoded = jwt.decode(loginResponse.data.token);
        console.log('📋 Token Payload:');
        console.log(JSON.stringify(decoded, null, 2));
        
        if (decoded.id === 'dev-admin-id') {
          console.log('\n⚠️  ISSUE FOUND: Token contains dev-admin-id!');
          console.log('   This triggers development mode in auth middleware');
          console.log('   The login should return a real MongoDB ObjectId');
        } else {
          console.log('\n✅ Token contains real user ID:', decoded.id);
        }
      } catch (error) {
        console.log('❌ Failed to decode token:', error.message);
      }
    }

    // Test what happens when we use this token
    console.log('\n3️⃣ Testing token with protected endpoint...');
    const token = loginResponse.data.token;
    
    try {
      const testResponse = await axios.get(`${API_BASE}/sop-templates`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      console.log('✅ Templates request successful');
    } catch (error) {
      console.log('❌ Templates request failed:', error.response?.status, error.response?.data?.message);
    }

  } catch (error) {
    if (error.response) {
      console.log(`❌ Login failed: ${error.response.status} - ${error.response.data?.message || error.response.statusText}`);
    } else {
      console.log('❌ Network Error:', error.message);
    }
  }
}

debugLogin();
