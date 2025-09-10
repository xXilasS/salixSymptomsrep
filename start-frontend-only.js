#!/usr/bin/env node

/**
 * 🌐 Frontend-Only Development Startup
 * Starts just the frontend with mock data - no backend or database required
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('🌐 Salix SOP - Frontend-Only Development Mode\n');

// Check if frontend dependencies are installed
function checkFrontendDependencies() {
  console.log('📦 Checking frontend dependencies...');
  
  const frontendNodeModules = path.join(__dirname, 'frontend', 'node_modules');
  
  if (!fs.existsSync(frontendNodeModules)) {
    console.log('❌ Frontend dependencies not installed');
    console.log('   Installing dependencies...');
    
    return new Promise((resolve, reject) => {
      const install = spawn('npm', ['install'], {
        cwd: path.join(__dirname, 'frontend'),
        stdio: 'inherit',
        shell: true
      });
      
      install.on('close', (code) => {
        if (code === 0) {
          console.log('✅ Frontend dependencies installed');
          resolve(true);
        } else {
          console.log('❌ Failed to install frontend dependencies');
          resolve(false);
        }
      });
      
      install.on('error', (error) => {
        console.error('❌ Error installing dependencies:', error.message);
        resolve(false);
      });
    });
  }
  
  console.log('✅ Frontend dependencies are installed');
  return Promise.resolve(true);
}

// Start frontend server
function startFrontend() {
  console.log('🌐 Starting frontend development server...\n');
  
  const frontend = spawn('npm', ['run', 'dev'], {
    cwd: path.join(__dirname, 'frontend'),
    stdio: 'inherit',
    shell: true
  });
  
  frontend.on('error', (error) => {
    console.error('❌ Error starting frontend:', error.message);
  });
  
  return frontend;
}

// Main startup function
async function main() {
  try {
    console.log('🚀 Starting frontend-only development mode...\n');
    
    // Check and install dependencies if needed
    const depsOk = await checkFrontendDependencies();
    if (!depsOk) {
      console.log('❌ Failed to install dependencies');
      process.exit(1);
    }
    
    // Start frontend
    const frontend = startFrontend();
    
    // Handle graceful shutdown
    process.on('SIGINT', () => {
      console.log('\n🛑 Shutting down frontend server...');
      frontend.kill('SIGINT');
      process.exit(0);
    });
    
    console.log('📋 Frontend-Only Development Mode Active');
    console.log('🌐 Frontend: http://localhost:5174 (or next available port)');
    console.log('🧪 Mock Data: Enabled');
    console.log('🔑 Auto-Login: Enabled (Admin user)');
    console.log('\n💡 Features available:');
    console.log('   ✅ Symptom Screening (full functionality with mock data)');
    console.log('   ✅ User role switching (yellow banner at top)');
    console.log('   ✅ All screening guides and workflows');
    console.log('   ✅ Dashboard analytics');
    console.log('   ✅ Session management');
    console.log('   ⚠️  SOP Forms (limited - no backend)');
    console.log('\n🎯 Navigate to "Symptom Screening" in the sidebar to test!');
    console.log('\n⏹️  Press Ctrl+C to stop the server');
    
  } catch (error) {
    console.error('❌ Startup failed:', error.message);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = { main };
