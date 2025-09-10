#!/usr/bin/env node

/**
 * 🚀 Local Development Startup Script
 * Checks prerequisites and starts both backend and frontend
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('🚀 Salix SOP with Symptom Screening - Local Development Startup\n');

// Check if MongoDB is running
async function checkMongoDB() {
  console.log('🔍 Checking MongoDB connection...');
  
  try {
    const mongoose = require('mongoose');
    await mongoose.connect('mongodb://localhost:27017/test', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 3000
    });
    await mongoose.disconnect();
    console.log('✅ MongoDB is running');
    return true;
  } catch (error) {
    console.log('❌ MongoDB is not running or not accessible');
    console.log('   Please start MongoDB first:');
    console.log('   - Windows: Start MongoDB service or run mongod.exe');
    console.log('   - macOS: brew services start mongodb-community');
    console.log('   - Linux: sudo systemctl start mongod');
    return false;
  }
}

// Check if dependencies are installed
function checkDependencies() {
  console.log('📦 Checking dependencies...');
  
  const backendNodeModules = path.join(__dirname, 'backend', 'node_modules');
  const frontendNodeModules = path.join(__dirname, 'frontend', 'node_modules');
  
  if (!fs.existsSync(backendNodeModules)) {
    console.log('❌ Backend dependencies not installed');
    console.log('   Run: cd backend && npm install');
    return false;
  }
  
  if (!fs.existsSync(frontendNodeModules)) {
    console.log('❌ Frontend dependencies not installed');
    console.log('   Run: cd frontend && npm install');
    return false;
  }
  
  console.log('✅ Dependencies are installed');
  return true;
}

// Check if environment file exists
function checkEnvironment() {
  console.log('🔧 Checking environment configuration...');
  
  const envFile = path.join(__dirname, 'backend', '.env');
  
  if (!fs.existsSync(envFile)) {
    console.log('❌ Environment file not found');
    console.log('   Expected: backend/.env');
    return false;
  }
  
  console.log('✅ Environment file found');
  return true;
}

// Run setup script
async function runSetup() {
  console.log('🔧 Running database setup...');
  
  return new Promise((resolve, reject) => {
    const setupScript = spawn('node', ['scripts/setup-local-development.js'], {
      cwd: __dirname,
      stdio: 'inherit'
    });
    
    setupScript.on('close', (code) => {
      if (code === 0) {
        console.log('✅ Database setup completed');
        resolve(true);
      } else {
        console.log('❌ Database setup failed');
        resolve(false);
      }
    });
    
    setupScript.on('error', (error) => {
      console.error('❌ Error running setup:', error.message);
      resolve(false);
    });
  });
}

// Start backend server
function startBackend() {
  console.log('🖥️  Starting backend server...');
  
  const backend = spawn('npm', ['run', 'dev'], {
    cwd: path.join(__dirname, 'backend'),
    stdio: 'inherit',
    shell: true
  });
  
  backend.on('error', (error) => {
    console.error('❌ Error starting backend:', error.message);
  });
  
  return backend;
}

// Start frontend server
function startFrontend() {
  console.log('🌐 Starting frontend server...');
  
  // Wait a bit for backend to start
  setTimeout(() => {
    const frontend = spawn('npm', ['run', 'dev'], {
      cwd: path.join(__dirname, 'frontend'),
      stdio: 'inherit',
      shell: true
    });
    
    frontend.on('error', (error) => {
      console.error('❌ Error starting frontend:', error.message);
    });
    
    return frontend;
  }, 3000);
}

// Main startup function
async function main() {
  try {
    // Check prerequisites
    const mongoOk = await checkMongoDB();
    if (!mongoOk) {
      process.exit(1);
    }
    
    const depsOk = checkDependencies();
    if (!depsOk) {
      process.exit(1);
    }
    
    const envOk = checkEnvironment();
    if (!envOk) {
      process.exit(1);
    }
    
    // Run setup
    console.log('\n🔧 Setting up databases...');
    const setupOk = await runSetup();
    if (!setupOk) {
      console.log('⚠️  Setup failed, but continuing anyway...');
    }
    
    // Start servers
    console.log('\n🚀 Starting development servers...\n');
    
    const backend = startBackend();
    startFrontend();
    
    // Handle graceful shutdown
    process.on('SIGINT', () => {
      console.log('\n🛑 Shutting down servers...');
      backend.kill('SIGINT');
      process.exit(0);
    });
    
    console.log('\n📋 Development servers starting...');
    console.log('🖥️  Backend: http://localhost:5000');
    console.log('🌐 Frontend: http://localhost:3000');
    console.log('\n🔑 Login credentials:');
    console.log('   Admin: admin@salix.local / Admin123!');
    console.log('   QA: qa@salix.local / QA123!');
    console.log('   Safety: safety@salix.local / Safety123!');
    console.log('   Worker: worker@salix.local / Worker123!');
    console.log('\n💡 Navigate to "Symptom Screening" in the sidebar to test the new features!');
    console.log('\n⏹️  Press Ctrl+C to stop all servers');
    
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
