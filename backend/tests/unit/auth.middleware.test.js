/**
 * CRITICAL: Authentication Middleware Tests
 * 
 * Tests the authentication and authorization middleware that protects all API endpoints.
 * Security vulnerabilities here could compromise the entire system.
 */

const jwt = require('jsonwebtoken');
const { protect, authorize } = require('../../src/middleware/auth');
const User = require('../../src/models/User');

// Mock response object
const createMockResponse = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

// Mock next function
const mockNext = jest.fn();

describe('🔐 Authentication Middleware - Security Critical', () => {
  let mockReq;
  let mockRes;
  let testUser;
  let validToken;

  beforeEach(async () => {
    mockReq = {
      headers: {},
      user: null
    };
    mockRes = createMockResponse();
    mockNext.mockClear();

    // Create test user
    testUser = await global.testUtils.createTestUser({
      role: 'qa',
      isActive: true
    });

    // Generate valid JWT token
    validToken = global.testUtils.generateJWT(testUser._id, testUser.role);
  });

  describe('protect middleware - Token Validation', () => {
    test('should authenticate valid Bearer token', async () => {
      mockReq.headers.authorization = `Bearer ${validToken}`;

      await protect(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
      expect(mockReq.user).toBeDefined();
      expect(mockReq.user._id.toString()).toBe(testUser._id.toString());
    });

    test('should reject request without token', async () => {
      await protect(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringContaining('Not authorized')
        })
      );
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('should reject malformed Bearer token', async () => {
      mockReq.headers.authorization = 'Bearer invalid-token-format';

      await protect(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringContaining('Not authorized')
        })
      );
    });

    test('should reject expired token', async () => {
      // Create expired token
      const expiredToken = jwt.sign(
        { id: testUser._id, role: testUser.role },
        process.env.JWT_SECRET || 'test-secret',
        { expiresIn: '-1h' } // Expired 1 hour ago
      );

      mockReq.headers.authorization = `Bearer ${expiredToken}`;

      await protect(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringContaining('Not authorized')
        })
      );
    });

    test('should reject token with invalid signature', async () => {
      const invalidToken = jwt.sign(
        { id: testUser._id, role: testUser.role },
        'wrong-secret', // Different secret
        { expiresIn: '1h' }
      );

      mockReq.headers.authorization = `Bearer ${invalidToken}`;

      await protect(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringContaining('Not authorized')
        })
      );
    });

    test('should reject token for non-existent user', async () => {
      const mongoose = require('mongoose');
      const nonExistentUserId = new mongoose.Types.ObjectId();
      const tokenForNonExistentUser = jwt.sign(
        { id: nonExistentUserId, role: 'qa' },
        process.env.JWT_SECRET || 'test-secret',
        { expiresIn: '1h' }
      );

      mockReq.headers.authorization = `Bearer ${tokenForNonExistentUser}`;

      await protect(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringContaining('User not found')
        })
      );
    });

    test('should reject token for inactive user', async () => {
      // Deactivate user
      await User.findByIdAndUpdate(testUser._id, { isActive: false });

      mockReq.headers.authorization = `Bearer ${validToken}`;

      await protect(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringContaining('User account is inactive')
        })
      );
    });

    test('should handle cookie-based authentication as fallback', async () => {
      mockReq.cookies = { token: validToken };

      await protect(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
      expect(mockReq.user).toBeDefined();
    });
  });

  describe('authorize middleware - Role-Based Access Control', () => {
    beforeEach(async () => {
      // Set up authenticated request
      mockReq.user = testUser;
    });

    test('should allow access for authorized role', async () => {
      const authorizeQA = authorize('qa', 'admin');

      await authorizeQA(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    test('should deny access for unauthorized role', async () => {
      const authorizeAdmin = authorize('admin');

      await authorizeAdmin(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringContaining('is not authorized')
        })
      );
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('should handle multiple allowed roles', async () => {
      const authorizeMultiple = authorize('qa', 'admin', 'usda');

      await authorizeMultiple(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    test('should handle legacy role field', async () => {
      // Test user with legacyRole instead of role
      const userWithLegacyRole = await global.testUtils.createTestUser({
        email: `legacy-${Date.now()}@example.com`,
        legacyRole: 'admin',
        role: undefined
      });

      mockReq.user = userWithLegacyRole;
      const authorizeAdmin = authorize('admin');

      await authorizeAdmin(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    test('should deny access when no role is present', async () => {
      mockReq.user = {
        _id: testUser._id,
        // No role or legacyRole
      };

      const authorizeAny = authorize('qa');

      await authorizeAny(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringContaining('no role assigned')
        })
      );
    });
  });

  describe('Security Edge Cases', () => {
    test('should handle JWT payload manipulation attempts', async () => {
      // Create token with manipulated payload
      const manipulatedPayload = {
        id: testUser._id,
        role: 'admin', // User is actually 'qa' but trying to escalate
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600
      };

      // This should fail because the signature won't match
      const manipulatedToken = jwt.sign(
        manipulatedPayload,
        'wrong-secret'
      );

      mockReq.headers.authorization = `Bearer ${manipulatedToken}`;

      await protect(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
    });

    test('should handle concurrent token validation', async () => {
      const requests = Array(10).fill().map(() => ({
        headers: { authorization: `Bearer ${validToken}` },
        user: null
      }));

      const promises = requests.map(req => 
        protect(req, mockRes, mockNext)
      );

      await Promise.all(promises);

      // All should succeed
      expect(mockNext).toHaveBeenCalledTimes(10);
    });

    test('should handle malformed authorization header', async () => {
      const malformedHeaders = [
        'Bearer', // Missing token
        'Basic dGVzdA==', // Wrong auth type
        'Bearer token1 token2', // Multiple tokens
        'bearer lowercase', // Wrong case
        ''
      ];

      for (const header of malformedHeaders) {
        mockReq.headers.authorization = header;
        mockNext.mockClear();

        await protect(mockReq, mockRes, mockNext);

        expect(mockNext).not.toHaveBeenCalled();
        expect(mockRes.status).toHaveBeenCalledWith(401);
      }
    });
  });

  describe('Performance and Reliability', () => {
    test('should handle database errors during user lookup', async () => {
      // Mock database error with proper chaining
      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
        select: jest.fn().mockRejectedValueOnce(new Error('Database connection failed'))
      };

      jest.spyOn(User, 'findById').mockReturnValueOnce(mockQuery);

      mockReq.headers.authorization = `Bearer ${validToken}`;

      await protect(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: 'Server error during authentication'
        })
      );
    });

    test('should complete authentication within reasonable time', async () => {
      const startTime = Date.now();
      
      mockReq.headers.authorization = `Bearer ${validToken}`;
      await protect(mockReq, mockRes, mockNext);
      
      const endTime = Date.now();
      const duration = endTime - startTime;

      // Should complete within 100ms under normal conditions
      expect(duration).toBeLessThan(100);
    });
  });
});
