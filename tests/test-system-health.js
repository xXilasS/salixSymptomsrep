#!/usr/bin/env node

/**
 * 🚀 SYSTEM HEALTH CHECK
 * Tests that both frontend and backend are working properly
 */

const axios = require('axios');

const BACKEND_URL = 'http://localhost:3001';
const FRONTEND_URL = 'http://localhost:5173';

async function testBackendHealth() {
  try {
    console.log('🔍 Testing backend health...');
    const response = await axios.get(`${BACKEND_URL}/api/health`);
    
    if (response.status === 200 && response.data.status === 'OK') {
      console.log('✅ Backend health check passed');
      console.log(`   Database: ${response.data.database}`);
      console.log(`   Environment: ${response.data.environment}`);
      console.log(`   Uptime: ${Math.round(response.data.uptime)}s`);
      return true;
    } else {
      console.log('❌ Backend health check failed');
      return false;
    }
  } catch (error) {
    console.log('❌ Backend health check failed:', error.message);
    return false;
  }
}

async function testFrontendHealth() {
  try {
    console.log('🔍 Testing frontend health...');
    const response = await axios.get(FRONTEND_URL);
    
    if (response.status === 200) {
      console.log('✅ Frontend health check passed');
      return true;
    } else {
      console.log('❌ Frontend health check failed');
      return false;
    }
  } catch (error) {
    console.log('❌ Frontend health check failed:', error.message);
    return false;
  }
}

async function testAPIEndpoints() {
  try {
    console.log('🔍 Testing API endpoints...');
    
    // Test auth endpoints (should return 401 without token)
    const authResponse = await axios.get(`${BACKEND_URL}/api/users`, {
      validateStatus: () => true // Don't throw on 401
    });
    
    if (authResponse.status === 401) {
      console.log('✅ Auth protection working (401 as expected)');
      return true;
    } else {
      console.log('❌ Auth protection not working');
      return false;
    }
  } catch (error) {
    console.log('❌ API endpoint test failed:', error.message);
    return false;
  }
}

async function runHealthCheck() {
  console.log('🚀 SALIX SOP SYSTEM HEALTH CHECK');
  console.log('================================');
  
  const backendOk = await testBackendHealth();
  const frontendOk = await testFrontendHealth();
  const apiOk = await testAPIEndpoints();
  
  console.log('\n📊 HEALTH CHECK SUMMARY');
  console.log('=======================');
  console.log(`Backend:  ${backendOk ? '✅ HEALTHY' : '❌ UNHEALTHY'}`);
  console.log(`Frontend: ${frontendOk ? '✅ HEALTHY' : '❌ UNHEALTHY'}`);
  console.log(`API:      ${apiOk ? '✅ HEALTHY' : '❌ UNHEALTHY'}`);
  
  if (backendOk && frontendOk && apiOk) {
    console.log('\n🎉 SYSTEM IS FULLY OPERATIONAL!');
    console.log(`🌐 Frontend: ${FRONTEND_URL}`);
    console.log(`🔧 Backend:  ${BACKEND_URL}/api`);
    process.exit(0);
  } else {
    console.log('\n⚠️  SYSTEM HAS ISSUES - CHECK LOGS ABOVE');
    process.exit(1);
  }
}

// Run the health check
runHealthCheck().catch(error => {
  console.error('❌ Health check failed:', error);
  process.exit(1);
});
