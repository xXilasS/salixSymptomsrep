#!/usr/bin/env node

/**
 * 🔐 REAL AUTHENTICATION TESTER
 * 
 * Tests authentication with the real seeded data
 */

const axios = require('axios');

const API_BASE = 'http://localhost:3001/api';

async function testRealAuth() {
  try {
    console.log('🔐 Testing Real Authentication...\n');

    // Test 1: Login with admin credentials
    console.log('1️⃣ Testing admin login...');
    const loginResponse = await axios.post(`${API_BASE}/auth/login`, {
      email: 'admin@salix.com',
      password: 'admin123'
    });

    if (loginResponse.status === 200) {
      console.log('✅ Admin login successful!');
      console.log(`   Token: ${loginResponse.data.token.substring(0, 50)}...`);
      console.log(`   User: ${loginResponse.data.user.name} (${loginResponse.data.user.email})`);
      
      const token = loginResponse.data.token;

      // Test 2: Get SOP submissions with auth
      console.log('\n2️⃣ Testing authenticated SOP submissions request...');
      const submissionsResponse = await axios.get(`${API_BASE}/sop-submissions`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (submissionsResponse.status === 200) {
        console.log('✅ SOP submissions retrieved successfully!');
        console.log(`   Found: ${submissionsResponse.data.data?.length || 0} submissions`);
        
        if (submissionsResponse.data.data?.length > 0) {
          const sample = submissionsResponse.data.data[0];
          console.log(`   Sample: ${sample.status} - ${sample.formData?.submitterName || 'Unknown'}`);
        }
      } else {
        console.log('❌ Failed to get submissions:', submissionsResponse.status);
      }

      // Test 3: Get SOP templates with auth
      console.log('\n3️⃣ Testing authenticated SOP templates request...');
      const templatesResponse = await axios.get(`${API_BASE}/sop-templates`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (templatesResponse.status === 200) {
        console.log('✅ SOP templates retrieved successfully!');
        console.log(`   Found: ${templatesResponse.data.data?.length || 0} templates`);
        
        if (templatesResponse.data.data?.length > 0) {
          const heatPackTemplate = templatesResponse.data.data.find(t => 
            t.title.includes('Heat Pack') || t.title.includes('Temperature')
          );
          
          if (heatPackTemplate) {
            console.log(`   ✅ Heat Pack Template found: ${heatPackTemplate.title}`);
            console.log(`      Document Number: ${heatPackTemplate.documentNumber}`);
            console.log(`      Category: ${heatPackTemplate.category}`);
          } else {
            console.log('   ⚠️  Heat Pack Template not found in results');
          }
        }
      } else {
        console.log('❌ Failed to get templates:', templatesResponse.status);
      }

      // Test 4: Get dashboard stats with auth
      console.log('\n4️⃣ Testing authenticated dashboard stats...');
      const statsResponse = await axios.get(`${API_BASE}/admin/stats`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (statsResponse.status === 200) {
        console.log('✅ Dashboard stats retrieved successfully!');
        console.log(`   Stats: ${JSON.stringify(statsResponse.data.data, null, 2)}`);
      } else {
        console.log('❌ Failed to get dashboard stats:', statsResponse.status);
      }

    } else {
      console.log('❌ Admin login failed:', loginResponse.status);
    }

  } catch (error) {
    if (error.response) {
      console.log(`❌ API Error: ${error.response.status} - ${error.response.data?.message || error.response.statusText}`);
    } else {
      console.log('❌ Network Error:', error.message);
    }
  }
}

// Test other users too
async function testOtherUsers() {
  console.log('\n🔐 Testing Other User Logins...\n');

  const testUsers = [
    { email: 'john@salix.com', password: 'password123', name: 'John (QA)' },
    { email: 'jane@salix.com', password: 'password123', name: 'Jane (Manager)' },
    { email: 'mike@salix.com', password: 'password123', name: 'Mike (Inspector)' }
  ];

  for (const user of testUsers) {
    try {
      console.log(`Testing ${user.name}...`);
      const response = await axios.post(`${API_BASE}/auth/login`, {
        email: user.email,
        password: user.password
      });

      if (response.status === 200) {
        console.log(`✅ ${user.name} login successful!`);
        console.log(`   Role: ${response.data.user.role}`);
      } else {
        console.log(`❌ ${user.name} login failed:`, response.status);
      }
    } catch (error) {
      console.log(`❌ ${user.name} login error:`, error.response?.status || error.message);
    }
  }
}

async function runAllTests() {
  await testRealAuth();
  await testOtherUsers();
  
  console.log('\n🎉 Authentication testing complete!');
  console.log('\n📋 Next Steps:');
  console.log('   1. Refresh your frontend browser');
  console.log('   2. Try logging in with: admin@salix.com / admin123');
  console.log('   3. Check if dashboard shows real data (not mock)');
  console.log('   4. Try submitting a Heat Pack Temperature Log SOP');
}

runAllTests();
