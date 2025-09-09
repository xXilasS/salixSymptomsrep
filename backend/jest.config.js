/**
 * Jest Configuration for Enterprise-Grade Backend Testing
 * Configured for mission-critical SOP system with 95%+ coverage requirements
 */

module.exports = {
  // Test environment
  testEnvironment: 'node',

  // Global setup and teardown for database
  globalSetup: '<rootDir>/tests/globalSetup.js',
  globalTeardown: '<rootDir>/tests/globalTeardown.js',

  // Test discovery
  roots: ['<rootDir>/src', '<rootDir>/tests'],
  testMatch: [
    '**/__tests__/**/*.js',
    '**/?(*.)+(spec|test).js'
  ],

  // Coverage collection - Enterprise requirements
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/**/*.test.js',
    '!src/config/**',
    '!src/server.js', // Entry point excluded
    '!**/node_modules/**',
    '!**/*.config.js'
  ],

  // Coverage reporting
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html', 'json-summary'],

  // Enterprise coverage thresholds - Mission critical system
  coverageThreshold: {
    global: {
      branches: 95,
      functions: 95,
      lines: 95,
      statements: 95
    },
    // Critical path requirements
    'src/controllers/sopSubmission.controller.js': {
      branches: 98,
      functions: 98,
      lines: 98,
      statements: 98
    },
    'src/services/templateResolution.service.js': {
      branches: 98,
      functions: 98,
      lines: 98,
      statements: 98
    },
    'src/middleware/auth.js': {
      branches: 95,
      functions: 95,
      lines: 95,
      statements: 95
    }
  },

  // Test setup and configuration
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  testTimeout: 30000, // Increased for integration tests
  verbose: true,
  forceExit: true,
  clearMocks: true,
  resetMocks: true,
  restoreMocks: true,

  // Test organization
  testPathIgnorePatterns: [
    '/node_modules/',
    '/coverage/',
    '/dist/'
  ],

  // Performance and reliability
  maxWorkers: 1, // Use single worker to avoid connection issues
  detectOpenHandles: false, // Disable for now due to MongoDB connections
  detectLeaks: false, // Disable for now

  // Reporting
  reporters: [
    'default'
    // Note: jest-junit can be added when needed for CI/CD
    // ['jest-junit', { ... }]
  ]
};
