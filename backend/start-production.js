#!/usr/bin/env node

/**
 * 🚀 Production Start Script - Senior Engineer Approach
 * Validates environment and dependencies before starting server
 */

const fs = require('fs');
const path = require('path');

console.log('🔧 Production startup validation...');

// Step 1: Environment Validation
console.log('📋 Step 1: Environment validation');
console.log('Node.js version:', process.version);
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('Current directory:', process.cwd());

// Step 2: Critical Dependency Validation
console.log('📋 Step 2: Critical dependency validation');

const criticalDependencies = [
  'express',
  'express-rate-limit', 
  'express-slow-down',
  'mongoose',
  'cors',
  'helmet',
  'morgan',
  'dotenv',
  'bcryptjs',
  'jsonwebtoken'
];

let missingDependencies = [];

for (const dep of criticalDependencies) {
  try {
    require.resolve(dep);
    console.log(`✅ ${dep}`);
  } catch (error) {
    console.log(`❌ ${dep} - MISSING`);
    missingDependencies.push(dep);
  }
}

if (missingDependencies.length > 0) {
  console.error('🚨 CRITICAL: Missing dependencies detected!');
  console.error('Missing:', missingDependencies.join(', '));
  console.error('🔧 Attempting emergency dependency installation...');
  
  const { execSync } = require('child_process');
  try {
    execSync('npm ci --production=false', { stdio: 'inherit' });
    console.log('✅ Emergency installation completed');
  } catch (error) {
    console.error('❌ Emergency installation failed');
    process.exit(1);
  }
}

// Step 3: Frontend Build Validation (Production)
if (process.env.NODE_ENV === 'production') {
  console.log('📋 Step 3: Frontend build validation');
  const frontendDistPath = path.join(__dirname, '../frontend/dist');
  const indexPath = path.join(frontendDistPath, 'index.html');

  if (!fs.existsSync(frontendDistPath)) {
    console.error('❌ Frontend dist directory not found at:', frontendDistPath);
    console.log('📁 Available directories:', fs.readdirSync(path.join(__dirname, '..')));
    process.exit(1);
  }

  if (!fs.existsSync(indexPath)) {
    console.error('❌ Frontend index.html not found at:', indexPath);
    console.log('📁 Dist contents:', fs.readdirSync(frontendDistPath));
    process.exit(1);
  }

  console.log('✅ Frontend build artifacts validated');
  console.log('📊 Frontend dist size:', fs.readdirSync(frontendDistPath).length, 'files');
}

// Step 4: Start the actual server
console.log('📋 Step 4: Starting server');
console.log('🚀 All validations passed - starting working-server.js');

try {
  require('./working-server.js');
} catch (error) {
  console.error('🚨 Server startup failed:', error.message);
  console.error('Stack trace:', error.stack);
  process.exit(1);
}
