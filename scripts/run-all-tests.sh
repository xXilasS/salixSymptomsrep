#!/bin/bash

# 🚀 COMPREHENSIVE TEST EXECUTION SCRIPT
# Runs all tests for the Salix SOP system with quality gates

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Test results tracking
BACKEND_UNIT_PASSED=false
BACKEND_INTEGRATION_PASSED=false
FRONTEND_UNIT_PASSED=false
FRONTEND_COMPONENTS_PASSED=false
E2E_PASSED=false
COVERAGE_BACKEND_PASSED=false
COVERAGE_FRONTEND_PASSED=false

echo -e "${BLUE}🚀 Starting Comprehensive Test Suite for Salix SOP System${NC}"
echo "=================================================================="

# Function to print section headers
print_section() {
    echo ""
    echo -e "${BLUE}$1${NC}"
    echo "----------------------------------------"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check coverage threshold
check_coverage() {
    local coverage_file=$1
    local threshold=$2
    local component=$3
    
    if [ -f "$coverage_file" ]; then
        local coverage=$(grep -o '[0-9]*\.[0-9]*%' "$coverage_file" | head -1 | sed 's/%//')
        if (( $(echo "$coverage >= $threshold" | bc -l) )); then
            echo -e "${GREEN}✅ $component coverage: $coverage% (≥$threshold% required)${NC}"
            return 0
        else
            echo -e "${RED}❌ $component coverage: $coverage% (≥$threshold% required)${NC}"
            return 1
        fi
    else
        echo -e "${RED}❌ Coverage file not found: $coverage_file${NC}"
        return 1
    fi
}

# Check prerequisites
print_section "🔍 Checking Prerequisites"

if ! command_exists node; then
    echo -e "${RED}❌ Node.js is not installed${NC}"
    exit 1
fi

if ! command_exists npm; then
    echo -e "${RED}❌ npm is not installed${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Node.js $(node --version) found${NC}"
echo -e "${GREEN}✅ npm $(npm --version) found${NC}"

# Check if MongoDB is running (for integration tests)
if command_exists mongod; then
    if pgrep mongod > /dev/null; then
        echo -e "${GREEN}✅ MongoDB is running${NC}"
    else
        echo -e "${YELLOW}⚠️  MongoDB not running - starting Docker container${NC}"
        docker run -d --name test-mongo -p 27017:27017 mongo:6.0 || true
        sleep 5
    fi
else
    echo -e "${YELLOW}⚠️  MongoDB not found locally - using Docker${NC}"
    docker run -d --name test-mongo -p 27017:27017 mongo:6.0 || true
    sleep 5
fi

# ===== BACKEND TESTS =====
print_section "🔧 Backend Tests"

cd backend

echo "Installing backend dependencies..."
npm ci

echo "Running backend linting..."
if npm run lint; then
    echo -e "${GREEN}✅ Backend linting passed${NC}"
else
    echo -e "${RED}❌ Backend linting failed${NC}"
    exit 1
fi

echo "Running backend unit tests..."
if npm run test:unit; then
    echo -e "${GREEN}✅ Backend unit tests passed${NC}"
    BACKEND_UNIT_PASSED=true
else
    echo -e "${RED}❌ Backend unit tests failed${NC}"
    exit 1
fi

echo "Running backend integration tests..."
if npm run test:integration; then
    echo -e "${GREEN}✅ Backend integration tests passed${NC}"
    BACKEND_INTEGRATION_PASSED=true
else
    echo -e "${RED}❌ Backend integration tests failed${NC}"
    exit 1
fi

echo "Generating backend coverage report..."
if npm run test:coverage; then
    echo -e "${GREEN}✅ Backend coverage report generated${NC}"
    if check_coverage "coverage/lcov-report/index.html" 95 "Backend"; then
        COVERAGE_BACKEND_PASSED=true
    fi
else
    echo -e "${RED}❌ Backend coverage generation failed${NC}"
    exit 1
fi

cd ..

# ===== FRONTEND TESTS =====
print_section "⚛️ Frontend Tests"

cd frontend

echo "Installing frontend dependencies..."
npm ci

echo "Running TypeScript type checking..."
if npm run type-check; then
    echo -e "${GREEN}✅ TypeScript type checking passed${NC}"
else
    echo -e "${RED}❌ TypeScript type checking failed${NC}"
    exit 1
fi

echo "Running frontend linting..."
if npm run lint; then
    echo -e "${GREEN}✅ Frontend linting passed${NC}"
else
    echo -e "${RED}❌ Frontend linting failed${NC}"
    exit 1
fi

echo "Running frontend unit tests..."
if npm run test:unit; then
    echo -e "${GREEN}✅ Frontend unit tests passed${NC}"
    FRONTEND_UNIT_PASSED=true
else
    echo -e "${RED}❌ Frontend unit tests failed${NC}"
    exit 1
fi

echo "Running frontend component tests..."
if npm run test:components; then
    echo -e "${GREEN}✅ Frontend component tests passed${NC}"
    FRONTEND_COMPONENTS_PASSED=true
else
    echo -e "${RED}❌ Frontend component tests failed${NC}"
    exit 1
fi

echo "Generating frontend coverage report..."
if npm run test:coverage; then
    echo -e "${GREEN}✅ Frontend coverage report generated${NC}"
    if check_coverage "coverage/lcov-report/index.html" 90 "Frontend"; then
        COVERAGE_FRONTEND_PASSED=true
    fi
else
    echo -e "${RED}❌ Frontend coverage generation failed${NC}"
    exit 1
fi

cd ..

# ===== END-TO-END TESTS =====
print_section "🎭 End-to-End Tests"

echo "Building frontend for E2E tests..."
cd frontend
npm run build
cd ..

echo "Starting backend server for E2E tests..."
cd backend
npm start &
BACKEND_PID=$!
sleep 10
cd ..

echo "Starting frontend server for E2E tests..."
cd frontend
npm run preview &
FRONTEND_PID=$!
sleep 5

echo "Running Cypress E2E tests..."
if npm run cypress:run; then
    echo -e "${GREEN}✅ E2E tests passed${NC}"
    E2E_PASSED=true
else
    echo -e "${RED}❌ E2E tests failed${NC}"
    # Don't exit here, let's clean up first
fi

# Cleanup servers
echo "Cleaning up test servers..."
kill $BACKEND_PID 2>/dev/null || true
kill $FRONTEND_PID 2>/dev/null || true

cd ..

# ===== SECURITY TESTS =====
print_section "🔒 Security Tests"

echo "Running backend security audit..."
cd backend
if npm run security:audit; then
    echo -e "${GREEN}✅ Backend security audit passed${NC}"
else
    echo -e "${YELLOW}⚠️  Backend security audit found issues${NC}"
fi

echo "Running security tests..."
if npm run security:test; then
    echo -e "${GREEN}✅ Security tests passed${NC}"
else
    echo -e "${RED}❌ Security tests failed${NC}"
fi

cd ..

echo "Running frontend security audit..."
cd frontend
if npm audit --audit-level=moderate; then
    echo -e "${GREEN}✅ Frontend security audit passed${NC}"
else
    echo -e "${YELLOW}⚠️  Frontend security audit found issues${NC}"
fi

cd ..

# ===== QUALITY GATES =====
print_section "🚪 Quality Gates Summary"

echo "Test Results:"
echo "============="

if [ "$BACKEND_UNIT_PASSED" = true ]; then
    echo -e "${GREEN}✅ Backend Unit Tests${NC}"
else
    echo -e "${RED}❌ Backend Unit Tests${NC}"
fi

if [ "$BACKEND_INTEGRATION_PASSED" = true ]; then
    echo -e "${GREEN}✅ Backend Integration Tests${NC}"
else
    echo -e "${RED}❌ Backend Integration Tests${NC}"
fi

if [ "$FRONTEND_UNIT_PASSED" = true ]; then
    echo -e "${GREEN}✅ Frontend Unit Tests${NC}"
else
    echo -e "${RED}❌ Frontend Unit Tests${NC}"
fi

if [ "$FRONTEND_COMPONENTS_PASSED" = true ]; then
    echo -e "${GREEN}✅ Frontend Component Tests${NC}"
else
    echo -e "${RED}❌ Frontend Component Tests${NC}"
fi

if [ "$E2E_PASSED" = true ]; then
    echo -e "${GREEN}✅ End-to-End Tests${NC}"
else
    echo -e "${RED}❌ End-to-End Tests${NC}"
fi

echo ""
echo "Coverage Results:"
echo "================"

if [ "$COVERAGE_BACKEND_PASSED" = true ]; then
    echo -e "${GREEN}✅ Backend Coverage ≥95%${NC}"
else
    echo -e "${RED}❌ Backend Coverage <95%${NC}"
fi

if [ "$COVERAGE_FRONTEND_PASSED" = true ]; then
    echo -e "${GREEN}✅ Frontend Coverage ≥90%${NC}"
else
    echo -e "${RED}❌ Frontend Coverage <90%${NC}"
fi

# Final quality gate check
ALL_TESTS_PASSED=true

if [ "$BACKEND_UNIT_PASSED" != true ] || \
   [ "$BACKEND_INTEGRATION_PASSED" != true ] || \
   [ "$FRONTEND_UNIT_PASSED" != true ] || \
   [ "$FRONTEND_COMPONENTS_PASSED" != true ] || \
   [ "$E2E_PASSED" != true ] || \
   [ "$COVERAGE_BACKEND_PASSED" != true ] || \
   [ "$COVERAGE_FRONTEND_PASSED" != true ]; then
    ALL_TESTS_PASSED=false
fi

echo ""
echo "=================================================================="

if [ "$ALL_TESTS_PASSED" = true ]; then
    echo -e "${GREEN}🎉 ALL QUALITY GATES PASSED! 🎉${NC}"
    echo -e "${GREEN}✅ System is ready for deployment${NC}"
    exit 0
else
    echo -e "${RED}❌ QUALITY GATES FAILED${NC}"
    echo -e "${RED}🚫 System is NOT ready for deployment${NC}"
    exit 1
fi
