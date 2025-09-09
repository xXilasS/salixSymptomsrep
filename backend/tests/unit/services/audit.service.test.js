/**
 * 📋 AUDIT SERVICE TESTS
 * Comprehensive test suite for audit logging functionality
 */

const AuditService = require('../../../src/services/audit.service');
const AuditLog = require('../../../src/models/AuditLog');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const { setupTestDB, cleanupTestDB } = require('../../helpers/database');

describe('📋 Audit Service', () => {
  let mongoServer;
  let testUserId;
  let testEntityId;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await setupTestDB(mongoServer.getUri());
  });

  afterAll(async () => {
    await cleanupTestDB();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    testUserId = new mongoose.Types.ObjectId();
    testEntityId = new mongoose.Types.ObjectId();
  });

  afterEach(async () => {
    await AuditLog.deleteMany({});
  });

  describe('logAction', () => {
    test('should create audit log entry with all required fields', async () => {
      const auditData = {
        action: 'CREATE',
        entityType: 'SOPSubmission',
        entityId: testEntityId,
        userId: testUserId,
        details: {
          documentNumber: 'DOC-20250711-001',
          status: 'submitted'
        },
        ipAddress: '192.168.1.1',
        userAgent: 'Mozilla/5.0 Test Browser'
      };

      const result = await AuditService.logAction(auditData);

      expect(result).toBeDefined();
      expect(result._id).toBeDefined();
      expect(result.action).toBe('CREATE');
      expect(result.entityType).toBe('SOPSubmission');
      expect(result.entityId.toString()).toBe(testEntityId.toString());
      expect(result.userId.toString()).toBe(testUserId.toString());
      expect(result.timestamp).toBeDefined();
      expect(result.details.documentNumber).toBe('DOC-20250711-001');
    });

    test('should generate unique correlation ID for each log entry', async () => {
      const auditData1 = {
        action: 'CREATE',
        entityType: 'SOPSubmission',
        entityId: testEntityId,
        userId: testUserId
      };

      const auditData2 = {
        action: 'UPDATE',
        entityType: 'SOPSubmission',
        entityId: testEntityId,
        userId: testUserId
      };

      const result1 = await AuditService.logAction(auditData1);
      const result2 = await AuditService.logAction(auditData2);

      expect(result1.correlationId).toBeDefined();
      expect(result2.correlationId).toBeDefined();
      expect(result1.correlationId).not.toBe(result2.correlationId);
    });

    test('should handle missing optional fields gracefully', async () => {
      const minimalAuditData = {
        action: 'READ',
        entityType: 'User',
        entityId: testEntityId,
        userId: testUserId
      };

      const result = await AuditService.logAction(minimalAuditData);

      expect(result).toBeDefined();
      expect(result.action).toBe('READ');
      expect(result.ipAddress).toBeUndefined();
      expect(result.userAgent).toBeUndefined();
    });

    test('should validate required fields', async () => {
      const invalidAuditData = {
        action: 'CREATE',
        // Missing entityType, entityId, userId
      };

      await expect(AuditService.logAction(invalidAuditData))
        .rejects.toThrow();
    });

    test('should sanitize sensitive data in details', async () => {
      const auditData = {
        action: 'UPDATE',
        entityType: 'User',
        entityId: testEntityId,
        userId: testUserId,
        details: {
          email: 'user@example.com',
          password: 'secret123',
          creditCard: '4111-1111-1111-1111',
          ssn: '123-45-6789'
        }
      };

      const result = await AuditService.logAction(auditData);

      expect(result.details.email).toBe('user@example.com');
      expect(result.details.password).toBe('[REDACTED]');
      expect(result.details.creditCard).toBe('[REDACTED]');
      expect(result.details.ssn).toBe('[REDACTED]');
    });
  });

  describe('logSOPAction', () => {
    test('should create SOP-specific audit log with proper context', async () => {
      const sopData = {
        sopId: testEntityId,
        action: 'SUBMIT',
        userId: testUserId,
        documentNumber: 'DOC-20250711-001',
        previousStatus: 'draft',
        newStatus: 'submitted',
        changes: {
          formData: { field1: 'old_value' },
          newFormData: { field1: 'new_value' }
        }
      };

      const result = await AuditService.logSOPAction(sopData);

      expect(result.action).toBe('SUBMIT');
      expect(result.entityType).toBe('SOPSubmission');
      expect(result.entityId.toString()).toBe(testEntityId.toString());
      expect(result.details.documentNumber).toBe('DOC-20250711-001');
      expect(result.details.statusChange.from).toBe('draft');
      expect(result.details.statusChange.to).toBe('submitted');
      expect(result.details.changes).toBeDefined();
    });

    test('should track field-level changes', async () => {
      const sopData = {
        sopId: testEntityId,
        action: 'UPDATE',
        userId: testUserId,
        documentNumber: 'DOC-20250711-001',
        changes: {
          'formData.temperature': { from: '35°F', to: '38°F' },
          'formData.inspector': { from: 'John Doe', to: 'Jane Smith' }
        }
      };

      const result = await AuditService.logSOPAction(sopData);

      expect(result.details.fieldChanges).toBeDefined();
      expect(result.details.fieldChanges['formData.temperature'].from).toBe('35°F');
      expect(result.details.fieldChanges['formData.temperature'].to).toBe('38°F');
    });
  });

  describe('logUserAction', () => {
    test('should create user-specific audit log', async () => {
      const userData = {
        targetUserId: testEntityId,
        action: 'LOGIN',
        performedBy: testUserId,
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0',
        details: {
          loginMethod: 'password',
          mfaUsed: true
        }
      };

      const result = await AuditService.logUserAction(userData);

      expect(result.action).toBe('LOGIN');
      expect(result.entityType).toBe('User');
      expect(result.entityId.toString()).toBe(testEntityId.toString());
      expect(result.userId.toString()).toBe(testUserId.toString());
      expect(result.details.loginMethod).toBe('password');
      expect(result.details.mfaUsed).toBe(true);
    });

    test('should track authentication failures', async () => {
      const userData = {
        targetUserId: testEntityId,
        action: 'LOGIN_FAILED',
        performedBy: testUserId,
        ipAddress: '192.168.1.100',
        details: {
          reason: 'invalid_password',
          attemptCount: 3
        }
      };

      const result = await AuditService.logUserAction(userData);

      expect(result.action).toBe('LOGIN_FAILED');
      expect(result.details.reason).toBe('invalid_password');
      expect(result.details.attemptCount).toBe(3);
    });
  });

  describe('getAuditTrail', () => {
    beforeEach(async () => {
      // Create test audit logs
      const auditLogs = [
        {
          action: 'CREATE',
          entityType: 'SOPSubmission',
          entityId: testEntityId,
          userId: testUserId,
          timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000), // 3 hours ago
          details: { step: 1 }
        },
        {
          action: 'UPDATE',
          entityType: 'SOPSubmission',
          entityId: testEntityId,
          userId: testUserId,
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
          details: { step: 2 }
        },
        {
          action: 'SUBMIT',
          entityType: 'SOPSubmission',
          entityId: testEntityId,
          userId: testUserId,
          timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 hour ago
          details: { step: 3 }
        }
      ];

      await AuditLog.create(auditLogs);
    });

    test('should retrieve audit trail for specific entity', async () => {
      const trail = await AuditService.getAuditTrail({
        entityType: 'SOPSubmission',
        entityId: testEntityId
      });

      expect(trail).toBeInstanceOf(Array);
      expect(trail.length).toBe(3);
      expect(trail[0].action).toBe('SUBMIT'); // Most recent first
      expect(trail[1].action).toBe('UPDATE');
      expect(trail[2].action).toBe('CREATE');
    });

    test('should filter audit trail by date range', async () => {
      const startDate = new Date(Date.now() - 2.5 * 60 * 60 * 1000); // 2.5 hours ago
      const endDate = new Date(Date.now() - 0.5 * 60 * 60 * 1000); // 0.5 hours ago

      const trail = await AuditService.getAuditTrail({
        entityType: 'SOPSubmission',
        entityId: testEntityId,
        startDate,
        endDate
      });

      expect(trail.length).toBe(2); // UPDATE and SUBMIT actions
      expect(trail.every(log => 
        log.timestamp >= startDate && log.timestamp <= endDate
      )).toBe(true);
    });

    test('should filter audit trail by action type', async () => {
      const trail = await AuditService.getAuditTrail({
        entityType: 'SOPSubmission',
        entityId: testEntityId,
        actions: ['CREATE', 'SUBMIT']
      });

      expect(trail.length).toBe(2);
      expect(trail.every(log => 
        log.action === 'CREATE' || log.action === 'SUBMIT'
      )).toBe(true);
    });

    test('should paginate audit trail results', async () => {
      const page1 = await AuditService.getAuditTrail({
        entityType: 'SOPSubmission',
        entityId: testEntityId,
        page: 1,
        limit: 2
      });

      const page2 = await AuditService.getAuditTrail({
        entityType: 'SOPSubmission',
        entityId: testEntityId,
        page: 2,
        limit: 2
      });

      expect(page1.length).toBe(2);
      expect(page2.length).toBe(1);
      expect(page1[0]._id.toString()).not.toBe(page2[0]._id.toString());
    });
  });

  describe('generateComplianceReport', () => {
    beforeEach(async () => {
      // Create audit logs for compliance testing
      const complianceAuditLogs = [
        {
          action: 'CREATE',
          entityType: 'SOPSubmission',
          entityId: new mongoose.Types.ObjectId(),
          userId: testUserId,
          timestamp: new Date(),
          details: { complianceCategory: 'USDA' }
        },
        {
          action: 'APPROVE',
          entityType: 'SOPSubmission',
          entityId: new mongoose.Types.ObjectId(),
          userId: testUserId,
          timestamp: new Date(),
          details: { complianceCategory: 'HIPAA' }
        },
        {
          action: 'REJECT',
          entityType: 'SOPSubmission',
          entityId: new mongoose.Types.ObjectId(),
          userId: testUserId,
          timestamp: new Date(),
          details: { complianceCategory: 'USDA' }
        }
      ];

      await AuditLog.create(complianceAuditLogs);
    });

    test('should generate compliance report with statistics', async () => {
      const report = await AuditService.generateComplianceReport({
        startDate: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
        endDate: new Date()
      });

      expect(report).toHaveProperty('totalActions');
      expect(report).toHaveProperty('actionBreakdown');
      expect(report).toHaveProperty('entityBreakdown');
      expect(report).toHaveProperty('userActivity');
      expect(report).toHaveProperty('complianceMetrics');
      expect(report.totalActions).toBeGreaterThan(0);
    });

    test('should include compliance-specific metrics', async () => {
      const report = await AuditService.generateComplianceReport({
        startDate: new Date(Date.now() - 24 * 60 * 60 * 1000),
        endDate: new Date()
      });

      expect(report.complianceMetrics).toHaveProperty('dataRetentionCompliance');
      expect(report.complianceMetrics).toHaveProperty('auditTrailCompleteness');
      expect(report.complianceMetrics).toHaveProperty('userAccountabilityScore');
    });
  });

  describe('Performance Tests', () => {
    test('should handle high-volume audit logging efficiently', async () => {
      const startTime = Date.now();
      
      // Create 100 audit logs concurrently
      const auditPromises = Array(100).fill().map((_, i) => 
        AuditService.logAction({
          action: 'BULK_TEST',
          entityType: 'Performance',
          entityId: new mongoose.Types.ObjectId(),
          userId: testUserId,
          details: { index: i }
        })
      );

      await Promise.all(auditPromises);
      
      const duration = Date.now() - startTime;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds

      // Verify all logs were created
      const count = await AuditLog.countDocuments({ action: 'BULK_TEST' });
      expect(count).toBe(100);
    });

    test('should efficiently query large audit datasets', async () => {
      // Create 1000 audit logs
      const auditLogs = Array(1000).fill().map((_, i) => ({
        action: 'PERFORMANCE_TEST',
        entityType: 'SOPSubmission',
        entityId: new mongoose.Types.ObjectId(),
        userId: testUserId,
        timestamp: new Date(Date.now() - i * 60 * 1000), // Spread over time
        details: { index: i }
      }));

      await AuditLog.create(auditLogs);

      const startTime = Date.now();
      
      const trail = await AuditService.getAuditTrail({
        entityType: 'SOPSubmission',
        limit: 50
      });

      const queryTime = Date.now() - startTime;
      
      expect(trail.length).toBe(50);
      expect(queryTime).toBeLessThan(1000); // Should complete within 1 second
    });
  });

  describe('Security Tests', () => {
    test('should prevent audit log tampering', async () => {
      const auditData = {
        action: 'CREATE',
        entityType: 'SOPSubmission',
        entityId: testEntityId,
        userId: testUserId,
        details: { sensitive: 'data' }
      };

      const result = await AuditService.logAction(auditData);
      
      // Attempt to modify the audit log directly
      await expect(
        AuditLog.findByIdAndUpdate(result._id, { action: 'MODIFIED' })
      ).rejects.toThrow(); // Should be prevented by schema or middleware
    });

    test('should sanitize malicious input in audit details', async () => {
      const maliciousAuditData = {
        action: 'CREATE',
        entityType: 'SOPSubmission',
        entityId: testEntityId,
        userId: testUserId,
        details: {
          script: '<script>alert("xss")</script>',
          injection: { $where: 'function() { return true; }' }
        }
      };

      const result = await AuditService.logAction(maliciousAuditData);
      
      expect(result.details.script).not.toContain('<script>');
      expect(result.details.injection).not.toHaveProperty('$where');
    });
  });
});
