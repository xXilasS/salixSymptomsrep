/**
 * 🎭 E2E SOP WORKFLOW TESTS
 * End-to-end testing of complete SOP submission workflows
 */

import { test, expect, Page } from '@playwright/test';

// Test data
const testUsers = {
  admin: { email: 'admin@test.com', password: 'TestPass123!' },
  qa: { email: 'qa@test.com', password: 'TestPass123!' },
  manager: { email: 'manager@test.com', password: 'TestPass123!' }
};

const testSOP = {
  template: 'Daily Sanitation Checklist',
  data: {
    cleaning_start_time: '06:00',
    sanitizer_concentration: '150',
    cleaning_completion_time: '07:30',
    inspector_signature: 'John Doe'
  }
};

// Page Object Model
class LoginPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('/login');
  }

  async login(email: string, password: string) {
    await this.page.fill('[data-testid="email-input"]', email);
    await this.page.fill('[data-testid="password-input"]', password);
    await this.page.click('[data-testid="login-button"]');
    
    // Wait for navigation to dashboard
    await this.page.waitForURL('/dashboard');
  }

  async expectLoginError() {
    await expect(this.page.locator('[data-testid="error-message"]')).toBeVisible();
  }
}

class DashboardPage {
  constructor(private page: Page) {}

  async expectToBeVisible() {
    await expect(this.page.locator('[data-testid="dashboard-container"]')).toBeVisible();
  }

  async navigateToSOPSubmission() {
    await this.page.click('[data-testid="new-sop-button"]');
    await this.page.waitForURL('/sop-forms');
  }

  async getMetricValue(metric: string): Promise<string> {
    return await this.page.locator(`[data-testid="${metric}-metric"]`).textContent() || '';
  }
}

class SOPFormPage {
  constructor(private page: Page) {}

  async selectTemplate(templateName: string) {
    await this.page.click(`[data-testid="template-${templateName}"]`);
    await this.page.waitForSelector('[data-testid="sop-form"]');
  }

  async fillForm(data: Record<string, string>) {
    for (const [field, value] of Object.entries(data)) {
      const input = this.page.locator(`[name="${field}"]`);
      const inputType = await input.getAttribute('type');
      
      if (inputType === 'time') {
        await input.fill(value);
      } else if (inputType === 'number') {
        await input.fill(value);
      } else {
        await input.fill(value);
      }
    }
  }

  async submitForm() {
    await this.page.click('[data-testid="submit-sop-button"]');
    
    // Wait for success message
    await expect(this.page.locator('[data-testid="success-message"]')).toBeVisible();
  }

  async expectValidationError(field: string) {
    await expect(this.page.locator(`[data-testid="${field}-error"]`)).toBeVisible();
  }
}

class SubmissionsPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('/submissions');
  }

  async searchSubmissions(query: string) {
    await this.page.fill('[data-testid="search-input"]', query);
    await this.page.press('[data-testid="search-input"]', 'Enter');
  }

  async filterByStatus(status: string) {
    await this.page.selectOption('[data-testid="status-filter"]', status);
  }

  async openSubmission(documentNumber: string) {
    await this.page.click(`[data-testid="submission-${documentNumber}"]`);
  }

  async approveSubmission(notes?: string) {
    await this.page.click('[data-testid="approve-button"]');
    
    if (notes) {
      await this.page.fill('[data-testid="review-notes"]', notes);
    }
    
    await this.page.click('[data-testid="confirm-approval"]');
    
    // Wait for status update
    await expect(this.page.locator('[data-testid="status-approved"]')).toBeVisible();
  }

  async rejectSubmission(reason: string) {
    await this.page.click('[data-testid="reject-button"]');
    await this.page.fill('[data-testid="rejection-reason"]', reason);
    await this.page.click('[data-testid="confirm-rejection"]');
    
    // Wait for status update
    await expect(this.page.locator('[data-testid="status-rejected"]')).toBeVisible();
  }
}

// Test setup
test.beforeEach(async ({ page }) => {
  // Set up test data if needed
  await page.goto('/');
});

test.describe('🔐 Authentication Flow', () => {
  test('should login with valid credentials', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const dashboardPage = new DashboardPage(page);

    await loginPage.goto();
    await loginPage.login(testUsers.qa.email, testUsers.qa.password);
    await dashboardPage.expectToBeVisible();
  });

  test('should reject invalid credentials', async ({ page }) => {
    const loginPage = new LoginPage(page);

    await loginPage.goto();
    await loginPage.login('invalid@test.com', 'wrongpassword');
    await loginPage.expectLoginError();
  });

  test('should enforce MFA when enabled', async ({ page }) => {
    // This test would require MFA setup in test environment
    test.skip('MFA testing requires special setup');
  });
});

test.describe('📋 SOP Submission Workflow', () => {
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(testUsers.qa.email, testUsers.qa.password);
  });

  test('should complete full SOP submission workflow', async ({ page }) => {
    const dashboardPage = new DashboardPage(page);
    const sopFormPage = new SOPFormPage(page);

    // Navigate to SOP form
    await dashboardPage.navigateToSOPSubmission();

    // Select template and fill form
    await sopFormPage.selectTemplate(testSOP.template);
    await sopFormPage.fillForm(testSOP.data);

    // Submit form
    await sopFormPage.submitForm();

    // Verify submission appears in dashboard
    await page.goto('/dashboard');
    await expect(page.locator('[data-testid="recent-submissions"]')).toContainText('Daily Sanitation');
  });

  test('should validate required fields', async ({ page }) => {
    const dashboardPage = new DashboardPage(page);
    const sopFormPage = new SOPFormPage(page);

    await dashboardPage.navigateToSOPSubmission();
    await sopFormPage.selectTemplate(testSOP.template);

    // Try to submit without filling required fields
    await page.click('[data-testid="submit-sop-button"]');

    // Should show validation errors
    await sopFormPage.expectValidationError('cleaning_start_time');
    await sopFormPage.expectValidationError('sanitizer_concentration');
  });

  test('should validate field constraints', async ({ page }) => {
    const dashboardPage = new DashboardPage(page);
    const sopFormPage = new SOPFormPage(page);

    await dashboardPage.navigateToSOPSubmission();
    await sopFormPage.selectTemplate(testSOP.template);

    // Fill with invalid data
    await sopFormPage.fillForm({
      cleaning_start_time: '06:00',
      sanitizer_concentration: '300' // Exceeds max limit
    });

    await page.click('[data-testid="submit-sop-button"]');
    await sopFormPage.expectValidationError('sanitizer_concentration');
  });

  test('should save draft and resume later', async ({ page }) => {
    const dashboardPage = new DashboardPage(page);
    const sopFormPage = new SOPFormPage(page);

    await dashboardPage.navigateToSOPSubmission();
    await sopFormPage.selectTemplate(testSOP.template);

    // Partially fill form
    await sopFormPage.fillForm({
      cleaning_start_time: '06:00'
    });

    // Save as draft
    await page.click('[data-testid="save-draft-button"]');
    await expect(page.locator('[data-testid="draft-saved-message"]')).toBeVisible();

    // Navigate away and back
    await page.goto('/dashboard');
    await page.goto('/sop-forms');

    // Should show draft option
    await expect(page.locator('[data-testid="resume-draft"]')).toBeVisible();
    
    // Resume draft
    await page.click('[data-testid="resume-draft"]');
    
    // Should have saved data
    await expect(page.locator('[name="cleaning_start_time"]')).toHaveValue('06:00');
  });
});

test.describe('✅ Approval Workflow', () => {
  let submissionId: string;

  test.beforeEach(async ({ page }) => {
    // Create a submission as QA user first
    const loginPage = new LoginPage(page);
    const dashboardPage = new DashboardPage(page);
    const sopFormPage = new SOPFormPage(page);

    await loginPage.goto();
    await loginPage.login(testUsers.qa.email, testUsers.qa.password);
    await dashboardPage.navigateToSOPSubmission();
    await sopFormPage.selectTemplate(testSOP.template);
    await sopFormPage.fillForm(testSOP.data);
    await sopFormPage.submitForm();

    // Extract submission ID from URL or response
    submissionId = await page.locator('[data-testid="submission-id"]').textContent() || '';

    // Logout
    await page.click('[data-testid="logout-button"]');
  });

  test('should approve submission as manager', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const submissionsPage = new SubmissionsPage(page);

    // Login as manager
    await loginPage.goto();
    await loginPage.login(testUsers.manager.email, testUsers.manager.password);

    // Navigate to submissions
    await submissionsPage.goto();

    // Find and approve the submission
    await submissionsPage.filterByStatus('submitted');
    await submissionsPage.openSubmission(submissionId);
    await submissionsPage.approveSubmission('All requirements met');

    // Verify approval notification
    await expect(page.locator('[data-testid="approval-notification"]')).toBeVisible();
  });

  test('should reject submission with reason', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const submissionsPage = new SubmissionsPage(page);

    await loginPage.goto();
    await loginPage.login(testUsers.manager.email, testUsers.manager.password);

    await submissionsPage.goto();
    await submissionsPage.filterByStatus('submitted');
    await submissionsPage.openSubmission(submissionId);
    await submissionsPage.rejectSubmission('Sanitizer concentration reading unclear');

    // Verify rejection notification
    await expect(page.locator('[data-testid="rejection-notification"]')).toBeVisible();
  });

  test('should prevent QA user from approving own submission', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const submissionsPage = new SubmissionsPage(page);

    // Login as QA user (who created the submission)
    await loginPage.goto();
    await loginPage.login(testUsers.qa.email, testUsers.qa.password);

    await submissionsPage.goto();
    await submissionsPage.openSubmission(submissionId);

    // Approve button should not be visible or should be disabled
    await expect(page.locator('[data-testid="approve-button"]')).not.toBeVisible();
  });
});

test.describe('🔍 Search and Filtering', () => {
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(testUsers.manager.email, testUsers.manager.password);
  });

  test('should search submissions by document number', async ({ page }) => {
    const submissionsPage = new SubmissionsPage(page);

    await submissionsPage.goto();
    await submissionsPage.searchSubmissions('DOC-20250711');

    // Should show filtered results
    await expect(page.locator('[data-testid="search-results"]')).toBeVisible();
    await expect(page.locator('[data-testid="submission-row"]')).toContainText('DOC-20250711');
  });

  test('should filter submissions by status', async ({ page }) => {
    const submissionsPage = new SubmissionsPage(page);

    await submissionsPage.goto();
    await submissionsPage.filterByStatus('approved');

    // Should only show approved submissions
    const statusBadges = page.locator('[data-testid="status-badge"]');
    await expect(statusBadges.first()).toContainText('Approved');
  });

  test('should filter submissions by date range', async ({ page }) => {
    await page.goto('/submissions');

    // Set date range
    await page.fill('[data-testid="date-from"]', '2025-07-01');
    await page.fill('[data-testid="date-to"]', '2025-07-31');
    await page.click('[data-testid="apply-filter"]');

    // Should show filtered results
    await expect(page.locator('[data-testid="filtered-results"]')).toBeVisible();
  });
});

test.describe('📱 Mobile Responsiveness', () => {
  test.use({ viewport: { width: 375, height: 667 } }); // iPhone SE

  test('should be usable on mobile devices', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const dashboardPage = new DashboardPage(page);

    await loginPage.goto();
    await loginPage.login(testUsers.qa.email, testUsers.qa.password);

    // Dashboard should be responsive
    await dashboardPage.expectToBeVisible();
    await expect(page.locator('[data-testid="mobile-menu"]')).toBeVisible();

    // Navigation should work
    await page.click('[data-testid="mobile-menu-toggle"]');
    await expect(page.locator('[data-testid="mobile-nav"]')).toBeVisible();
  });

  test('should handle touch interactions', async ({ page }) => {
    await page.goto('/dashboard');

    // Test swipe gestures on mobile
    const submissionCard = page.locator('[data-testid="submission-card"]').first();
    
    // Simulate swipe
    await submissionCard.hover();
    await page.mouse.down();
    await page.mouse.move(100, 0);
    await page.mouse.up();

    // Should reveal action buttons
    await expect(page.locator('[data-testid="swipe-actions"]')).toBeVisible();
  });
});

test.describe('⚡ Performance', () => {
  test('should load dashboard within performance budget', async ({ page }) => {
    const startTime = Date.now();
    
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(testUsers.qa.email, testUsers.qa.password);

    const loadTime = Date.now() - startTime;
    
    // Should load within 3 seconds
    expect(loadTime).toBeLessThan(3000);
  });

  test('should handle large datasets efficiently', async ({ page }) => {
    await page.goto('/submissions');

    // Load page with many submissions
    await page.waitForSelector('[data-testid="submissions-table"]');

    // Should implement virtual scrolling
    const visibleRows = await page.locator('[data-testid="submission-row"]').count();
    expect(visibleRows).toBeLessThan(50); // Should not render all items at once
  });
});
