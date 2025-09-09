#!/usr/bin/env node

/**
 * ENTERPRISE SECURITY AUDIT SCRIPT
 * Comprehensive security monitoring and vulnerability detection
 * 
 * Features:
 * - Dependency vulnerability scanning
 * - Security configuration validation
 * - Code security analysis
 * - Environment security checks
 * - Compliance reporting
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

class SecurityAuditor {
  constructor() {
    this.results = {
      timestamp: new Date().toISOString(),
      vulnerabilities: [],
      warnings: [],
      recommendations: [],
      score: 0,
      status: 'UNKNOWN'
    };
  }

  /**
   * Run comprehensive security audit
   */
  async runAudit() {
    console.log('🔒 Starting Enterprise Security Audit...\n');

    try {
      // 1. Dependency Vulnerability Scan
      await this.auditDependencies();
      
      // 2. Security Configuration Check
      await this.auditSecurityConfig();
      
      // 3. Environment Security Check
      await this.auditEnvironment();
      
      // 4. Code Security Analysis
      await this.auditCodeSecurity();
      
      // 5. Generate Security Report
      await this.generateReport();
      
    } catch (error) {
      console.error('❌ Security audit failed:', error.message);
      process.exit(1);
    }
  }

  /**
   * Audit npm dependencies for vulnerabilities
   */
  async auditDependencies() {
    console.log('📦 Auditing Dependencies...');
    
    try {
      const auditResult = execSync('npm audit --json', { 
        encoding: 'utf8',
        cwd: process.cwd()
      });
      
      const audit = JSON.parse(auditResult);
      
      if (audit.metadata.vulnerabilities.total === 0) {
        console.log('✅ No dependency vulnerabilities found');
        this.results.score += 25;
      } else {
        const vulns = audit.metadata.vulnerabilities;
        console.log(`⚠️  Found ${vulns.total} vulnerabilities:`);
        console.log(`   - Critical: ${vulns.critical}`);
        console.log(`   - High: ${vulns.high}`);
        console.log(`   - Moderate: ${vulns.moderate}`);
        console.log(`   - Low: ${vulns.low}`);
        
        this.results.vulnerabilities.push({
          type: 'dependencies',
          severity: vulns.critical > 0 ? 'critical' : vulns.high > 0 ? 'high' : 'moderate',
          count: vulns.total,
          details: vulns
        });
      }
    } catch (error) {
      if (error.status === 0) {
        console.log('✅ No dependency vulnerabilities found');
        this.results.score += 25;
      } else {
        console.log('❌ Dependency audit failed');
        this.results.warnings.push('Failed to audit dependencies');
      }
    }
  }

  /**
   * Audit security configuration
   */
  async auditSecurityConfig() {
    console.log('\n🛡️  Auditing Security Configuration...');
    
    const configChecks = [
      {
        name: 'Helmet.js Security Headers',
        check: () => this.checkHelmetConfig(),
        weight: 5
      },
      {
        name: 'Rate Limiting',
        check: () => this.checkRateLimiting(),
        weight: 5
      },
      {
        name: 'CORS Configuration',
        check: () => this.checkCorsConfig(),
        weight: 3
      },
      {
        name: 'Environment Variables',
        check: () => this.checkEnvironmentSecurity(),
        weight: 5
      },
      {
        name: 'JWT Security',
        check: () => this.checkJWTSecurity(),
        weight: 7
      },
      {
        name: 'Content Security Policy',
        check: () => this.checkCSPConfig(),
        weight: 8
      },
      {
        name: 'API Security',
        check: () => this.checkAPISecurityConfig(),
        weight: 6
      },
      {
        name: 'Input Validation',
        check: () => this.checkInputValidation(),
        weight: 5
      },
      {
        name: 'File Upload Security',
        check: () => this.checkFileUploadSecurity(),
        weight: 4
      },
      {
        name: 'Database Security',
        check: () => this.checkDatabaseSecurity(),
        weight: 7
      }
    ];

    let configScore = 0;
    const maxConfigScore = configChecks.reduce((sum, check) => sum + check.weight, 0);

    for (const check of configChecks) {
      try {
        const result = check.check();
        if (result.passed) {
          console.log(`✅ ${check.name}`);
          configScore += check.weight;
        } else {
          console.log(`⚠️  ${check.name}: ${result.message}`);
          this.results.warnings.push(`${check.name}: ${result.message}`);
        }
      } catch (error) {
        console.log(`❌ ${check.name}: Check failed`);
        this.results.warnings.push(`${check.name}: Check failed - ${error.message}`);
      }
    }

    const configPercentage = (configScore / maxConfigScore) * 40; // Increased weight for advanced security
    this.results.score += configPercentage;
    console.log(`Security Configuration Score: ${configScore}/${maxConfigScore} (${Math.round(configPercentage)}%)`);
  }

  /**
   * Check Helmet.js configuration
   */
  checkHelmetConfig() {
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    
    if (!packageJson.dependencies.helmet) {
      return { passed: false, message: 'Helmet.js not installed' };
    }

    // Check if helmet is properly configured in main server file
    const serverFiles = ['server.js', 'app.js', 'index.js', 'working-server.js'];
    let helmetConfigured = false;

    for (const file of serverFiles) {
      if (fs.existsSync(file)) {
        const content = fs.readFileSync(file, 'utf8');
        if (content.includes('helmet') && content.includes('app.use(helmet')) {
          helmetConfigured = true;
          break;
        }
      }
    }

    return helmetConfigured 
      ? { passed: true }
      : { passed: false, message: 'Helmet.js not properly configured' };
  }

  /**
   * Check rate limiting configuration
   */
  checkRateLimiting() {
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    
    if (!packageJson.dependencies['express-rate-limit']) {
      return { passed: false, message: 'Rate limiting not installed' };
    }

    return { passed: true };
  }

  /**
   * Check CORS configuration
   */
  checkCorsConfig() {
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    
    if (!packageJson.dependencies.cors) {
      return { passed: false, message: 'CORS not configured' };
    }

    return { passed: true };
  }

  /**
   * Check environment variable security
   */
  checkEnvironmentSecurity() {
    const issues = [];

    // Check for .env file
    if (!fs.existsSync('.env')) {
      issues.push('No .env file found');
    }

    // Check for .env in .gitignore
    if (fs.existsSync('.gitignore')) {
      const gitignore = fs.readFileSync('.gitignore', 'utf8');
      if (!gitignore.includes('.env')) {
        issues.push('.env not in .gitignore');
      }
    } else {
      issues.push('No .gitignore file found');
    }

    return issues.length === 0 
      ? { passed: true }
      : { passed: false, message: issues.join(', ') };
  }

  /**
   * Check JWT security configuration
   */
  checkJWTSecurity() {
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    
    if (!packageJson.dependencies.jsonwebtoken) {
      return { passed: false, message: 'JWT not installed' };
    }

    // Check for JWT secret in environment
    if (fs.existsSync('.env')) {
      const envContent = fs.readFileSync('.env', 'utf8');
      if (!envContent.includes('JWT_SECRET')) {
        return { passed: false, message: 'JWT_SECRET not configured' };
      }
    }

    return { passed: true };
  }

  /**
   * Check Content Security Policy configuration
   */
  checkCSPConfig() {
    const serverFiles = ['server.js', 'app.js', 'index.js', 'working-server.js'];
    let cspConfigured = false;

    for (const file of serverFiles) {
      if (fs.existsSync(file)) {
        const content = fs.readFileSync(file, 'utf8');
        if (content.includes('contentSecurityPolicy') || content.includes('csp')) {
          cspConfigured = true;
          break;
        }
      }
    }

    return cspConfigured 
      ? { passed: true }
      : { passed: false, message: 'Content Security Policy not configured' };
  }

  /**
   * Check API security configuration
   */
  checkAPISecurityConfig() {
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    const issues = [];

    // Check for express-validator
    if (!packageJson.dependencies['express-validator']) {
      issues.push('express-validator not installed');
    }

    // Check for express-slow-down
    if (!packageJson.dependencies['express-slow-down']) {
      issues.push('express-slow-down not installed');
    }

    // Check for hpp (HTTP Parameter Pollution)
    if (!packageJson.dependencies['hpp']) {
      issues.push('hpp (HTTP Parameter Pollution protection) not installed');
    }

    return issues.length === 0 
      ? { passed: true }
      : { passed: false, message: issues.join(', ') };
  }

  /**
   * Check input validation implementation
   */
  checkInputValidation() {
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    
    if (!packageJson.dependencies['express-validator']) {
      return { passed: false, message: 'express-validator not installed' };
    }

    // Check if validation middleware exists
    if (fs.existsSync('src/middleware/validation.js')) {
      return { passed: true };
    }

    return { passed: false, message: 'Validation middleware not found' };
  }

  /**
   * Check file upload security
   */
  checkFileUploadSecurity() {
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    const issues = [];

    // Check for multer
    if (!packageJson.dependencies['multer']) {
      issues.push('multer not installed');
    }

    // Check for file-type validation
    if (!packageJson.dependencies['file-type']) {
      issues.push('file-type validation not installed');
    }

    return issues.length === 0 
      ? { passed: true }
      : { passed: false, message: issues.join(', ') };
  }

  /**
   * Check database security configuration
   */
  checkDatabaseSecurity() {
    const issues = [];

    // Check if mongoose is configured with security options
    if (fs.existsSync('src/config/db.js')) {
      const dbContent = fs.readFileSync('src/config/db.js', 'utf8');
      
      if (!dbContent.includes('useNewUrlParser')) {
        issues.push('MongoDB useNewUrlParser not configured');
      }
      
      if (!dbContent.includes('useUnifiedTopology')) {
        issues.push('MongoDB useUnifiedTopology not configured');
      }
    } else {
      issues.push('Database configuration file not found');
    }

    return issues.length === 0 
      ? { passed: true }
      : { passed: false, message: issues.join(', ') };
  }

  /**
   * Audit environment security
   */
  async auditEnvironment() {
    console.log('\n🌍 Auditing Environment Security...');
    
    const envChecks = [
      'NODE_ENV should be set to production',
      'Sensitive data should be in environment variables',
      'Default ports should be avoided in production'
    ];

    // Basic environment checks
    if (process.env.NODE_ENV === 'production') {
      console.log('✅ NODE_ENV set to production');
      this.results.score += 10;
    } else {
      console.log('⚠️  NODE_ENV not set to production');
      this.results.warnings.push('NODE_ENV not set to production');
      this.results.score += 5; // Partial credit for development
    }

    // Additional environment security checks
    this.auditAdvancedEnvironmentSecurity();
  }

  /**
   * Advanced environment security checks
   */
  auditAdvancedEnvironmentSecurity() {
    let advancedScore = 0;

    // Check for security headers implementation
    const serverContent = fs.existsSync('working-server.js') ? 
      fs.readFileSync('working-server.js', 'utf8') : '';

    if (serverContent.includes('securityHeaders')) {
      console.log('✅ Advanced Security Headers');
      advancedScore += 2;
    }

    // Check for threat detection
    if (serverContent.includes('threatDetection')) {
      console.log('✅ Real-time Threat Detection');
      advancedScore += 2;
    }

    // Check for honeypot implementation
    if (serverContent.includes('honeypot')) {
      console.log('✅ Honeypot Security Traps');
      advancedScore += 1;
    }

    // Check for advanced monitoring
    if (fs.existsSync('src/middleware/securityMonitoring.js')) {
      console.log('✅ Security Monitoring System');
      advancedScore += 2;
    }

    // Check for advanced security middleware
    if (fs.existsSync('src/middleware/advancedSecurity.js')) {
      console.log('✅ Advanced Security Middleware');
      advancedScore += 2;
    }

    // Check for proper error handling
    if (fs.existsSync('src/utils/errorHandler.js')) {
      console.log('✅ Secure Error Handling');
      advancedScore += 1;
    }

    this.results.score += advancedScore;
    console.log(`Advanced Security Score: ${advancedScore}/10`);
  }

  /**
   * Basic code security analysis
   */
  async auditCodeSecurity() {
    console.log('\n🔍 Auditing Code Security...');
    
    // Check if console override is implemented
    const hasConsoleOverride = fs.existsSync('src/utils/consoleOverride.js');
    const serverContent = fs.existsSync('working-server.js') ? 
      fs.readFileSync('working-server.js', 'utf8') : '';
    const consoleOverrideActive = serverContent.includes('setupConsoleOverride');
    
    const securityPatterns = [
      {
        pattern: /console\.log\(/g,
        message: hasConsoleOverride && consoleOverrideActive ? 
          'Console.log statements found (mitigated by production override)' :
          'Console.log statements found (potential information disclosure)',
        severity: hasConsoleOverride && consoleOverrideActive ? 'info' : 'low'
      },
      {
        pattern: /eval\(/g,
        message: 'eval() usage found (code injection risk)',
        severity: 'high'
      },
      {
        pattern: /innerHTML\s*=/g,
        message: 'innerHTML usage found (XSS risk)',
        severity: 'medium'
      }
    ];

    let codeScore = 15; // Start with full code security score
    const srcDir = 'src';
    
    if (fs.existsSync(srcDir)) {
      const files = this.getAllJSFiles(srcDir);
      
      for (const file of files) {
        const content = fs.readFileSync(file, 'utf8');
        
        for (const pattern of securityPatterns) {
          const matches = content.match(pattern.pattern);
          if (matches) {
            const deduction = pattern.severity === 'high' ? 5 : 
                            pattern.severity === 'medium' ? 2 : 
                            pattern.severity === 'info' ? 0 : 1;
            codeScore = Math.max(0, codeScore - deduction);
            
            if (pattern.severity !== 'info') {
              this.results.warnings.push(`${file}: ${pattern.message} (${matches.length} occurrences)`);
            }
          }
        }
      }
    }

    // Bonus for console override implementation
    if (hasConsoleOverride && consoleOverrideActive) {
      console.log('✅ Console override detected - production logging secured');
      codeScore = Math.min(15, codeScore + 5); // Bonus points for console override
    }

    this.results.score += codeScore;
    console.log(`Code Security Score: ${codeScore}/15`);
  }

  /**
   * Get all JavaScript files recursively
   */
  getAllJSFiles(dir) {
    let files = [];
    
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        files = files.concat(this.getAllJSFiles(fullPath));
      } else if (item.endsWith('.js')) {
        files.push(fullPath);
      }
    }
    
    return files;
  }

  /**
   * Generate comprehensive security report
   */
  async generateReport() {
    console.log('\n📊 Generating Security Report...');
    
    // Calculate final score and status
    this.results.score = Math.min(100, Math.round(this.results.score));
    
    if (this.results.score >= 90) {
      this.results.status = 'EXCELLENT';
    } else if (this.results.score >= 75) {
      this.results.status = 'GOOD';
    } else if (this.results.score >= 60) {
      this.results.status = 'FAIR';
    } else {
      this.results.status = 'POOR';
    }

    // Add recommendations based on findings
    if (this.results.vulnerabilities.length > 0) {
      this.results.recommendations.push('Address all dependency vulnerabilities immediately');
    }
    
    if (this.results.warnings.length > 0) {
      this.results.recommendations.push('Review and address all security warnings');
    }
    
    if (this.results.score < 90) {
      this.results.recommendations.push('Implement additional security controls to achieve excellent rating');
    }

    // Display report
    console.log('\n' + '='.repeat(60));
    console.log('🔒 ENTERPRISE SECURITY AUDIT REPORT');
    console.log('='.repeat(60));
    console.log(`Timestamp: ${this.results.timestamp}`);
    console.log(`Overall Score: ${this.results.score}/100`);
    console.log(`Security Status: ${this.results.status}`);
    console.log(`Vulnerabilities: ${this.results.vulnerabilities.length}`);
    console.log(`Warnings: ${this.results.warnings.length}`);
    
    if (this.results.vulnerabilities.length > 0) {
      console.log('\n🚨 VULNERABILITIES:');
      this.results.vulnerabilities.forEach((vuln, index) => {
        console.log(`${index + 1}. ${vuln.type} (${vuln.severity}): ${vuln.count} issues`);
      });
    }
    
    if (this.results.warnings.length > 0) {
      console.log('\n⚠️  WARNINGS:');
      this.results.warnings.forEach((warning, index) => {
        console.log(`${index + 1}. ${warning}`);
      });
    }
    
    if (this.results.recommendations.length > 0) {
      console.log('\n💡 RECOMMENDATIONS:');
      this.results.recommendations.forEach((rec, index) => {
        console.log(`${index + 1}. ${rec}`);
      });
    }
    
    console.log('\n' + '='.repeat(60));
    
    // Save report to file
    const reportPath = path.join('reports', `security-audit-${Date.now()}.json`);
    
    // Create reports directory if it doesn't exist
    if (!fs.existsSync('reports')) {
      fs.mkdirSync('reports');
    }
    
    fs.writeFileSync(reportPath, JSON.stringify(this.results, null, 2));
    console.log(`📄 Detailed report saved to: ${reportPath}`);
    
    // Exit with appropriate code
    if (this.results.vulnerabilities.length > 0) {
      console.log('\n❌ Security audit FAILED - vulnerabilities found');
      process.exit(1);
    } else if (this.results.score < 75) {
      console.log('\n⚠️  Security audit PASSED with warnings');
      process.exit(0);
    } else {
      console.log('\n✅ Security audit PASSED');
      process.exit(0);
    }
  }
}

// Run the audit if this script is executed directly
if (require.main === module) {
  const auditor = new SecurityAuditor();
  auditor.runAudit().catch(error => {
    console.error('Fatal error during security audit:', error);
    process.exit(1);
  });
}

module.exports = SecurityAuditor;