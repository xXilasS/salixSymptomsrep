/**
 * Unit Tests for Validation Middleware
 * Tests the enhanced express-validator validation rules
 */

const request = require('supertest');
const express = require('express');
const { 
  userValidationRules, 
  sopTemplateValidationRules,
  sopSubmissionValidationRules,
  authValidationRules,
  validatePagination,
  validateDateRange
} = require('../../src/middleware/validation');

// Create test app
const createTestApp = (validationRules) => {
  const app = express();
  app.use(express.json());
  
  app.post('/test', validationRules, (req, res) => {
    res.status(200).json({ success: true, message: 'Validation passed' });
  });
  
  return app;
};

describe('Validation Middleware Tests', () => {
  
  describe('User Validation Rules', () => {
    const app = createTestApp(userValidationRules.create);
    
    test('should pass with valid user data', async () => {
      const validUser = {
        name: 'John Doe',
        email: 'john.doe@example.com',
        password: 'SecurePass123',
        role: 'qa'
      };
      
      const response = await request(app)
        .post('/test')
        .send(validUser);
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
    
    test('should fail with invalid email', async () => {
      const invalidUser = {
        name: 'John Doe',
        email: 'invalid-email',
        password: 'SecurePass123',
        role: 'qa'
      };
      
      const response = await request(app)
        .post('/test')
        .send(invalidUser);
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: 'email',
            message: 'Please provide a valid email address'
          })
        ])
      );
    });
    
    test('should fail with weak password', async () => {
      const invalidUser = {
        name: 'John Doe',
        email: 'john.doe@example.com',
        password: 'weak',
        role: 'qa'
      };
      
      const response = await request(app)
        .post('/test')
        .send(invalidUser);
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: 'password'
          })
        ])
      );
    });
    
    test('should fail with invalid role', async () => {
      const invalidUser = {
        name: 'John Doe',
        email: 'john.doe@example.com',
        password: 'SecurePass123',
        role: 'invalid-role'
      };
      
      const response = await request(app)
        .post('/test')
        .send(invalidUser);
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: 'role',
            message: 'Invalid role specified'
          })
        ])
      );
    });
  });
  
  describe('SOP Template Validation Rules', () => {
    const app = createTestApp(sopTemplateValidationRules.create);
    
    test('should pass with valid SOP template data', async () => {
      const validTemplate = {
        title: 'Temperature Monitoring SOP',
        description: 'Standard operating procedure for monitoring temperature in food processing',
        documentNumber: 'SOP-TEMP-001',
        sections: [
          {
            title: 'Equipment Setup',
            content: 'Detailed instructions for equipment setup'
          }
        ]
      };
      
      const response = await request(app)
        .post('/test')
        .send(validTemplate);
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
    
    test('should fail with short title', async () => {
      const invalidTemplate = {
        title: 'AB',
        description: 'Standard operating procedure for monitoring temperature',
        documentNumber: 'SOP-TEMP-001',
        sections: [
          {
            title: 'Equipment Setup',
            content: 'Detailed instructions'
          }
        ]
      };
      
      const response = await request(app)
        .post('/test')
        .send(invalidTemplate);
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
    
    test('should fail with invalid document number format', async () => {
      const invalidTemplate = {
        title: 'Temperature Monitoring SOP',
        description: 'Standard operating procedure for monitoring temperature',
        documentNumber: 'invalid document number!',
        sections: [
          {
            title: 'Equipment Setup',
            content: 'Detailed instructions'
          }
        ]
      };
      
      const response = await request(app)
        .post('/test')
        .send(invalidTemplate);
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
    
    test('should fail with empty sections array', async () => {
      const invalidTemplate = {
        title: 'Temperature Monitoring SOP',
        description: 'Standard operating procedure for monitoring temperature',
        documentNumber: 'SOP-TEMP-001',
        sections: []
      };
      
      const response = await request(app)
        .post('/test')
        .send(invalidTemplate);
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });
  
  describe('Authentication Validation Rules', () => {
    const app = createTestApp(authValidationRules.login);
    
    test('should pass with valid login credentials', async () => {
      const validLogin = {
        email: 'user@example.com',
        password: 'password123'
      };
      
      const response = await request(app)
        .post('/test')
        .send(validLogin);
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
    
    test('should fail with missing password', async () => {
      const invalidLogin = {
        email: 'user@example.com'
      };
      
      const response = await request(app)
        .post('/test')
        .send(invalidLogin);
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: 'password',
            message: 'Password is required'
          })
        ])
      );
    });
  });
  
  describe('Pagination Validation', () => {
    const app = express();
    app.use(express.json());
    app.get('/test', validatePagination, (req, res) => {
      res.status(200).json({ success: true, message: 'Validation passed' });
    });
    
    test('should pass with valid pagination parameters', async () => {
      const response = await request(app)
        .get('/test?page=1&limit=10');
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
    
    test('should fail with invalid page parameter', async () => {
      const response = await request(app)
        .get('/test?page=0&limit=10');
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
    
    test('should fail with limit exceeding maximum', async () => {
      const response = await request(app)
        .get('/test?page=1&limit=150');
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });
  
  describe('Date Range Validation', () => {
    const app = express();
    app.use(express.json());
    app.get('/test', validateDateRange, (req, res) => {
      res.status(200).json({ success: true, message: 'Validation passed' });
    });
    
    test('should pass with valid ISO 8601 dates', async () => {
      const response = await request(app)
        .get('/test?startDate=2023-01-01T00:00:00.000Z&endDate=2023-12-31T23:59:59.999Z');
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
    
    test('should fail with invalid date format', async () => {
      const response = await request(app)
        .get('/test?startDate=invalid-date&endDate=2023-12-31');
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });
});
