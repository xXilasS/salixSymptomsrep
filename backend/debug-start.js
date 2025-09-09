#!/usr/bin/env node

/**
 * Debug startup script to identify Railway issues
 */

console.log('🔍 DEBUG STARTUP - Checking Railway environment');
console.log('Node.js version:', process.version);
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('PORT:', process.env.PORT);
console.log('Current directory:', process.cwd());

// Check environment variables
console.log('\n📋 Environment Variables:');
console.log('MONGODB_URI:', process.env.MONGODB_URI ? 'SET' : 'MISSING');
console.log('JWT_SECRET:', process.env.JWT_SECRET ? 'SET' : 'MISSING');

// Check critical dependencies
console.log('\n📦 Dependency Check:');
const criticalDeps = [
  'express', 'mongoose', 'cors', 'helmet', 'morgan', 'dotenv',
  'bcryptjs', 'jsonwebtoken', 'express-rate-limit', 'express-slow-down',
  'file-type', 'express-validator', 'hpp', 'winston'
];

let allDepsAvailable = true;
for (const dep of criticalDeps) {
  try {
    require.resolve(dep);
    console.log(`✅ ${dep}`);
  } catch (error) {
    console.log(`❌ ${dep} - MISSING`);
    allDepsAvailable = false;
  }
}

if (!allDepsAvailable) {
  console.log('\n🚨 Missing dependencies detected!');
  process.exit(1);
}

// Try to start a simple Express server
console.log('\n🚀 Starting simple Express server...');

try {
  const express = require('express');
  const app = express();
  const PORT = process.env.PORT || 3000;

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV,
      port: PORT,
      dependencies: 'all-loaded'
    });
  });

  app.get('/', (req, res) => {
    res.json({
      message: 'Salix SOP System - Debug Mode',
      status: 'running',
      timestamp: new Date().toISOString()
    });
  });

  const server = app.listen(PORT, () => {
    console.log(`✅ Debug server running on port ${PORT}`);
    console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
  });

  server.on('error', (err) => {
    console.error('❌ Server error:', err);
    process.exit(1);
  });

} catch (error) {
  console.error('❌ Failed to start server:', error);
  process.exit(1);
}
