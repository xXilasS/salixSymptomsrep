describe('SOP Workflow End-to-End Tests', () => {
  let testUsers = {};

  before(() => {
    // Create test users for different roles
    cy.task('createTestUser', {
      email: 'qa-e2e@test.com',
      password: 'password123',
      role: 'qa',
      name: 'QA Tester'
    }).then((user) => {
      testUsers.qa = user;
    });

    cy.task('createTestUser', {
      email: 'supervisor-e2e@test.com',
      password: 'password123',
      role: 'supervisor',
      name: 'Supervisor Tester'
    }).then((user) => {
      testUsers.supervisor = user;
    });

    cy.task('createTestUser', {
      email: 'manager-e2e@test.com',
      password: 'password123',
      role: 'manager',
      name: 'Manager Tester'
    }).then((user) => {
      testUsers.manager = user;
    });
  });

  beforeEach(() => {
    // Reset database state
    cy.task('clearDatabase');
    cy.visit('/');
  });

  describe('Authentication Flow', () => {
    it('should login with valid credentials', () => {
      cy.visit('/login');
      
      cy.get('[data-cy=email-input]').type('qa-e2e@test.com');
      cy.get('[data-cy=password-input]').type('password123');
      cy.get('[data-cy=login-button]').click();
      
      cy.url().should('include', '/dashboard');
      cy.get('[data-cy=user-menu]').should('contain', 'QA Tester');
    });

    it('should reject invalid credentials', () => {
      cy.visit('/login');
      
      cy.get('[data-cy=email-input]').type('qa-e2e@test.com');
      cy.get('[data-cy=password-input]').type('wrongpassword');
      cy.get('[data-cy=login-button]').click();
      
      cy.get('[data-cy=error-message]').should('contain', 'Invalid credentials');
      cy.url().should('include', '/login');
    });

    it('should logout successfully', () => {
      cy.login('qa-e2e@test.com', 'password123');
      
      cy.get('[data-cy=user-menu]').click();
      cy.get('[data-cy=logout-button]').click();
      
      cy.url().should('include', '/login');
    });
  });

  describe('SOP Template Management', () => {
    beforeEach(() => {
      cy.login('supervisor-e2e@test.com', 'password123');
    });

    it('should create a new SOP template', () => {
      cy.visit('/templates');
      
      cy.get('[data-cy=create-template-button]').click();
      cy.get('[data-cy=template-title]').type('Temperature Monitoring');
      cy.get('[data-cy=template-description]').type('Daily temperature checks for coolers');
      cy.get('[data-cy=template-category]').select('temperature');
      
      // Add form fields
      cy.get('[data-cy=add-field-button]').click();
      cy.get('[data-cy=field-name]').type('temperature');
      cy.get('[data-cy=field-label]').type('Temperature (°F)');
      cy.get('[data-cy=field-type]').select('number');
      cy.get('[data-cy=field-required]').check();
      
      cy.get('[data-cy=save-template-button]').click();
      
      cy.get('[data-cy=success-message]').should('contain', 'Template created successfully');
      cy.url().should('include', '/templates');
    });

    it('should edit existing template', () => {
      // Create a template first
      cy.task('createTestTemplate', {
        title: 'Existing Template',
        description: 'Template to edit'
      });

      cy.visit('/templates');
      cy.get('[data-cy=template-card]').first().find('[data-cy=edit-button]').click();
      
      cy.get('[data-cy=template-title]').clear().type('Updated Template');
      cy.get('[data-cy=save-template-button]').click();
      
      cy.get('[data-cy=success-message]').should('contain', 'Template updated successfully');
    });
  });

  describe('SOP Submission Workflow', () => {
    beforeEach(() => {
      // Create a test template
      cy.task('createTestTemplate', {
        title: 'Cooler Temperature Check',
        fields: [
          {
            name: 'temperature',
            type: 'number',
            label: 'Temperature (°F)',
            required: true,
            validation: { min: 32, max: 40 }
          },
          {
            name: 'time',
            type: 'time',
            label: 'Check Time',
            required: true
          },
          {
            name: 'inspector',
            type: 'text',
            label: 'Inspector Name',
            required: true
          }
        ]
      });
    });

    it('should complete full SOP submission as QA', () => {
      cy.login('qa-e2e@test.com', 'password123');
      
      cy.visit('/sop-forms');
      cy.get('[data-cy=template-card]').first().click();
      
      // Fill out the form
      cy.get('[data-cy=field-temperature]').type('38');
      cy.get('[data-cy=field-time]').type('08:30');
      cy.get('[data-cy=field-inspector]').type('John Doe');
      
      // Submit the form
      cy.get('[data-cy=submit-button]').click();
      
      cy.get('[data-cy=success-message]').should('contain', 'SOP submitted successfully');
      cy.url().should('include', '/submissions');
      
      // Verify submission appears in list
      cy.get('[data-cy=submission-card]').should('contain', 'Cooler Temperature Check');
      cy.get('[data-cy=submission-status]').should('contain', 'Pending');
    });

    it('should validate form fields', () => {
      cy.login('qa-e2e@test.com', 'password123');
      
      cy.visit('/sop-forms');
      cy.get('[data-cy=template-card]').first().click();
      
      // Try to submit without required fields
      cy.get('[data-cy=submit-button]').click();
      
      cy.get('[data-cy=field-error]').should('contain', 'This field is required');
      
      // Test validation rules
      cy.get('[data-cy=field-temperature]').type('50'); // Above max
      cy.get('[data-cy=field-time]').type('08:30');
      cy.get('[data-cy=field-inspector]').type('John Doe');
      
      cy.get('[data-cy=submit-button]').click();
      cy.get('[data-cy=field-error]').should('contain', 'Temperature must be between 32 and 40');
    });

    it('should save draft and resume later', () => {
      cy.login('qa-e2e@test.com', 'password123');
      
      cy.visit('/sop-forms');
      cy.get('[data-cy=template-card]').first().click();
      
      // Partially fill form
      cy.get('[data-cy=field-temperature]').type('38');
      cy.get('[data-cy=field-time]').type('08:30');
      
      // Save as draft
      cy.get('[data-cy=save-draft-button]').click();
      
      cy.get('[data-cy=success-message]').should('contain', 'Draft saved');
      
      // Navigate away and back
      cy.visit('/dashboard');
      cy.visit('/submissions');
      
      // Find and resume draft
      cy.get('[data-cy=draft-card]').first().find('[data-cy=resume-button]').click();
      
      // Verify form data is preserved
      cy.get('[data-cy=field-temperature]').should('have.value', '38');
      cy.get('[data-cy=field-time]').should('have.value', '08:30');
      cy.get('[data-cy=field-inspector]').should('have.value', '');
    });
  });

  describe('Approval Workflow', () => {
    let submissionId;

    beforeEach(() => {
      // Create a pending submission
      cy.task('createTestSubmission', {
        status: 'pending',
        title: 'Test Submission for Approval'
      }).then((submission) => {
        submissionId = submission._id;
      });
    });

    it('should approve submission as supervisor', () => {
      cy.login('supervisor-e2e@test.com', 'password123');
      
      cy.visit('/submissions/pending');
      cy.get('[data-cy=submission-card]').first().click();
      
      // Review submission details
      cy.get('[data-cy=submission-title]').should('contain', 'Test Submission for Approval');
      cy.get('[data-cy=submission-status]').should('contain', 'Pending');
      
      // Approve submission
      cy.get('[data-cy=approve-button]').click();
      cy.get('[data-cy=approval-comment]').type('All data looks correct');
      cy.get('[data-cy=confirm-approve-button]').click();
      
      cy.get('[data-cy=success-message]').should('contain', 'Submission approved');
      cy.get('[data-cy=submission-status]').should('contain', 'Approved');
    });

    it('should reject submission with reason', () => {
      cy.login('supervisor-e2e@test.com', 'password123');
      
      cy.visit('/submissions/pending');
      cy.get('[data-cy=submission-card]').first().click();
      
      // Reject submission
      cy.get('[data-cy=reject-button]').click();
      cy.get('[data-cy=rejection-reason]').type('Temperature reading seems incorrect');
      cy.get('[data-cy=confirm-reject-button]').click();
      
      cy.get('[data-cy=success-message]').should('contain', 'Submission rejected');
      cy.get('[data-cy=submission-status]').should('contain', 'Rejected');
      cy.get('[data-cy=rejection-reason-display]').should('contain', 'Temperature reading seems incorrect');
    });

    it('should not allow QA to approve submissions', () => {
      cy.login('qa-e2e@test.com', 'password123');
      
      cy.visit('/submissions/pending');
      cy.get('[data-cy=submission-card]').first().click();
      
      // Approve button should not be visible for QA
      cy.get('[data-cy=approve-button]').should('not.exist');
      cy.get('[data-cy=reject-button]').should('not.exist');
    });
  });

  describe('Reporting and Analytics', () => {
    beforeEach(() => {
      // Create test data for reports
      cy.task('createTestData', {
        submissions: 10,
        templates: 3,
        users: 5
      });
    });

    it('should generate compliance report as manager', () => {
      cy.login('manager-e2e@test.com', 'password123');
      
      cy.visit('/reports');
      cy.get('[data-cy=report-type]').select('compliance');
      cy.get('[data-cy=date-from]').type('2024-01-01');
      cy.get('[data-cy=date-to]').type('2024-12-31');
      cy.get('[data-cy=generate-report-button]').click();
      
      cy.get('[data-cy=report-results]').should('be.visible');
      cy.get('[data-cy=total-submissions]').should('contain', '10');
      
      // Test export functionality
      cy.get('[data-cy=export-pdf-button]').click();
      cy.get('[data-cy=success-message]').should('contain', 'Report exported successfully');
    });

    it('should show dashboard analytics', () => {
      cy.login('manager-e2e@test.com', 'password123');
      
      cy.visit('/dashboard');
      
      // Check dashboard widgets
      cy.get('[data-cy=pending-submissions-count]').should('be.visible');
      cy.get('[data-cy=approved-submissions-count]').should('be.visible');
      cy.get('[data-cy=compliance-rate]').should('be.visible');
      
      // Check charts are rendered
      cy.get('[data-cy=submissions-chart]').should('be.visible');
      cy.get('[data-cy=compliance-trend-chart]').should('be.visible');
    });
  });

  describe('Accessibility', () => {
    beforeEach(() => {
      cy.login('qa-e2e@test.com', 'password123');
    });

    it('should be accessible with keyboard navigation', () => {
      cy.visit('/dashboard');
      
      // Test tab navigation
      cy.get('body').tab();
      cy.focused().should('have.attr', 'data-cy', 'main-nav');
      
      cy.focused().tab();
      cy.focused().should('have.attr', 'data-cy', 'dashboard-link');
    });

    it('should have proper ARIA labels', () => {
      cy.visit('/sop-forms');
      
      cy.get('[data-cy=template-card]').first().should('have.attr', 'aria-label');
      cy.get('[data-cy=create-submission-button]').should('have.attr', 'aria-describedby');
    });

    it('should pass accessibility audit', () => {
      cy.visit('/dashboard');
      cy.injectAxe();
      cy.checkA11y();
    });
  });

  describe('Performance', () => {
    it('should load dashboard within performance budget', () => {
      cy.login('qa-e2e@test.com', 'password123');
      
      const start = performance.now();
      cy.visit('/dashboard');
      cy.get('[data-cy=dashboard-content]').should('be.visible');
      
      cy.then(() => {
        const loadTime = performance.now() - start;
        expect(loadTime).to.be.lessThan(3000); // 3 second budget
      });
    });

    it('should handle large form submissions efficiently', () => {
      cy.login('qa-e2e@test.com', 'password123');
      
      // Create template with many fields
      cy.task('createLargeTemplate', { fieldCount: 50 });
      
      cy.visit('/sop-forms');
      cy.get('[data-cy=template-card]').first().click();
      
      // Form should render within reasonable time
      cy.get('[data-cy=form-container]').should('be.visible');
      cy.get('[data-cy=form-field]').should('have.length', 50);
    });
  });
});
