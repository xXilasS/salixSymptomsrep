// Custom Cypress commands for SOP System testing

// Authentication commands
Cypress.Commands.add('login', (email, password) => {
  cy.session([email, password], () => {
    cy.visit('/login');
    cy.get('[data-cy=email-input]').type(email);
    cy.get('[data-cy=password-input]').type(password);
    cy.get('[data-cy=login-button]').click();
    cy.url().should('include', '/dashboard');
    
    // Store auth token
    cy.window().its('localStorage').invoke('getItem', 'authToken').should('exist');
  });
});

Cypress.Commands.add('loginAs', (role) => {
  const credentials = {
    qa: { email: 'qa-e2e@test.com', password: 'password123' },
    supervisor: { email: 'supervisor-e2e@test.com', password: 'password123' },
    manager: { email: 'manager-e2e@test.com', password: 'password123' },
    admin: { email: 'admin-e2e@test.com', password: 'password123' }
  };
  
  const { email, password } = credentials[role];
  cy.login(email, password);
});

Cypress.Commands.add('logout', () => {
  cy.get('[data-cy=user-menu]').click();
  cy.get('[data-cy=logout-button]').click();
  cy.url().should('include', '/login');
});

// Form interaction commands
Cypress.Commands.add('fillSOPForm', (formData) => {
  Object.entries(formData).forEach(([fieldName, value]) => {
    cy.get(`[data-cy=field-${fieldName}]`).clear().type(value);
  });
});

Cypress.Commands.add('submitSOPForm', () => {
  cy.get('[data-cy=submit-button]').click();
  cy.get('[data-cy=success-message]').should('be.visible');
});

Cypress.Commands.add('saveDraft', () => {
  cy.get('[data-cy=save-draft-button]').click();
  cy.get('[data-cy=success-message]').should('contain', 'Draft saved');
});

// Navigation commands
Cypress.Commands.add('navigateToSOPForms', () => {
  cy.get('[data-cy=nav-sop-forms]').click();
  cy.url().should('include', '/sop-forms');
});

Cypress.Commands.add('navigateToSubmissions', () => {
  cy.get('[data-cy=nav-submissions]').click();
  cy.url().should('include', '/submissions');
});

Cypress.Commands.add('navigateToTemplates', () => {
  cy.get('[data-cy=nav-templates]').click();
  cy.url().should('include', '/templates');
});

Cypress.Commands.add('navigateToReports', () => {
  cy.get('[data-cy=nav-reports]').click();
  cy.url().should('include', '/reports');
});

// Template management commands
Cypress.Commands.add('createTemplate', (templateData) => {
  cy.navigateToTemplates();
  cy.get('[data-cy=create-template-button]').click();
  
  cy.get('[data-cy=template-title]').type(templateData.title);
  cy.get('[data-cy=template-description]').type(templateData.description);
  cy.get('[data-cy=template-category]').select(templateData.category);
  
  // Add fields if provided
  if (templateData.fields) {
    templateData.fields.forEach((field, index) => {
      cy.get('[data-cy=add-field-button]').click();
      cy.get(`[data-cy=field-name-${index}]`).type(field.name);
      cy.get(`[data-cy=field-label-${index}]`).type(field.label);
      cy.get(`[data-cy=field-type-${index}]`).select(field.type);
      
      if (field.required) {
        cy.get(`[data-cy=field-required-${index}]`).check();
      }
      
      if (field.validation) {
        if (field.validation.min !== undefined) {
          cy.get(`[data-cy=field-min-${index}]`).type(field.validation.min.toString());
        }
        if (field.validation.max !== undefined) {
          cy.get(`[data-cy=field-max-${index}]`).type(field.validation.max.toString());
        }
      }
    });
  }
  
  cy.get('[data-cy=save-template-button]').click();
  cy.get('[data-cy=success-message]').should('contain', 'Template created successfully');
});

// Submission management commands
Cypress.Commands.add('approveSubmission', (submissionId, comment = '') => {
  cy.get(`[data-cy=submission-${submissionId}]`).click();
  cy.get('[data-cy=approve-button]').click();
  
  if (comment) {
    cy.get('[data-cy=approval-comment]').type(comment);
  }
  
  cy.get('[data-cy=confirm-approve-button]').click();
  cy.get('[data-cy=success-message]').should('contain', 'Submission approved');
});

Cypress.Commands.add('rejectSubmission', (submissionId, reason) => {
  cy.get(`[data-cy=submission-${submissionId}]`).click();
  cy.get('[data-cy=reject-button]').click();
  cy.get('[data-cy=rejection-reason]').type(reason);
  cy.get('[data-cy=confirm-reject-button]').click();
  cy.get('[data-cy=success-message]').should('contain', 'Submission rejected');
});

// Reporting commands
Cypress.Commands.add('generateReport', (reportType, dateRange = {}) => {
  cy.navigateToReports();
  cy.get('[data-cy=report-type]').select(reportType);
  
  if (dateRange.from) {
    cy.get('[data-cy=date-from]').type(dateRange.from);
  }
  if (dateRange.to) {
    cy.get('[data-cy=date-to]').type(dateRange.to);
  }
  
  cy.get('[data-cy=generate-report-button]').click();
  cy.get('[data-cy=report-results]').should('be.visible');
});

Cypress.Commands.add('exportReport', (format = 'pdf') => {
  cy.get(`[data-cy=export-${format}-button]`).click();
  cy.get('[data-cy=success-message]').should('contain', 'Report exported successfully');
});

// Accessibility commands
Cypress.Commands.add('checkAccessibility', (context = null, options = {}) => {
  cy.injectAxe();
  cy.checkA11y(context, options);
});

Cypress.Commands.add('tab', { prevSubject: 'element' }, (subject) => {
  return cy.wrap(subject).trigger('keydown', { key: 'Tab' });
});

// Performance commands
Cypress.Commands.add('measureLoadTime', (url, maxTime = 3000) => {
  const start = performance.now();
  cy.visit(url);
  cy.get('[data-cy=page-content]').should('be.visible');
  
  cy.then(() => {
    const loadTime = performance.now() - start;
    expect(loadTime).to.be.lessThan(maxTime);
    cy.log(`Page loaded in ${loadTime.toFixed(2)}ms`);
  });
});

// File upload commands
Cypress.Commands.add('uploadFile', (selector, fileName, fileType = 'application/pdf') => {
  cy.get(selector).selectFile({
    contents: Cypress.Buffer.from('file contents'),
    fileName: fileName,
    mimeType: fileType,
  });
});

// Wait for API calls
Cypress.Commands.add('waitForAPI', (alias, timeout = 10000) => {
  cy.wait(alias, { timeout });
});

// Custom assertions
Cypress.Commands.add('shouldHaveValidationError', (fieldName, errorMessage) => {
  cy.get(`[data-cy=field-${fieldName}]`)
    .parent()
    .find('[data-cy=field-error]')
    .should('contain', errorMessage);
});

Cypress.Commands.add('shouldBeDisabled', { prevSubject: 'element' }, (subject) => {
  return cy.wrap(subject).should('be.disabled');
});

Cypress.Commands.add('shouldBeEnabled', { prevSubject: 'element' }, (subject) => {
  return cy.wrap(subject).should('not.be.disabled');
});

// Database state commands (for test setup)
Cypress.Commands.add('seedDatabase', (data) => {
  cy.task('seedDatabase', data);
});

Cypress.Commands.add('clearDatabase', () => {
  cy.task('clearDatabase');
});

// Mock API responses
Cypress.Commands.add('mockAPIResponse', (method, url, response, statusCode = 200) => {
  cy.intercept(method, url, {
    statusCode,
    body: response
  });
});

// Error handling
Cypress.Commands.add('expectError', (errorMessage) => {
  cy.get('[data-cy=error-message]').should('contain', errorMessage);
});

Cypress.Commands.add('expectSuccess', (successMessage) => {
  cy.get('[data-cy=success-message]').should('contain', successMessage);
});

// Local storage helpers
Cypress.Commands.add('setAuthToken', (token) => {
  cy.window().its('localStorage').invoke('setItem', 'authToken', token);
});

Cypress.Commands.add('clearAuthToken', () => {
  cy.window().its('localStorage').invoke('removeItem', 'authToken');
});

// Network conditions simulation
Cypress.Commands.add('simulateSlowNetwork', () => {
  cy.intercept('**', (req) => {
    req.reply((res) => {
      // Add 2 second delay to simulate slow network
      return new Promise((resolve) => {
        setTimeout(() => resolve(res), 2000);
      });
    });
  });
});

Cypress.Commands.add('simulateOffline', () => {
  cy.intercept('**', { forceNetworkError: true });
});

// Mobile testing helpers
Cypress.Commands.add('setMobileViewport', () => {
  cy.viewport(375, 667); // iPhone SE dimensions
});

Cypress.Commands.add('setTabletViewport', () => {
  cy.viewport(768, 1024); // iPad dimensions
});

Cypress.Commands.add('setDesktopViewport', () => {
  cy.viewport(1920, 1080); // Desktop dimensions
});
