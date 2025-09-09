# 🚀 AUGMENT BULLETPROOF API TESTING PROMPTS

## 🎯 **ULTIMATE AUGMENT POWER MOVE: 100% API COVERAGE**

### **Prompt 1: Complete API Bulletproofing**

```
Using the Salix SOP System API inventory and health audit executive summary, generate comprehensive integration tests for EVERY endpoint with the following requirements:

**SCOPE: Complete API Coverage**
- Authentication endpoints (/api/auth/*)
- MFA endpoints (/api/mfa/*)  
- SOP submission endpoints (/api/sop-submissions/*)
- Admin panel endpoints (/api/admin/*)
- Dashboard endpoints (/api/dashboard/*)
- User management endpoints (/api/users/*)
- All other discovered endpoints

**TEST CATEGORIES FOR EACH ENDPOINT:**

1. **Authentication & Authorization Matrix**
   - No token (expect 401)
   - Invalid token (expect 401)
   - Expired token (expect 401)
   - Valid tokens for each role: admin, qa, usda, viewer
   - Cross-role authorization testing (RBAC validation)

2. **HTTP Method Coverage**
   - GET: Valid requests, pagination, filtering, sorting
   - POST: Valid creation, validation failures, duplicate handling
   - PUT: Valid updates, partial updates, non-existent resources
   - DELETE: Valid deletion, cascade effects, soft delete validation

3. **Input Validation & Security**
   - SQL injection payloads: "'; DROP TABLE users; --", "' OR '1'='1"
   - XSS payloads: "<script>alert('xss')</script>", "javascript:alert('xss')"
   - Path traversal: "../../../etc/passwd", "%2e%2e%2f"
   - Command injection: "; ls -la", "| cat /etc/passwd"
   - Oversized payloads: 10MB strings, 100k array items
   - Malformed JSON: null, undefined, invalid syntax

4. **Error Handling & Resilience**
   - Database connection failures
   - Database timeouts (30+ seconds)
   - Corrupted data scenarios
   - Memory pressure conditions
   - Network latency simulation

5. **Business Logic Validation**
   - Template activation status enforcement
   - Submission status transition rules
   - Role-based data access restrictions
   - Tenant isolation validation
   - Audit trail completeness

6. **Performance & Edge Cases**
   - Response time validation (<5 seconds)
   - Concurrent request handling (20+ simultaneous)
   - Pagination edge cases (page 0, negative limits)
   - Large dataset handling
   - Rate limiting effectiveness

7. **Response Security Validation**
   - No stack traces in error responses
   - No database connection details exposed
   - No internal file paths revealed
   - No sensitive data in error messages
   - Proper HTTP status codes
   - Correct response schema structure

**OUTPUT REQUIREMENTS:**
- Use Jest and Supertest framework
- Group tests by resource (auth.api.test.js, mfa.api.test.js, etc.)
- Include comprehensive error injection utilities
- Add response schema validation
- Include security vulnerability scanning
- Generate performance benchmarks
- Create detailed test documentation

**EXAMPLE TEST STRUCTURE:**
```javascript
describe('🛡️ BULLETPROOF: /api/endpoint', () => {
  describe('🔐 Authentication Matrix', () => { /* auth tests */ });
  describe('🧪 Input Validation', () => { /* validation tests */ });
  describe('💥 Error Handling', () => { /* resilience tests */ });
  describe('⚡ Performance', () => { /* performance tests */ });
  describe('🔍 Business Logic', () => { /* business rules */ });
});
```

Generate complete test suites for ALL endpoints with 100% coverage of the above scenarios.
```

### **Prompt 2: Postman Collection Auto-Generation**

```
Parse the Salix_SOP_API_Collection.json Postman collection and auto-generate Jest+Supertest integration tests for every documented endpoint.

**REQUIREMENTS:**
1. Extract all requests from the collection
2. Generate comprehensive test cases for each request
3. Include authentication scenarios from collection variables
4. Add security testing for each endpoint
5. Create error handling tests
6. Validate response schemas
7. Add performance benchmarks

**OUTPUT:**
- Individual test files for each collection folder
- Comprehensive test coverage matrix
- Security vulnerability test cases
- Performance validation tests
- Error resilience testing

Use the PostmanToJestGenerator utility and enhance with business logic validation.
```

### **Prompt 3: Security-First API Testing**

```
Generate security-focused integration tests for the Salix SOP System API with emphasis on:

**SECURITY TEST CATEGORIES:**

1. **Authentication Bypass Testing**
   - JWT token manipulation
   - Session hijacking attempts
   - Privilege escalation testing
   - Token replay attacks

2. **Authorization Gap Analysis**
   - Cross-tenant data access
   - Role boundary violations
   - Resource ownership validation
   - Admin function access control

3. **Input Sanitization Validation**
   - SQL injection prevention
   - XSS protection effectiveness
   - Command injection blocking
   - Path traversal prevention
   - LDAP injection protection

4. **Information Disclosure Prevention**
   - Error message sanitization
   - Stack trace exposure
   - Database schema leakage
   - Internal system information

5. **Rate Limiting & DoS Protection**
   - Authentication endpoint limits
   - API endpoint throttling
   - Concurrent request handling
   - Resource exhaustion testing

Generate comprehensive security test suites with detailed vulnerability scanning and compliance validation.
```

### **Prompt 4: Business Logic Validation Testing**

```
Create comprehensive business logic validation tests for the Salix SOP System based on the following requirements:

**BUSINESS RULES TO VALIDATE:**

1. **SOP Submission Workflow**
   - Draft → Submitted → Approved/Rejected flow
   - Role-based submission permissions
   - Template activation requirements
   - Form data completeness validation

2. **Multi-Factor Authentication Flow**
   - MFA initialization sequence
   - Token verification process
   - Device trust management
   - Backup code handling

3. **User Management Rules**
   - Role assignment restrictions
   - Tenant isolation enforcement
   - Account activation/deactivation
   - Permission inheritance

4. **Audit Trail Requirements**
   - Complete action logging
   - Immutable audit records
   - User attribution tracking
   - Compliance data retention

5. **Data Integrity Constraints**
   - Referential integrity validation
   - Cascade deletion rules
   - Data consistency checks
   - Transaction atomicity

Generate test suites that validate each business rule with positive and negative test cases.
```

### **Prompt 5: Performance & Load Testing**

```
Generate performance and load testing suites for the Salix SOP System API with the following specifications:

**PERFORMANCE REQUIREMENTS:**
- Response time: <200ms for 95% of requests
- Throughput: 1000 requests/second
- Concurrent users: 500 simultaneous
- Memory usage: <512MB under load
- CPU utilization: <80% under normal load

**TEST SCENARIOS:**
1. Single endpoint load testing
2. Mixed workload simulation
3. Database connection pooling validation
4. Memory leak detection
5. Response time degradation analysis
6. Error rate under load
7. Recovery time after failures

Generate comprehensive performance test suites with detailed metrics collection and analysis.
```

## 🛠️ **READY-TO-USE CODE TEMPLATES**

### **Template 1: Complete Endpoint Test Suite**

```javascript
// Copy this template and ask Augment to expand for each endpoint
describe('🛡️ BULLETPROOF: /api/[ENDPOINT]', () => {
  let tokens = {};
  
  beforeAll(async () => {
    tokens = {
      admin: await errorInjection.getTestToken('admin'),
      qa: await errorInjection.getTestToken('qa'),
      usda: await errorInjection.getTestToken('usda'),
      viewer: await errorInjection.getTestToken('viewer'),
      expired: await errorInjection.getTestToken('user', { expired: true })
    };
  });

  describe('🔐 Authentication Matrix', () => {
    // Auth tests for all roles
  });

  describe('🧪 Input Validation', () => {
    // Validation and sanitization tests
  });

  describe('💥 Error Handling', () => {
    // Resilience and error recovery tests
  });

  describe('⚡ Performance', () => {
    // Response time and load tests
  });

  describe('🔍 Business Logic', () => {
    // Domain-specific validation tests
  });
});
```

### **Template 2: Security Test Matrix**

```javascript
// Security-focused test template
const securityTestMatrix = {
  sqlInjection: ["'; DROP TABLE users; --", "' OR '1'='1"],
  xss: ["<script>alert('xss')</script>", "javascript:alert('xss')"],
  pathTraversal: ["../../../etc/passwd", "%2e%2e%2f"],
  commandInjection: ["; ls -la", "| cat /etc/passwd"],
  oversized: { string: 'A'.repeat(1000000) }
};

// Ask Augment to expand this for comprehensive security testing
```

## 🎯 **EXECUTION STRATEGY**

### **Phase 1: Foundation (Today)**
1. Run Prompt 1 for complete API coverage
2. Execute Postman-to-Jest generator
3. Validate basic security tests

### **Phase 2: Enhancement (This Week)**
1. Run business logic validation prompts
2. Add performance testing suites
3. Implement continuous security scanning

### **Phase 3: Optimization (Next Week)**
1. Fine-tune performance benchmarks
2. Add advanced security scenarios
3. Create automated reporting

## 🏆 **SUCCESS METRICS**

- **100% API endpoint coverage**
- **Zero security vulnerabilities**
- **<200ms average response time**
- **>99.9% test reliability**
- **Complete business logic validation**

**Ready to make your API bulletproof? Feed these prompts to Augment and watch the magic happen!** ✨
