/**
 * CRITICAL: End-to-End SOP Submission Flow Tests
 * 
 * Tests the complete user journey from login to SOP submission and approval.
 * These tests ensure the entire system works together correctly.
 */

describe('🎯 Complete SOP Submission Flow - E2E', () => {
  let testUser: any;
  let adminUser: any;
  let testTemplate: any;

  beforeEach(() => {
    // Setup test data
    cy.task('db:seed').then((data: any) => {
      testUser = data.users.qa;
      adminUser = data.users.admin;
      testTemplate = data.templates.speciesVerification;
    });

    // Visit the application
    cy.visit('/');
  });

  describe('🔐 Authentication Flow', () => {
    it('should login successfully with valid credentials', () => {
      cy.get('[data-testid="email-input"]').type(testUser.email);
      cy.get('[data-testid="password-input"]').type('password123');
      cy.get('[data-testid="login-button"]').click();

      // Should redirect to dashboard
      cy.url().should('include', '/dashboard');
      cy.get('[data-testid="user-name"]').should('contain', testUser.name);
    });

    it('should show error for invalid credentials', () => {
      cy.get('[data-testid="email-input"]').type(testUser.email);
      cy.get('[data-testid="password-input"]').type('wrongpassword');
      cy.get('[data-testid="login-button"]').click();

      cy.get('[data-testid="error-message"]')
        .should('be.visible')
        .and('contain', 'Invalid credentials');
    });

    it('should logout successfully', () => {
      // Login first
      cy.login(testUser.email, 'password123');

      // Logout
      cy.get('[data-testid="user-menu"]').click();
      cy.get('[data-testid="logout-button"]').click();

      // Should redirect to login
      cy.url().should('include', '/login');
    });
  });

  describe('📋 SOP Form Creation Flow', () => {
    beforeEach(() => {
      cy.login(testUser.email, 'password123');
      cy.visit('/sop-forms');
    });

    it('should create new SOP Check 1 - Species Verification submission', () => {
      // Step 1: Select template
      cy.get('[data-testid="create-new-sop"]').click();
      cy.get('[data-testid="template-card"]')
        .contains('Species Verification')
        .click();

      // Step 2: Fill form
      cy.get('[data-testid="submitter-name"]').type('John Doe');
      cy.get('[data-testid="submission-date"]').type('2024-01-15');

      // Add entry
      cy.get('[data-testid="add-entry-button"]').click();
      cy.get('[data-testid="entry-0-owner"]').type('Test Farm LLC');
      cy.get('[data-testid="entry-0-species"]').select('beef');
      cy.get('[data-testid="entry-0-over30months"]').select('no');
      cy.get('[data-testid="entry-0-first-half-weight"]').type('150.5');
      cy.get('[data-testid="entry-0-second-half-weight"]').type('148.2');

      // Submit
      cy.get('[data-testid="submit-button"]').click();

      // Should show success message
      cy.get('[data-testid="success-alert"]')
        .should('be.visible')
        .and('contain', 'SOP submitted successfully');

      // Should redirect to submissions list
      cy.url().should('include', '/submissions');
      cy.get('[data-testid="submission-item"]')
        .should('contain', 'John Doe')
        .and('contain', 'Species Verification');
    });

    it('should save form as draft', () => {
      cy.get('[data-testid="create-new-sop"]').click();
      cy.get('[data-testid="template-card"]')
        .contains('Species Verification')
        .click();

      // Fill partial data
      cy.get('[data-testid="submitter-name"]').type('Jane Smith');

      // Save as draft
      cy.get('[data-testid="save-draft-button"]').click();

      cy.get('[data-testid="success-alert"]')
        .should('contain', 'Draft saved successfully');

      // Should appear in drafts
      cy.visit('/submissions?status=draft');
      cy.get('[data-testid="submission-item"]')
        .should('contain', 'Jane Smith')
        .and('contain', 'Draft');
    });

    it('should validate required fields', () => {
      cy.get('[data-testid="create-new-sop"]').click();
      cy.get('[data-testid="template-card"]')
        .contains('Species Verification')
        .click();

      // Try to submit without required fields
      cy.get('[data-testid="submit-button"]').click();

      // Should show validation errors
      cy.get('[data-testid="error-submitter-name"]')
        .should('be.visible')
        .and('contain', 'Submitter name is required');

      cy.get('[data-testid="error-entries"]')
        .should('be.visible')
        .and('contain', 'At least one entry is required');
    });

    it('should handle multiple form types', () => {
      const formTypes = [
        { name: 'Heat Pack Temperature', testId: 'heat-pack' },
        { name: 'Cooler Temperature', testId: 'cooler-temp' },
        { name: 'Product Receiving', testId: 'product-receiving' },
        { name: 'Weight Formulation', testId: 'weight-formulation' }
      ];

      formTypes.forEach((formType) => {
        cy.get('[data-testid="create-new-sop"]').click();
        cy.get('[data-testid="template-card"]')
          .contains(formType.name)
          .click();

        // Should load the appropriate form
        cy.get('[data-testid="form-title"]')
          .should('contain', formType.name);

        cy.get('[data-testid="submitter-name"]')
          .should('be.visible');

        // Go back to try next form type
        cy.get('[data-testid="back-button"]').click();
      });
    });
  });

  describe('📝 Form Editing and Updates', () => {
    beforeEach(() => {
      cy.login(testUser.email, 'password123');
      
      // Create a draft submission first
      cy.createDraftSubmission({
        formType: 'sop-check-1-species-verification',
        submitterName: 'Test User',
        submissionDate: '2024-01-15'
      }).then((submission) => {
        cy.wrap(submission.id).as('draftId');
      });
    });

    it('should edit existing draft submission', function() {
      cy.visit(`/submissions/${this.draftId}/edit`);

      // Update submitter name
      cy.get('[data-testid="submitter-name"]')
        .clear()
        .type('Updated User Name');

      // Add entry
      cy.get('[data-testid="add-entry-button"]').click();
      cy.get('[data-testid="entry-0-species"]').select('swine');

      // Save changes
      cy.get('[data-testid="save-draft-button"]').click();

      cy.get('[data-testid="success-alert"]')
        .should('contain', 'Changes saved successfully');

      // Verify changes persisted
      cy.reload();
      cy.get('[data-testid="submitter-name"]')
        .should('have.value', 'Updated User Name');
    });

    it('should prevent editing submitted forms', function() {
      // First submit the draft
      cy.request('POST', `/api/sop-submissions/${this.draftId}/submit`, {
        headers: { Authorization: `Bearer ${testUser.token}` }
      });

      // Try to visit edit page
      cy.visit(`/submissions/${this.draftId}/edit`);

      // Should show error or redirect
      cy.get('[data-testid="error-message"]')
        .should('contain', 'Cannot edit submitted forms');
    });
  });

  describe('🔍 Submission Review and Approval', () => {
    beforeEach(() => {
      // Create and submit a form as QA user
      cy.login(testUser.email, 'password123');
      cy.createAndSubmitSOP({
        formType: 'sop-check-1-species-verification',
        submitterName: 'Review Test User',
        entries: [{ species: 'beef', over30Months: 'no' }]
      }).then((submission) => {
        cy.wrap(submission.id).as('submissionId');
      });

      // Switch to admin user for review
      cy.login(adminUser.email, 'password123');
    });

    it('should approve submission as admin', function() {
      cy.visit('/approvals');

      // Find the submission
      cy.get('[data-testid="submission-item"]')
        .contains('Review Test User')
        .click();

      // Review the submission
      cy.get('[data-testid="submission-details"]')
        .should('contain', 'Review Test User')
        .and('contain', 'Species Verification');

      // Approve with comments
      cy.get('[data-testid="approve-button"]').click();
      cy.get('[data-testid="approval-comments"]')
        .type('Approved - all requirements met');
      cy.get('[data-testid="confirm-approve"]').click();

      // Should show success
      cy.get('[data-testid="success-alert"]')
        .should('contain', 'Submission approved successfully');

      // Status should update
      cy.get('[data-testid="submission-status"]')
        .should('contain', 'Approved');
    });

    it('should reject submission with correction requirements', function() {
      cy.visit('/approvals');

      cy.get('[data-testid="submission-item"]')
        .contains('Review Test User')
        .click();

      // Reject with reason
      cy.get('[data-testid="reject-button"]').click();
      cy.get('[data-testid="rejection-reason"]')
        .type('Temperature readings are outside acceptable range. Please verify and resubmit.');
      cy.get('[data-testid="correction-deadline"]')
        .type('2024-01-22');
      cy.get('[data-testid="confirm-reject"]').click();

      cy.get('[data-testid="success-alert"]')
        .should('contain', 'Submission rejected');

      cy.get('[data-testid="submission-status"]')
        .should('contain', 'Requires Correction');
    });

    it('should show audit trail for submission', function() {
      cy.visit(`/submissions/${this.submissionId}`);

      cy.get('[data-testid="audit-trail"]').should('be.visible');
      cy.get('[data-testid="audit-entry"]')
        .should('contain', 'Submitted by')
        .and('contain', testUser.name);
    });
  });

  describe('📊 Dashboard and Analytics', () => {
    beforeEach(() => {
      cy.login(testUser.email, 'password123');
      cy.visit('/dashboard');
    });

    it('should display dashboard statistics', () => {
      cy.get('[data-testid="stats-pending"]')
        .should('be.visible')
        .and('contain.text', /\d+/); // Should contain numbers

      cy.get('[data-testid="stats-approved"]')
        .should('be.visible');

      cy.get('[data-testid="stats-revision"]')
        .should('be.visible');
    });

    it('should show recent submissions', () => {
      cy.get('[data-testid="recent-submissions"]')
        .should('be.visible');

      cy.get('[data-testid="submission-item"]')
        .should('have.length.at.least', 1);
    });

    it('should navigate to detailed views', () => {
      cy.get('[data-testid="view-all-submissions"]').click();
      cy.url().should('include', '/submissions');

      cy.go('back');

      cy.get('[data-testid="view-all-approvals"]').click();
      cy.url().should('include', '/approvals');
    });
  });

  describe('🔍 Search and Filtering', () => {
    beforeEach(() => {
      cy.login(testUser.email, 'password123');
      cy.visit('/submissions');
    });

    it('should filter submissions by status', () => {
      cy.get('[data-testid="status-filter"]').select('approved');
      
      cy.get('[data-testid="submission-item"]').each(($item) => {
        cy.wrap($item).should('contain', 'Approved');
      });
    });

    it('should search submissions by submitter name', () => {
      cy.get('[data-testid="search-input"]').type('John Doe');
      cy.get('[data-testid="search-button"]').click();

      cy.get('[data-testid="submission-item"]')
        .should('contain', 'John Doe');
    });

    it('should filter by date range', () => {
      cy.get('[data-testid="date-from"]').type('2024-01-01');
      cy.get('[data-testid="date-to"]').type('2024-01-31');
      cy.get('[data-testid="apply-filters"]').click();

      // Should show only submissions in date range
      cy.get('[data-testid="submission-item"]')
        .should('have.length.at.least', 1);
    });
  });

  describe('🚨 Error Handling and Edge Cases', () => {
    beforeEach(() => {
      cy.login(testUser.email, 'password123');
    });

    it('should handle network errors gracefully', () => {
      // Simulate network failure
      cy.intercept('POST', '/api/sop-submissions', { forceNetworkError: true });

      cy.visit('/sop-forms');
      cy.get('[data-testid="create-new-sop"]').click();
      cy.get('[data-testid="template-card"]').first().click();

      cy.get('[data-testid="submitter-name"]').type('Network Test');
      cy.get('[data-testid="add-entry-button"]').click();
      cy.get('[data-testid="submit-button"]').click();

      cy.get('[data-testid="error-alert"]')
        .should('contain', 'Network error')
        .and('contain', 'Please try again');
    });

    it('should handle session expiration', () => {
      // Simulate expired token
      cy.window().then((win) => {
        win.localStorage.setItem('token', 'expired-token');
      });

      cy.visit('/dashboard');

      // Should redirect to login
      cy.url().should('include', '/login');
      cy.get('[data-testid="error-message"]')
        .should('contain', 'Session expired');
    });

    it('should handle large form submissions', () => {
      cy.visit('/sop-forms');
      cy.get('[data-testid="create-new-sop"]').click();
      cy.get('[data-testid="template-card"]').first().click();

      cy.get('[data-testid="submitter-name"]').type('Large Form Test');

      // Add many entries
      for (let i = 0; i < 50; i++) {
        cy.get('[data-testid="add-entry-button"]').click();
        cy.get(`[data-testid="entry-${i}-species"]`).select('beef');
      }

      cy.get('[data-testid="submit-button"]').click();

      // Should handle large submission
      cy.get('[data-testid="success-alert"]', { timeout: 10000 })
        .should('contain', 'submitted successfully');
    });
  });

  describe('📱 Mobile Responsiveness', () => {
    beforeEach(() => {
      cy.login(testUser.email, 'password123');
    });

    it('should work on mobile viewport', () => {
      cy.viewport('iphone-x');
      cy.visit('/dashboard');

      // Dashboard should be responsive
      cy.get('[data-testid="mobile-menu"]').should('be.visible');
      cy.get('[data-testid="stats-container"]').should('be.visible');
    });

    it('should handle form creation on mobile', () => {
      cy.viewport('iphone-x');
      cy.visit('/sop-forms');

      cy.get('[data-testid="create-new-sop"]').click();
      cy.get('[data-testid="template-card"]').first().click();

      // Form should be usable on mobile
      cy.get('[data-testid="submitter-name"]')
        .should('be.visible')
        .type('Mobile Test User');

      cy.get('[data-testid="add-entry-button"]').click();
      cy.get('[data-testid="submit-button"]').should('be.visible');
    });
  });
});
