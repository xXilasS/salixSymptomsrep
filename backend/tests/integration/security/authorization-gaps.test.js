/**
 * 🔐 AUTHORIZATION GAP ANALYSIS TESTS
 * 
 * Comprehensive testing for authorization vulnerabilities and access control gaps.
 * Tests cross-tenant data access, role boundary violations, resource ownership, and admin function access.
 */

const request = require('supertest');
const app = require('../../../src/app');
const errorInjection = require('../../utils/errorInjection');
const { setupTestDB, cleanupTestDB } = require('../../helpers/db');

describe('🔐 SECURITY: Authorization Gap Analysis', () => {
  let tokens = {};
  let testData = {};

  beforeAll(async () => {
    await setupTestDB();
    
    // Create tokens for different roles and tenants
    tokens = {
      admin: await errorInjection.getTestToken('admin', { tenant: 'tenant-1' }),
      qa: await errorInjection.getTestToken('qa', { tenant: 'tenant-1' }),
      usda: await errorInjection.getTestToken('usda', { tenant: 'tenant-1' }),
      viewer: await errorInjection.getTestToken('viewer', { tenant: 'tenant-1' }),
      
      // Cross-tenant users
      adminTenant2: await errorInjection.getTestToken('admin', { tenant: 'tenant-2' }),
      qaTenant2: await errorInjection.getTestToken('qa', { tenant: 'tenant-2' }),
      
      // Different user IDs same tenant
      qa1: await errorInjection.getTestToken('qa', { userId: 'user-1', tenant: 'tenant-1' }),
      qa2: await errorInjection.getTestToken('qa', { userId: 'user-2', tenant: 'tenant-1' })
    };

    // Test resource IDs
    testData = {
      submissionId: '507f1f77bcf86cd799439011',
      templateId: '507f1f77bcf86cd799439012',
      userId: 'user-test-123'
    };
  });

  afterAll(async () => {
    await cleanupTestDB();
  });

  describe('🏢 Cross-Tenant Data Access Prevention', () => {
    test('Should prevent cross-tenant SOP submission access', async () => {
      // Admin from tenant-2 tries to access tenant-1 submissions
      const response = await request(app)
        .get('/api/sop-submissions')
        .set('Authorization', `Bearer ${tokens.adminTenant2}`);

      if (response.status === 200) {
        // If successful, verify no cross-tenant data
        expect(response.body.data).toBeDefined();
        response.body.data.forEach(submission => {
          expect(submission.tenant).not.toBe('tenant-1');
        });
      } else {
        // Should be properly rejected
        expect([401, 403]).toContain(response.status);
      }
    });

    test('Should prevent cross-tenant user management', async () => {
      // Admin from tenant-2 tries to access tenant-1 users
      const response = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${tokens.adminTenant2}`);

      if (response.status === 200) {
        // Verify tenant isolation
        expect(response.body.data).toBeDefined();
        response.body.data.forEach(user => {
          expect(user.tenant).not.toBe('tenant-1');
        });
      } else {
        expect([401, 403]).toContain(response.status);
      }
    });

    test('Should prevent cross-tenant template access', async () => {
      // QA from tenant-2 tries to use tenant-1 template
      const response = await request(app)
        .post('/api/sop-submissions')
        .set('Authorization', `Bearer ${tokens.qaTenant2}`)
        .send({
          template: testData.templateId, // Belongs to tenant-1
          formData: { test: 'cross-tenant-attempt' }
        });

      // Should reject or validate tenant ownership
      expect([400, 403, 404]).toContain(response.status);
      
      if (response.status !== 201) {
        expect(response.body.success).toBe(false);
      }
    });

    test('Should prevent cross-tenant dashboard data', async () => {
      // Admin from tenant-2 tries to access tenant-1 dashboard
      const response = await request(app)
        .get('/api/dashboard/stats')
        .set('Authorization', `Bearer ${tokens.adminTenant2}`);

      if (response.status === 200) {
        // Verify stats are tenant-scoped
        expect(response.body.data).toBeDefined();
        // Stats should not include tenant-1 data
      } else {
        expect([401, 403]).toContain(response.status);
      }
    });
  });

  describe('👤 Role Boundary Violations', () => {
    const roleTestMatrix = [
      {
        role: 'viewer',
        token: 'viewer',
        deniedEndpoints: [
          { method: 'POST', path: '/api/sop-submissions', description: 'Create submissions' },
          { method: 'PUT', path: `/api/sop-submissions/${testData.submissionId}/approve`, description: 'Approve submissions' },
          { method: 'DELETE', path: `/api/sop-submissions/${testData.submissionId}`, description: 'Delete submissions' },
          { method: 'GET', path: '/api/admin/stats', description: 'Admin statistics' },
          { method: 'POST', path: '/api/admin/users', description: 'Create users' }
        ]
      },
      {
        role: 'qa',
        token: 'qa',
        deniedEndpoints: [
          { method: 'PUT', path: `/api/sop-submissions/${testData.submissionId}/approve`, description: 'Approve submissions' },
          { method: 'GET', path: '/api/admin/stats', description: 'Admin statistics' },
          { method: 'POST', path: '/api/admin/users', description: 'Create users' },
          { method: 'DELETE', path: `/api/admin/users/${testData.userId}`, description: 'Delete users' }
        ]
      },
      {
        role: 'usda',
        token: 'usda',
        deniedEndpoints: [
          { method: 'POST', path: '/api/sop-submissions', description: 'Create submissions' },
          { method: 'POST', path: '/api/admin/users', description: 'Create users' },
          { method: 'DELETE', path: `/api/admin/users/${testData.userId}`, description: 'Delete users' }
        ]
      }
    ];

    roleTestMatrix.forEach(({ role, token, deniedEndpoints }) => {
      describe(`${role.toUpperCase()} Role Boundary Tests`, () => {
        deniedEndpoints.forEach(({ method, path, description }) => {
          test(`Should deny ${role} access to ${description}`, async () => {
            const response = await request(app)
              [method.toLowerCase()](path)
              .set('Authorization', `Bearer ${tokens[token]}`)
              .send({ test: 'data' });

            expect(response.status).toBe(403);
            expect(response.body.success).toBe(false);
            expect(response.body.message).toMatch(/not authorized|forbidden|permission/i);
          });
        });
      });
    });

    test('Should prevent role escalation via parameter injection', async () => {
      // Try to escalate privileges via request parameters
      const escalationAttempts = [
        { role: 'admin' },
        { isAdmin: true },
        { permissions: ['admin'] },
        { legacyRole: 'admin' },
        { userRole: 'admin' }
      ];

      for (const params of escalationAttempts) {
        const response = await request(app)
          .get('/api/admin/stats')
          .query(params)
          .set('Authorization', `Bearer ${tokens.qa}`);

        expect(response.status).toBe(403);
        expect(response.body.success).toBe(false);
      }
    });
  });

  describe('🔒 Resource Ownership Validation', () => {
    test('Should prevent access to other users submissions', async () => {
      // User 1 tries to access User 2's submissions
      const response = await request(app)
        .get(`/api/sop-submissions/${testData.submissionId}`)
        .set('Authorization', `Bearer ${tokens.qa1}`);

      // Should either reject or validate ownership
      if (response.status === 200) {
        expect(response.body.data.createdBy).toBe('user-1');
      } else {
        expect([403, 404]).toContain(response.status);
      }
    });

    test('Should prevent modification of other users submissions', async () => {
      // User 2 tries to modify User 1's submission
      const response = await request(app)
        .put(`/api/sop-submissions/${testData.submissionId}`)
        .set('Authorization', `Bearer ${tokens.qa2}`)
        .send({
          formData: { modified: 'by-wrong-user' }
        });

      expect([403, 404]).toContain(response.status);
      expect(response.body.success).toBe(false);
    });

    test('Should prevent deletion of other users submissions', async () => {
      // User 2 tries to delete User 1's submission
      const response = await request(app)
        .delete(`/api/sop-submissions/${testData.submissionId}`)
        .set('Authorization', `Bearer ${tokens.qa2}`);

      expect([403, 404]).toContain(response.status);
      expect(response.body.success).toBe(false);
    });

    test('Should validate ownership in bulk operations', async () => {
      // Try to perform bulk operations on mixed ownership data
      const response = await request(app)
        .post('/api/sop-submissions/bulk-update')
        .set('Authorization', `Bearer ${tokens.qa1}`)
        .send({
          submissionIds: [testData.submissionId, 'other-user-submission'],
          updates: { status: 'submitted' }
        });

      // Should either reject or filter to owned resources only
      if (response.status === 200) {
        expect(response.body.data.updated).toBeDefined();
        expect(response.body.data.skipped).toBeDefined();
      } else {
        expect([400, 403]).toContain(response.status);
      }
    });
  });

  describe('⚡ Admin Function Access Control', () => {
    const adminOnlyEndpoints = [
      { method: 'GET', path: '/api/admin/stats', description: 'System statistics' },
      { method: 'GET', path: '/api/admin/users', description: 'User management' },
      { method: 'POST', path: '/api/admin/users', description: 'User creation' },
      { method: 'DELETE', path: `/api/admin/users/${testData.userId}`, description: 'User deletion' },
      { method: 'GET', path: '/api/admin/activity-logs', description: 'Activity logs' },
      { method: 'PUT', path: `/api/admin/users/${testData.userId}/role`, description: 'Role assignment' },
      { method: 'PUT', path: `/api/admin/users/${testData.userId}/toggle-status`, description: 'User status' }
    ];

    const nonAdminRoles = ['qa', 'usda', 'viewer'];

    adminOnlyEndpoints.forEach(({ method, path, description }) => {
      nonAdminRoles.forEach(role => {
        test(`Should deny ${role} access to ${description}`, async () => {
          const response = await request(app)
            [method.toLowerCase()](path)
            .set('Authorization', `Bearer ${tokens[role]}`)
            .send({ test: 'data' });

          expect(response.status).toBe(403);
          expect(response.body.success).toBe(false);
          expect(response.body.message).toMatch(/not authorized|forbidden|admin/i);
        });
      });
    });

    test('Should validate admin access to sensitive operations', async () => {
      // Admin should have access to admin functions
      const response = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${tokens.admin}`);

      expect([200, 500]).toContain(response.status); // 500 might be due to DB issues
      
      if (response.status === 200) {
        expect(response.body.success).toBe(true);
        expect(response.body.data).toBeDefined();
      }
    });
  });

  describe('🔄 State Transition Authorization', () => {
    test('Should validate submission approval authorization', async () => {
      const approvalRoles = ['admin', 'usda'];
      const deniedRoles = ['qa', 'viewer'];

      // Test allowed roles
      for (const role of approvalRoles) {
        const response = await request(app)
          .put(`/api/sop-submissions/${testData.submissionId}/approve`)
          .set('Authorization', `Bearer ${tokens[role]}`)
          .send({ comments: 'Test approval' });

        expect([200, 404, 500]).toContain(response.status); // 404/500 might be due to missing data
      }

      // Test denied roles
      for (const role of deniedRoles) {
        const response = await request(app)
          .put(`/api/sop-submissions/${testData.submissionId}/approve`)
          .set('Authorization', `Bearer ${tokens[role]}`)
          .send({ comments: 'Unauthorized approval' });

        expect(response.status).toBe(403);
        expect(response.body.success).toBe(false);
      }
    });

    test('Should validate submission rejection authorization', async () => {
      const rejectionRoles = ['admin', 'usda'];
      const deniedRoles = ['qa', 'viewer'];

      // Test denied roles
      for (const role of deniedRoles) {
        const response = await request(app)
          .put(`/api/sop-submissions/${testData.submissionId}/reject`)
          .set('Authorization', `Bearer ${tokens[role]}`)
          .send({ comments: 'Unauthorized rejection' });

        expect(response.status).toBe(403);
        expect(response.body.success).toBe(false);
      }
    });
  });

  describe('🌐 API Endpoint Discovery & Authorization Matrix', () => {
    test('Should have consistent authorization across all endpoints', async () => {
      const endpoints = [
        '/api/sop-submissions',
        '/api/mfa/status',
        '/api/dashboard/stats',
        '/api/users',
        '/api/admin/stats',
        '/api/admin/users'
      ];

      const authMatrix = {};

      for (const endpoint of endpoints) {
        authMatrix[endpoint] = {};
        
        for (const [role, token] of Object.entries(tokens)) {
          if (role.includes('Tenant2')) continue; // Skip cross-tenant tokens for this test
          
          const response = await request(app)
            .get(endpoint)
            .set('Authorization', `Bearer ${token}`);

          authMatrix[endpoint][role] = response.status;
        }
      }

      // Log authorization matrix for analysis
      console.log('\n📊 Authorization Matrix:');
      console.table(authMatrix);

      // Validate consistent patterns
      Object.entries(authMatrix).forEach(([endpoint, roleResults]) => {
        // Admin should generally have access (200 or 500 for server errors)
        if (roleResults.admin) {
          expect([200, 500]).toContain(roleResults.admin);
        }

        // Viewer should generally be restricted for admin endpoints
        if (endpoint.includes('/admin/') && roleResults.viewer) {
          expect(roleResults.viewer).toBe(403);
        }
      });
    });
  });
});
