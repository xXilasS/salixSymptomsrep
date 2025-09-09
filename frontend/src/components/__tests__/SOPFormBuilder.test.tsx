/**
 * CRITICAL: SOP Form Builder Component Tests
 * 
 * Tests the form builder that handles template selection and form creation workflow.
 * This component orchestrates the entire SOP creation process.
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import SOPFormBuilder from '../SOPFormBuilder';
import { createMockUser } from '../../test/setup';

// Mock services
jest.mock('../../services/sopData.service', () => ({
  getAvailableTemplates: jest.fn(() => Promise.resolve([
    {
      id: 'template-1',
      title: 'SOP Check 1 - Species Verification',
      formType: 'sop-check-1-species-verification',
      category: 'species-verification',
      description: 'Species verification and BSE compliance'
    },
    {
      id: 'template-2', 
      title: 'Heat Pack Temperature Log',
      formType: 'heat-pack-temperature-log',
      category: 'temperature-monitoring',
      description: 'Monitor heat pack temperatures'
    }
  ])),
  getTemplateMapping: jest.fn(() => ({
    'template-1': 'mongo-template-id-1',
    'template-2': 'mongo-template-id-2'
  }))
}));

jest.mock('../AlertManager', () => ({
  showWarningAlert: jest.fn(),
  showSuccessAlert: jest.fn(),
  showErrorAlert: jest.fn()
}));

// Create mock store
const createMockStore = () => {
  return configureStore({
    reducer: {
      auth: (state = { user: createMockUser() }) => state,
      sop: (state = { templates: [], submissions: [] }) => state,
    }
  });
};

describe('🏗️ SOPFormBuilder - Form Creation Workflow', () => {
  let mockStore;
  let mockOnSubmit;
  let mockOnSaveDraft;
  let user;

  beforeEach(() => {
    mockStore = createMockStore();
    mockOnSubmit = jest.fn();
    mockOnSaveDraft = jest.fn();
    user = userEvent.setup();

    jest.clearAllMocks();
  });

  const renderFormBuilder = (props = {}) => {
    const defaultProps = {
      onSubmit: mockOnSubmit,
      onSaveDraft: mockOnSaveDraft,
      ...props
    };

    return render(
      <Provider store={mockStore}>
        <SOPFormBuilder {...defaultProps} />
      </Provider>
    );
  };

  describe('Template Selection Step', () => {
    test('should display available templates', async () => {
      renderFormBuilder();

      await waitFor(() => {
        expect(screen.getByText('SOP Check 1 - Species Verification')).toBeInTheDocument();
        expect(screen.getByText('Heat Pack Temperature Log')).toBeInTheDocument();
      });
    });

    test('should filter templates by category', async () => {
      renderFormBuilder();

      await waitFor(() => {
        expect(screen.getByText('SOP Check 1 - Species Verification')).toBeInTheDocument();
      });

      // Click category filter
      const categoryFilter = screen.getByRole('button', { name: /temperature/i });
      await user.click(categoryFilter);

      // Should only show temperature monitoring templates
      expect(screen.getByText('Heat Pack Temperature Log')).toBeInTheDocument();
      expect(screen.queryByText('SOP Check 1 - Species Verification')).not.toBeInTheDocument();
    });

    test('should search templates by title', async () => {
      renderFormBuilder();

      await waitFor(() => {
        expect(screen.getByText('SOP Check 1 - Species Verification')).toBeInTheDocument();
      });

      const searchInput = screen.getByPlaceholderText(/search templates/i);
      await user.type(searchInput, 'heat pack');

      // Should filter to matching templates
      expect(screen.getByText('Heat Pack Temperature Log')).toBeInTheDocument();
      expect(screen.queryByText('SOP Check 1 - Species Verification')).not.toBeInTheDocument();
    });

    test('should select template and proceed to form step', async () => {
      renderFormBuilder();

      await waitFor(() => {
        expect(screen.getByText('SOP Check 1 - Species Verification')).toBeInTheDocument();
      });

      // Click on template
      const templateCard = screen.getByText('SOP Check 1 - Species Verification');
      await user.click(templateCard);

      // Should proceed to form step
      await waitFor(() => {
        expect(screen.getByLabelText(/submitter name/i)).toBeInTheDocument();
      });
    });

    test('should show template details on hover/focus', async () => {
      renderFormBuilder();

      await waitFor(() => {
        expect(screen.getByText('SOP Check 1 - Species Verification')).toBeInTheDocument();
      });

      const templateCard = screen.getByText('SOP Check 1 - Species Verification');
      await user.hover(templateCard);

      // Should show description
      expect(screen.getByText(/species verification and BSE compliance/i)).toBeInTheDocument();
    });
  });

  describe('Form Building Step', () => {
    beforeEach(async () => {
      renderFormBuilder();

      // Navigate to form step
      await waitFor(() => {
        expect(screen.getByText('SOP Check 1 - Species Verification')).toBeInTheDocument();
      });

      const templateCard = screen.getByText('SOP Check 1 - Species Verification');
      await user.click(templateCard);

      await waitFor(() => {
        expect(screen.getByLabelText(/submitter name/i)).toBeInTheDocument();
      });
    });

    test('should render form for selected template', () => {
      expect(screen.getByLabelText(/submitter name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/submission date/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /add entry/i })).toBeInTheDocument();
    });

    test('should allow going back to template selection', async () => {
      const backButton = screen.getByRole('button', { name: /back/i });
      await user.click(backButton);

      // Should return to template selection
      await waitFor(() => {
        expect(screen.getByText('SOP Check 1 - Species Verification')).toBeInTheDocument();
        expect(screen.getByText('Heat Pack Temperature Log')).toBeInTheDocument();
      });
    });

    test('should preserve form data when navigating back and forth', async () => {
      // Fill some form data
      await user.type(screen.getByLabelText(/submitter name/i), 'John Doe');

      // Go back
      await user.click(screen.getByRole('button', { name: /back/i }));

      // Select same template again
      await waitFor(() => {
        expect(screen.getByText('SOP Check 1 - Species Verification')).toBeInTheDocument();
      });
      
      const templateCard = screen.getByText('SOP Check 1 - Species Verification');
      await user.click(templateCard);

      // Form data should be preserved
      await waitFor(() => {
        expect(screen.getByDisplayValue('John Doe')).toBeInTheDocument();
      });
    });
  });

  describe('Form Submission Integration', () => {
    beforeEach(async () => {
      renderFormBuilder();

      // Navigate to form and fill required data
      await waitFor(() => {
        expect(screen.getByText('SOP Check 1 - Species Verification')).toBeInTheDocument();
      });

      const templateCard = screen.getByText('SOP Check 1 - Species Verification');
      await user.click(templateCard);

      await waitFor(() => {
        expect(screen.getByLabelText(/submitter name/i)).toBeInTheDocument();
      });

      // Fill required fields
      await user.type(screen.getByLabelText(/submitter name/i), 'John Doe');
      await user.click(screen.getByRole('button', { name: /add entry/i }));
    });

    test('should submit form with correct template mapping', async () => {
      await user.click(screen.getByRole('button', { name: /submit/i }));

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            formType: 'sop-check-1-species-verification',
            submitterName: 'John Doe'
          }),
          'mongo-template-id-1' // Mapped template ID
        );
      });
    });

    test('should save draft with template mapping', async () => {
      await user.click(screen.getByRole('button', { name: /save draft/i }));

      await waitFor(() => {
        expect(mockOnSaveDraft).toHaveBeenCalledWith(
          expect.objectContaining({
            submitterName: 'John Doe'
          }),
          'mongo-template-id-1'
        );
      });
    });

    test('should handle template mapping errors', async () => {
      const sopDataService = require('../../services/sopData.service');
      sopDataService.getTemplateMapping.mockReturnValueOnce({});

      await user.click(screen.getByRole('button', { name: /submit/i }));

      const { showWarningAlert } = require('../AlertManager');
      await waitFor(() => {
        expect(showWarningAlert).toHaveBeenCalledWith(
          'Template Not Found',
          expect.stringContaining('template for this form could not be found')
        );
      });
    });
  });

  describe('Multi-Step Navigation', () => {
    test('should show progress indicator', async () => {
      renderFormBuilder();

      // Step 1: Template selection
      expect(screen.getByText(/step 1/i)).toBeInTheDocument();
      expect(screen.getByText(/select template/i)).toBeInTheDocument();

      // Navigate to step 2
      await waitFor(() => {
        expect(screen.getByText('SOP Check 1 - Species Verification')).toBeInTheDocument();
      });

      const templateCard = screen.getByText('SOP Check 1 - Species Verification');
      await user.click(templateCard);

      // Step 2: Form building
      await waitFor(() => {
        expect(screen.getByText(/step 2/i)).toBeInTheDocument();
        expect(screen.getByText(/fill form/i)).toBeInTheDocument();
      });
    });

    test('should disable next step until requirements are met', async () => {
      renderFormBuilder();

      // Next button should be disabled initially
      const nextButton = screen.queryByRole('button', { name: /next/i });
      if (nextButton) {
        expect(nextButton).toBeDisabled();
      }

      // Select template
      await waitFor(() => {
        expect(screen.getByText('SOP Check 1 - Species Verification')).toBeInTheDocument();
      });

      const templateCard = screen.getByText('SOP Check 1 - Species Verification');
      await user.click(templateCard);

      // Should automatically proceed to next step
      await waitFor(() => {
        expect(screen.getByLabelText(/submitter name/i)).toBeInTheDocument();
      });
    });

    test('should validate step completion before allowing navigation', async () => {
      renderFormBuilder();

      // Try to navigate without selecting template (if such navigation exists)
      // This test ensures proper step validation
      await waitFor(() => {
        expect(screen.getByText('SOP Check 1 - Species Verification')).toBeInTheDocument();
      });

      // Template selection is required to proceed
      expect(screen.queryByLabelText(/submitter name/i)).not.toBeInTheDocument();
    });
  });

  describe('Error Handling and Edge Cases', () => {
    test('should handle template loading errors', async () => {
      const sopDataService = require('../../services/sopData.service');
      sopDataService.getAvailableTemplates.mockRejectedValueOnce(
        new Error('Failed to load templates')
      );

      renderFormBuilder();

      await waitFor(() => {
        expect(screen.getByText(/failed to load templates/i)).toBeInTheDocument();
      });
    });

    test('should handle empty template list', async () => {
      const sopDataService = require('../../services/sopData.service');
      sopDataService.getAvailableTemplates.mockResolvedValueOnce([]);

      renderFormBuilder();

      await waitFor(() => {
        expect(screen.getByText(/no templates available/i)).toBeInTheDocument();
      });
    });

    test('should handle form submission errors gracefully', async () => {
      mockOnSubmit.mockRejectedValueOnce(new Error('Submission failed'));

      renderFormBuilder();

      // Navigate to form and submit
      await waitFor(() => {
        expect(screen.getByText('SOP Check 1 - Species Verification')).toBeInTheDocument();
      });

      const templateCard = screen.getByText('SOP Check 1 - Species Verification');
      await user.click(templateCard);

      await waitFor(() => {
        expect(screen.getByLabelText(/submitter name/i)).toBeInTheDocument();
      });

      await user.type(screen.getByLabelText(/submitter name/i), 'John Doe');
      await user.click(screen.getByRole('button', { name: /add entry/i }));
      await user.click(screen.getByRole('button', { name: /submit/i }));

      const { showErrorAlert } = require('../AlertManager');
      await waitFor(() => {
        expect(showErrorAlert).toHaveBeenCalledWith(
          expect.stringContaining('Error'),
          expect.stringContaining('Submission failed')
        );
      });
    });

    test('should handle network connectivity issues', async () => {
      const sopDataService = require('../../services/sopData.service');
      sopDataService.getAvailableTemplates.mockRejectedValueOnce(
        new Error('Network error')
      );

      renderFormBuilder();

      await waitFor(() => {
        expect(screen.getByText(/network error/i)).toBeInTheDocument();
      });

      // Should show retry option
      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
    });
  });

  describe('Accessibility and UX', () => {
    test('should support keyboard navigation between steps', async () => {
      renderFormBuilder();

      await waitFor(() => {
        expect(screen.getByText('SOP Check 1 - Species Verification')).toBeInTheDocument();
      });

      // Should be able to navigate templates with keyboard
      const templateCard = screen.getByText('SOP Check 1 - Species Verification');
      templateCard.focus();
      
      await user.keyboard('{Enter}');

      await waitFor(() => {
        expect(screen.getByLabelText(/submitter name/i)).toBeInTheDocument();
      });
    });

    test('should announce step changes to screen readers', async () => {
      renderFormBuilder();

      await waitFor(() => {
        expect(screen.getByText('SOP Check 1 - Species Verification')).toBeInTheDocument();
      });

      const templateCard = screen.getByText('SOP Check 1 - Species Verification');
      await user.click(templateCard);

      await waitFor(() => {
        // Should have aria-live region for step announcements
        const stepAnnouncement = screen.getByRole('status');
        expect(stepAnnouncement).toBeInTheDocument();
      });
    });

    test('should provide clear visual feedback for selected template', async () => {
      renderFormBuilder();

      await waitFor(() => {
        expect(screen.getByText('SOP Check 1 - Species Verification')).toBeInTheDocument();
      });

      const templateCard = screen.getByText('SOP Check 1 - Species Verification').closest('[data-testid="template-card"]');
      await user.click(templateCard);

      // Should have selected state styling
      expect(templateCard).toHaveClass('selected');
    });
  });
});
