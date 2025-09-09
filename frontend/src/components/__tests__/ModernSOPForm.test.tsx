/**
 * CRITICAL: Modern SOP Form Component Tests
 * 
 * Tests the core SOP form component that handles all form types.
 * This component is critical for user data entry and validation.
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import ModernSOPForm from '../modern/ModernSOPForm';
import { createMockUser, createMockSubmission } from '../../test/setup';

// Mock the template resolution service
jest.mock('../../services/templateResolution.service', () => ({
  getFormMetadata: jest.fn(),
  normalizeFormType: jest.fn((type) => type),
  getFormTypeTitle: jest.fn((type) => `Mock Title for ${type}`)
}));

// Mock the SOP validation schemas
jest.mock('../../schemas/sopValidation', () => ({
  getSOPSchema: jest.fn(() => ({
    safeParse: jest.fn(() => ({ success: true, data: {} }))
  })),
  SOPSchemaMap: {
    'sop-check-1-species-verification': {},
    'heat-pack-temperature-log': {},
    'cooler-temperature-monitoring': {},
    'product-receiving-temperature-log': {},
    'weight-formulation-record-log': {}
  }
}));

// Create mock store
const createMockStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      auth: (state = { user: createMockUser() }) => state,
      sop: (state = { submissions: [] }) => state,
    },
    preloadedState: initialState
  });
};

describe('🎯 ModernSOPForm - Critical Form Component', () => {
  let mockStore;
  let mockOnSubmit;
  let mockOnSaveDraft;
  let user;

  beforeEach(() => {
    mockStore = createMockStore();
    mockOnSubmit = jest.fn();
    mockOnSaveDraft = jest.fn();
    user = userEvent.setup();

    // Reset mocks
    jest.clearAllMocks();
  });

  const renderForm = (props = {}) => {
    const defaultProps = {
      formType: 'sop-check-1-species-verification',
      onSubmit: mockOnSubmit,
      onSaveDraft: mockOnSaveDraft,
      ...props
    };

    return render(
      <Provider store={mockStore}>
        <ModernSOPForm {...defaultProps} />
      </Provider>
    );
  };

  describe('Form Rendering and Initialization', () => {
    test('should render form for SOP Check 1 - Species Verification', () => {
      renderForm({ formType: 'sop-check-1-species-verification' });

      expect(screen.getByText(/species verification/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/submitter name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/submission date/i)).toBeInTheDocument();
    });

    test('should render form for Heat Pack Temperature Log', () => {
      renderForm({ formType: 'heat-pack-temperature-log' });

      expect(screen.getByText(/heat pack/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/submitter name/i)).toBeInTheDocument();
    });

    test('should render form for all supported form types', () => {
      const formTypes = [
        'sop-check-1-species-verification',
        'heat-pack-temperature-log',
        'cooler-temperature-monitoring',
        'product-receiving-temperature-log',
        'weight-formulation-record-log'
      ];

      formTypes.forEach(formType => {
        const { unmount } = renderForm({ formType });
        
        // Should render without errors
        expect(screen.getByLabelText(/submitter name/i)).toBeInTheDocument();
        
        unmount();
      });
    });

    test('should initialize with default values', () => {
      renderForm();

      const submitterNameInput = screen.getByLabelText(/submitter name/i);
      const submissionDateInput = screen.getByLabelText(/submission date/i);

      expect(submitterNameInput).toHaveValue('');
      expect(submissionDateInput).toHaveValue(
        new Date().toISOString().split('T')[0]
      );
    });

    test('should populate form with initial data', () => {
      const initialData = {
        submitterName: 'John Doe',
        submissionDate: '2024-01-15',
        entries: [{ species: 'beef', over30Months: 'no' }]
      };

      renderForm({ initialData });

      expect(screen.getByDisplayValue('John Doe')).toBeInTheDocument();
      expect(screen.getByDisplayValue('2024-01-15')).toBeInTheDocument();
    });
  });

  describe('Form Validation - Real-time', () => {
    test('should validate required submitter name', async () => {
      renderForm();

      const submitterNameInput = screen.getByLabelText(/submitter name/i);
      const submitButton = screen.getByRole('button', { name: /submit/i });

      // Try to submit without name
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/submitter name is required/i)).toBeInTheDocument();
      });

      expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    test('should validate submission date', async () => {
      renderForm();

      const submissionDateInput = screen.getByLabelText(/submission date/i);
      
      // Clear the date
      await user.clear(submissionDateInput);
      await user.click(screen.getByRole('button', { name: /submit/i }));

      await waitFor(() => {
        expect(screen.getByText(/submission date is required/i)).toBeInTheDocument();
      });
    });

    test('should validate minimum entry requirements', async () => {
      renderForm({ formType: 'sop-check-1-species-verification' });

      const submitterNameInput = screen.getByLabelText(/submitter name/i);
      await user.type(submitterNameInput, 'John Doe');

      // Try to submit without entries
      await user.click(screen.getByRole('button', { name: /submit/i }));

      await waitFor(() => {
        expect(screen.getByText(/at least one entry is required/i)).toBeInTheDocument();
      });
    });

    test('should show validation errors in real-time', async () => {
      renderForm();

      const submitterNameInput = screen.getByLabelText(/submitter name/i);
      
      // Type and then clear to trigger validation
      await user.type(submitterNameInput, 'A');
      await user.clear(submitterNameInput);
      await user.tab(); // Trigger blur event

      await waitFor(() => {
        expect(screen.getByText(/submitter name is required/i)).toBeInTheDocument();
      });
    });
  });

  describe('Dynamic Entry Management', () => {
    test('should add new entry when Add Entry button is clicked', async () => {
      renderForm({ formType: 'sop-check-1-species-verification' });

      const addButton = screen.getByRole('button', { name: /add entry/i });
      await user.click(addButton);

      // Should have entry fields
      expect(screen.getByLabelText(/owner/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/species/i)).toBeInTheDocument();
    });

    test('should remove entry when Remove button is clicked', async () => {
      renderForm({ formType: 'sop-check-1-species-verification' });

      // Add an entry first
      const addButton = screen.getByRole('button', { name: /add entry/i });
      await user.click(addButton);

      // Now remove it
      const removeButton = screen.getByRole('button', { name: /remove entry/i });
      await user.click(removeButton);

      // Entry fields should be gone
      expect(screen.queryByLabelText(/owner/i)).not.toBeInTheDocument();
    });

    test('should handle multiple entries correctly', async () => {
      renderForm({ formType: 'heat-pack-temperature-log' });

      // Add multiple entries
      const addButton = screen.getByRole('button', { name: /add entry/i });
      await user.click(addButton);
      await user.click(addButton);
      await user.click(addButton);

      // Should have 3 entries
      const timeInputs = screen.getAllByLabelText(/time/i);
      expect(timeInputs).toHaveLength(3);
    });
  });

  describe('Form Submission', () => {
    test('should submit valid SOP Check 1 form', async () => {
      renderForm({ formType: 'sop-check-1-species-verification' });

      // Fill required fields
      await user.type(screen.getByLabelText(/submitter name/i), 'John Doe');
      
      // Add an entry
      await user.click(screen.getByRole('button', { name: /add entry/i }));
      await user.selectOptions(screen.getByLabelText(/species/i), 'beef');
      await user.selectOptions(screen.getByLabelText(/over 30 months/i), 'no');

      // Submit
      await user.click(screen.getByRole('button', { name: /submit/i }));

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            formType: 'sop-check-1-species-verification',
            submitterName: 'John Doe',
            entries: expect.arrayContaining([
              expect.objectContaining({
                species: 'beef',
                over30Months: 'no'
              })
            ])
          }),
          expect.any(String) // Template ID
        );
      });
    });

    test('should submit valid Heat Pack Temperature Log', async () => {
      renderForm({ formType: 'heat-pack-temperature-log' });

      // Fill required fields
      await user.type(screen.getByLabelText(/submitter name/i), 'Jane Smith');
      
      // Add an entry
      await user.click(screen.getByRole('button', { name: /add entry/i }));
      await user.type(screen.getByLabelText(/time/i), '08:30');
      await user.type(screen.getByLabelText(/temperature/i), '165');
      await user.type(screen.getByLabelText(/inspector/i), 'QA Inspector');

      // Submit
      await user.click(screen.getByRole('button', { name: /submit/i }));

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            formType: 'heat-pack-temperature-log',
            submitterName: 'Jane Smith',
            entries: expect.arrayContaining([
              expect.objectContaining({
                time: '08:30',
                temperature: '165',
                inspector: 'QA Inspector'
              })
            ])
          }),
          expect.any(String)
        );
      });
    });

    test('should save draft with partial data', async () => {
      renderForm({ formType: 'sop-check-1-species-verification' });

      // Fill only submitter name
      await user.type(screen.getByLabelText(/submitter name/i), 'John Doe');

      // Save as draft
      await user.click(screen.getByRole('button', { name: /save draft/i }));

      await waitFor(() => {
        expect(mockOnSaveDraft).toHaveBeenCalledWith(
          expect.objectContaining({
            submitterName: 'John Doe'
          }),
          expect.any(String)
        );
      });
    });
  });

  describe('Error Handling', () => {
    test('should handle template resolution errors', async () => {
      const templateResolutionService = require('../../services/templateResolution.service');
      templateResolutionService.getFormMetadata.mockRejectedValueOnce(
        new Error('Template not found')
      );

      renderForm({ formType: 'invalid-form-type' });

      await waitFor(() => {
        expect(screen.getByText(/template.*not found/i)).toBeInTheDocument();
      });
    });

    test('should handle submission errors gracefully', async () => {
      mockOnSubmit.mockRejectedValueOnce(new Error('Submission failed'));

      renderForm();

      // Fill and submit form
      await user.type(screen.getByLabelText(/submitter name/i), 'John Doe');
      await user.click(screen.getByRole('button', { name: /add entry/i }));
      await user.click(screen.getByRole('button', { name: /submit/i }));

      await waitFor(() => {
        expect(screen.getByText(/submission failed/i)).toBeInTheDocument();
      });
    });

    test('should handle network errors during submission', async () => {
      mockOnSubmit.mockRejectedValueOnce(new Error('Network error'));

      renderForm();

      await user.type(screen.getByLabelText(/submitter name/i), 'John Doe');
      await user.click(screen.getByRole('button', { name: /add entry/i }));
      await user.click(screen.getByRole('button', { name: /submit/i }));

      await waitFor(() => {
        expect(screen.getByText(/network error/i)).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    test('should have proper ARIA labels', () => {
      renderForm();

      expect(screen.getByLabelText(/submitter name/i)).toHaveAttribute('aria-required', 'true');
      expect(screen.getByLabelText(/submission date/i)).toHaveAttribute('aria-required', 'true');
    });

    test('should support keyboard navigation', async () => {
      renderForm();

      const submitterNameInput = screen.getByLabelText(/submitter name/i);
      const submissionDateInput = screen.getByLabelText(/submission date/i);

      // Tab through form elements
      submitterNameInput.focus();
      await user.tab();
      expect(submissionDateInput).toHaveFocus();
    });

    test('should announce validation errors to screen readers', async () => {
      renderForm();

      await user.click(screen.getByRole('button', { name: /submit/i }));

      await waitFor(() => {
        const errorMessage = screen.getByText(/submitter name is required/i);
        expect(errorMessage).toHaveAttribute('role', 'alert');
      });
    });
  });

  describe('Performance', () => {
    test('should not re-render unnecessarily', () => {
      const renderSpy = jest.fn();
      
      const TestComponent = (props) => {
        renderSpy();
        return <ModernSOPForm {...props} />;
      };

      const { rerender } = render(
        <Provider store={mockStore}>
          <TestComponent 
            formType="sop-check-1-species-verification"
            onSubmit={mockOnSubmit}
            onSaveDraft={mockOnSaveDraft}
          />
        </Provider>
      );

      // Re-render with same props
      rerender(
        <Provider store={mockStore}>
          <TestComponent 
            formType="sop-check-1-species-verification"
            onSubmit={mockOnSubmit}
            onSaveDraft={mockOnSaveDraft}
          />
        </Provider>
      );

      // Should only render twice (initial + rerender)
      expect(renderSpy).toHaveBeenCalledTimes(2);
    });

    test('should handle large numbers of entries efficiently', async () => {
      renderForm({ formType: 'heat-pack-temperature-log' });

      const startTime = Date.now();

      // Add many entries
      const addButton = screen.getByRole('button', { name: /add entry/i });
      for (let i = 0; i < 50; i++) {
        await user.click(addButton);
      }

      const endTime = Date.now();
      const duration = endTime - startTime;

      // Should complete within reasonable time (5 seconds)
      expect(duration).toBeLessThan(5000);
    });
  });
});
