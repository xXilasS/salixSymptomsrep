#!/bin/bash

# 🚀 Salix SOP System - Production Build Script
# Senior Engineer Approach: Systematic, Robust, Fail-Safe

set -e  # Exit on any error

echo "🔧 Starting systematic build process..."

# Step 1: Environment Validation
echo "📋 Step 1: Environment Validation"
node --version
npm --version
echo "✅ Node.js environment validated"

# Step 2: Clean Previous Builds (Docker-safe)
echo "📋 Step 2: Cleaning previous builds"
# Skip cache cleanup in Docker environments to avoid EBUSY errors
if [ ! -f /.dockerenv ]; then
  rm -rf node_modules/.cache || true
  rm -rf backend/node_modules/.cache || true
  rm -rf frontend/node_modules/.cache || true
fi
rm -rf frontend/dist || true
echo "✅ Previous builds cleaned"

# Step 3: Install Root Dependencies
echo "📋 Step 3: Installing root dependencies"
npm ci --production=false
echo "✅ Root dependencies installed"

# Step 4: Install Backend Dependencies
echo "📋 Step 4: Installing backend dependencies"
cd backend
npm ci --production=false
echo "✅ Backend dependencies installed"
cd ..

# Step 5: Install Frontend Dependencies
echo "📋 Step 5: Installing frontend dependencies"
cd frontend
npm ci --production=false
echo "✅ Frontend dependencies installed"

# Step 6: Build Frontend
echo "📋 Step 6: Building frontend"
npm run build
echo "✅ Frontend built successfully"
cd ..

# Step 7: Verify Build Artifacts
echo "📋 Step 7: Verifying build artifacts"
if [ ! -d "frontend/dist" ]; then
    echo "❌ Frontend build failed - dist directory not found"
    exit 1
fi

if [ ! -f "frontend/dist/index.html" ]; then
    echo "❌ Frontend build failed - index.html not found"
    exit 1
fi

echo "✅ Build artifacts verified"

# Step 8: Backend Dependency Verification
echo "📋 Step 8: Backend dependency verification"
cd backend
if ! node -e "require('express-rate-limit')"; then
    echo "❌ Critical dependency missing: express-rate-limit"
    exit 1
fi

echo "✅ Backend dependencies verified"
cd ..

echo "🎉 Build completed successfully!"
