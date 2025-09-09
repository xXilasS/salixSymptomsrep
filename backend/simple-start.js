#!/usr/bin/env node

/**
 * Simple Production Start - Bypass validation for debugging
 */

console.log('🚀 Simple startup - bypassing validation');
console.log('Node.js version:', process.version);
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('PORT:', process.env.PORT);
console.log('Current directory:', process.cwd());

// Add error handlers before starting
process.on('uncaughtException', (error) => {
  console.error('🚨 UNCAUGHT EXCEPTION:', error.message);
  console.error('Stack:', error.stack);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('🚨 UNHANDLED REJECTION at:', promise);
  console.error('Reason:', reason);
  process.exit(1);
});

// Start the server directly
console.log('🔧 Starting working-server.js directly...');

try {
  require('./working-server.js');
  console.log('✅ working-server.js loaded successfully');
} catch (error) {
  console.error('🚨 Server startup failed:', error.message);
  console.error('Stack trace:', error.stack);
  console.error('Error code:', error.code);
  process.exit(1);
}
