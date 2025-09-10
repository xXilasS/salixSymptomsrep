#!/usr/bin/env node

/**
 * 🧪 Test Setup Script
 * Verifies the symptom screening integration without requiring MongoDB
 */

const fs = require('fs');
const path = require('path');

console.log('🧪 Testing Symptom Screening Integration Setup\n');

// Test 1: Check if all required files exist
function testFileStructure() {
  console.log('📁 Testing file structure...');
  
  const requiredFiles = [
    'backend/.env',
    'backend/src/config/symptomScreeningDb.js',
    'backend/src/models/screening/User.js',
    'backend/src/models/screening/Tenant.js',
    'backend/src/controllers/symptomScreening.controller.js',
    'backend/src/routes/symptomScreening.routes.js',
    'frontend/src/components/SymptomScreening.tsx',
    'frontend/src/components/screening/ScreeningDashboard.tsx',
    'frontend/src/components/screening/ScreeningGuideList.tsx',
    'frontend/src/components/screening/ScreeningSession.tsx',
    'frontend/src/components/screening/ScreeningResults.tsx',
    'frontend/src/components/screening/ScreeningGuideBuilder.tsx',
    'scripts/setup-local-development.js',
    'scripts/create-sample-screening-guides.js'
  ];
  
  let allFilesExist = true;
  
  for (const file of requiredFiles) {
    const fullPath = path.join(__dirname, file);
    if (fs.existsSync(fullPath)) {
      console.log(`✅ ${file}`);
    } else {
      console.log(`❌ ${file} - MISSING`);
      allFilesExist = false;
    }
  }
  
  return allFilesExist;
}

// Test 2: Check if dependencies are available
function testDependencies() {
  console.log('\n📦 Testing dependencies...');
  
  const backendPackageJson = path.join(__dirname, 'backend', 'package.json');
  const frontendPackageJson = path.join(__dirname, 'frontend', 'package.json');
  
  if (!fs.existsSync(backendPackageJson)) {
    console.log('❌ Backend package.json not found');
    return false;
  }
  
  if (!fs.existsSync(frontendPackageJson)) {
    console.log('❌ Frontend package.json not found');
    return false;
  }
  
  console.log('✅ Package.json files exist');
  
  // Check if node_modules exist
  const backendNodeModules = path.join(__dirname, 'backend', 'node_modules');
  const frontendNodeModules = path.join(__dirname, 'frontend', 'node_modules');
  
  if (fs.existsSync(backendNodeModules)) {
    console.log('✅ Backend dependencies installed');
  } else {
    console.log('⚠️  Backend dependencies not installed (run: cd backend && npm install)');
  }
  
  if (fs.existsSync(frontendNodeModules)) {
    console.log('✅ Frontend dependencies installed');
  } else {
    console.log('⚠️  Frontend dependencies not installed (run: cd frontend && npm install)');
  }
  
  return true;
}

// Test 3: Check environment configuration
function testEnvironment() {
  console.log('\n🔧 Testing environment configuration...');
  
  const envFile = path.join(__dirname, 'backend', '.env');
  
  if (!fs.existsSync(envFile)) {
    console.log('❌ Environment file not found');
    return false;
  }
  
  const envContent = fs.readFileSync(envFile, 'utf8');
  
  const requiredVars = [
    'NODE_ENV',
    'PORT',
    'MONGODB_URI',
    'SYMPTOM_SCREENING_DB_URI',
    'JWT_SECRET',
    'ENABLE_SYMPTOM_SCREENING'
  ];
  
  let allVarsPresent = true;
  
  for (const varName of requiredVars) {
    if (envContent.includes(varName)) {
      console.log(`✅ ${varName}`);
    } else {
      console.log(`❌ ${varName} - MISSING`);
      allVarsPresent = false;
    }
  }
  
  return allVarsPresent;
}

// Test 4: Check if routes are properly integrated
function testRouteIntegration() {
  console.log('\n🛣️  Testing route integration...');
  
  const appFile = path.join(__dirname, 'backend', 'src', 'app.js');
  
  if (!fs.existsSync(appFile)) {
    console.log('❌ App.js not found');
    return false;
  }
  
  const appContent = fs.readFileSync(appFile, 'utf8');
  
  if (appContent.includes('symptomScreeningDb')) {
    console.log('✅ Symptom screening database import found');
  } else {
    console.log('❌ Symptom screening database import missing');
    return false;
  }
  
  if (appContent.includes('/api/symptom-screening')) {
    console.log('✅ Symptom screening routes found');
  } else {
    console.log('❌ Symptom screening routes missing');
    return false;
  }
  
  return true;
}

// Test 5: Check frontend integration
function testFrontendIntegration() {
  console.log('\n🌐 Testing frontend integration...');
  
  const appFile = path.join(__dirname, 'frontend', 'src', 'App.tsx');
  const sidebarFile = path.join(__dirname, 'frontend', 'src', 'components', 'Sidebar.tsx');
  
  if (!fs.existsSync(appFile)) {
    console.log('❌ Frontend App.tsx not found');
    return false;
  }
  
  if (!fs.existsSync(sidebarFile)) {
    console.log('❌ Sidebar.tsx not found');
    return false;
  }
  
  const appContent = fs.readFileSync(appFile, 'utf8');
  const sidebarContent = fs.readFileSync(sidebarFile, 'utf8');
  
  if (appContent.includes('SymptomScreening')) {
    console.log('✅ SymptomScreening component imported');
  } else {
    console.log('❌ SymptomScreening component import missing');
    return false;
  }
  
  if (appContent.includes('symptom-screening')) {
    console.log('✅ Symptom screening route found');
  } else {
    console.log('❌ Symptom screening route missing');
    return false;
  }
  
  if (sidebarContent.includes('symptom-screening')) {
    console.log('✅ Symptom screening in sidebar');
  } else {
    console.log('❌ Symptom screening sidebar entry missing');
    return false;
  }
  
  return true;
}

// Main test function
function runTests() {
  console.log('🧪 Running integration tests...\n');
  
  const tests = [
    { name: 'File Structure', fn: testFileStructure },
    { name: 'Dependencies', fn: testDependencies },
    { name: 'Environment', fn: testEnvironment },
    { name: 'Route Integration', fn: testRouteIntegration },
    { name: 'Frontend Integration', fn: testFrontendIntegration }
  ];
  
  let passedTests = 0;
  
  for (const test of tests) {
    try {
      const result = test.fn();
      if (result) {
        passedTests++;
      }
    } catch (error) {
      console.log(`❌ ${test.name} test failed:`, error.message);
    }
  }
  
  console.log('\n📊 Test Results:');
  console.log(`✅ Passed: ${passedTests}/${tests.length}`);
  console.log(`❌ Failed: ${tests.length - passedTests}/${tests.length}`);
  
  if (passedTests === tests.length) {
    console.log('\n🎉 All tests passed! The symptom screening integration is ready.');
    console.log('\n🚀 Next steps:');
    console.log('1. Start MongoDB');
    console.log('2. Install dependencies: cd backend && npm install && cd ../frontend && npm install');
    console.log('3. Run: node start-local.js');
  } else {
    console.log('\n⚠️  Some tests failed. Please check the issues above.');
  }
  
  return passedTests === tests.length;
}

// Run if called directly
if (require.main === module) {
  runTests();
}

module.exports = { runTests };
