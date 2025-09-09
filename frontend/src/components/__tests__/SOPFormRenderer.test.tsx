/**
 * Comprehensive SOPFormRenderer Component Tests
 * Tests form rendering, validation, and submission functionality
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import SOPFormRenderer from '../SOPFormRenderer';

// Mock the alert manager
jest.mock('../AlertManager', () => ({
  showSuccessAlert: jest.fn(),
  showErrorAlert: jest.fn(),
  showWarningAlert: jest.fn(),
}));

describe('SOPFormRenderer Component', () => {
  const mockTemplate = {
    _id: 'template-123',
    title: 'Test SOP Template',
    documentNumber: 'SOP-001',
    version: 1,
    category: 'Quality Control',
    sections: [
      {
        _id: 'section-1',
        title: 'Basic Information',
        fields: [
          {
            _id: 'field-1',
            name: 'temperature',
            label: 'Temperature',
            type: 'temperature',
            required: true,
            placeholder: 'Enter temperature'
          },
          {
            _id: 'field-2',
            name: 'notes',
            label: 'Notes',
            type: 'textarea',
            required: false,
            placeholder: 'Additional notes'
          },
          {
            _id: 'field-3',
            name: 'inspector',
            label: 'Inspector',
            type: 'select',
            required: true,
            options: [
              { label: 'John Doe', value: 'john' },
              { label: 'Jane Smith', value: 'jane' }
            ]
          }
        ]
      }
    ]
  };

  const mockUser = {
    _id: 'user-123',
    name: 'Test User',
    email: 'test@example.com',
    role: 'qa'
  };

  const mockOnSubmit = jest.fn();
  const mockOnSaveDraft = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Form Rendering', () => {
    test('should render form with template data', () => {
      render(
        <SOPFormRenderer
          template={mockTemplate}
          user={mockUser}
          onSubmit={mockOnSubmit}
          onSaveDraft={mockOnSaveDraft}
        />
      );

      expect(screen.getByText('Test SOP Template')).toBeInTheDocument();
      expect(screen.getByText('SOP-001')).toBeInTheDocument();
      expect(screen.getByText('Basic Information')).toBeInTheDocument();
      expect(screen.getByLabelText('Temperature')).toBeInTheDocument();
      expect(screen.getByLabelText('Notes')).toBeInTheDocument();
      expect(screen.getByLabelText('Inspector')).toBeInTheDocument();
    });

    test('should render required field indicators', () => {
      render(
        <SOPFormRenderer
          template={mockTemplate}
          user={mockUser}
          onSubmit={mockOnSubmit}
          onSaveDraft={mockOnSaveDraft}
        />
      );

      // Required fields should have asterisk
      expect(screen.getByText('Temperature *')).toBeInTheDocument();
      expect(screen.getByText('Inspector *')).toBeInTheDocument();
      // Optional field should not have asterisk
      expect(screen.getByText('Notes')).toBeInTheDocument();
      expect(screen.queryByText('Notes *')).not.toBeInTheDocument();
    });

    test('should handle empty template gracefully', () => {
      const emptyTemplate = {
        ...mockTemplate,
        sections: []
      };

      render(
        <SOPFormRenderer
          template={emptyTemplate}
          user={mockUser}
          onSubmit={mockOnSubmit}
          onSaveDraft={mockOnSaveDraft}
        />
      );

      expect(screen.getByText('Test SOP Template')).toBeInTheDocument();
      expect(screen.getByText('No sections available')).toBeInTheDocument();
    });
  });

  describe('Field Types', () => {
    test('should render temperature field correctly', () => {
      render(
        <SOPFormRenderer
          template={mockTemplate}
          user={mockUser}
          onSubmit={mockOnSubmit}
          onSaveDraft={mockOnSaveDraft}
        />
      );

      const tempField = screen.getByLabelText('Temperature');
      expect(tempField).toHaveAttribute('type', 'number');
      expect(tempField).toHaveAttribute('placeholder', 'Enter temperature');
    });

    test('should render textarea field correctly', () => {
      render(
        <SOPFormRenderer
          template={mockTemplate}
          user={mockUser}
          onSubmit={mockOnSubmit}
          onSaveDraft={mockOnSaveDraft}
        />
      );

      const notesField = screen.getByLabelText('Notes');
      expect(notesField.tagName).toBe('TEXTAREA');
      expect(notesField).toHaveAttribute('placeholder', 'Additional notes');
    });

    test('should render select field with options', () => {
      render(
        <SOPFormRenderer
          template={mockTemplate}
          user={mockUser}
          onSubmit={mockOnSubmit}
          onSaveDraft={mockOnSaveDraft}
        />
      );

      const selectField = screen.getByLabelText('Inspector');
      expect(selectField.tagName).toBe('SELECT');
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('Jane Smith')).toBeInTheDocument();
    });
  });

  describe('Form Validation', () => {
    test('should validate required fields on submit', async () => {
      render(
        <SOPFormRenderer
          template={mockTemplate}
          user={mockUser}
          onSubmit={mockOnSubmit}
          onSaveDraft={mockOnSaveDraft}
        />
      );

      // Try to submit without filling required fields
      fireEvent.click(screen.getByText('Submit SOP'));

      await waitFor(() => {
        expect(screen.getByText('Temperature is required')).toBeInTheDocument();
        expect(screen.getByText('Inspector is required')).toBeInTheDocument();
      });

      expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    test('should allow submission with valid data', async () => {
      render(
        <SOPFormRenderer
          template={mockTemplate}
          user={mockUser}
          onSubmit={mockOnSubmit}
          onSaveDraft={mockOnSaveDraft}
        />
      );

      // Fill required fields
      fireEvent.change(screen.getByLabelText('Temperature'), {
        target: { value: '25' }
      });
      fireEvent.change(screen.getByLabelText('Inspector'), {
        target: { value: 'john' }
      });

      // Submit form
      fireEvent.click(screen.getByText('Submit SOP'));

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith({
          temperature: '25',
          inspector: 'john',
          notes: ''
        });
      });
    });

    test('should handle temperature validation', async () => {
      render(
        <SOPFormRenderer
          template={mockTemplate}
          user={mockUser}
          onSubmit={mockOnSubmit}
          onSaveDraft={mockOnSaveDraft}
        />
      );

      // Enter invalid temperature
      fireEvent.change(screen.getByLabelText('Temperature'), {
        target: { value: 'invalid' }
      });
      fireEvent.blur(screen.getByLabelText('Temperature'));

      await waitFor(() => {
        expect(screen.getByText('Please enter a valid temperature')).toBeInTheDocument();
      });
    });
  });

  describe('Draft Functionality', () => {
    test('should save draft with partial data', async () => {
      render(
        <SOPFormRenderer
          template={mockTemplate}
          user={mockUser}
          onSubmit={mockOnSubmit}
          onSaveDraft={mockOnSaveDraft}
        />
      );

      // Fill only some fields
      fireEvent.change(screen.getByLabelText('Temperature'), {
        target: { value: '25' }
      });
      fireEvent.change(screen.getByLabelText('Notes'), {
        target: { value: 'Partial notes' }
      });

      // Save draft
      fireEvent.click(screen.getByText('Save Draft'));

      await waitFor(() => {
        expect(mockOnSaveDraft).toHaveBeenCalledWith({
          temperature: '25',
          notes: 'Partial notes',
          inspector: ''
        });
      });
    });

    test('should auto-save draft periodically', async () => {
      jest.useFakeTimers();

      render(
        <SOPFormRenderer
          template={mockTemplate}
          user={mockUser}
          onSubmit={mockOnSubmit}
          onSaveDraft={mockOnSaveDraft}
          autoSave={true}
        />
      );

      // Fill a field
      fireEvent.change(screen.getByLabelText('Temperature'), {
        target: { value: '25' }
      });

      // Fast-forward time to trigger auto-save
      jest.advanceTimersByTime(30000); // 30 seconds

      await waitFor(() => {
        expect(mockOnSaveDraft).toHaveBeenCalled();
      });

      jest.useRealTimers();
    });
  });

  describe('Error Handling', () => {
    test('should handle submission errors gracefully', async () => {
      const mockOnSubmitError = jest.fn().mockRejectedValue(new Error('Submission failed'));

      render(
        <SOPFormRenderer
          template={mockTemplate}
          user={mockUser}
          onSubmit={mockOnSubmitError}
          onSaveDraft={mockOnSaveDraft}
        />
      );

      // Fill required fields
      fireEvent.change(screen.getByLabelText('Temperature'), {
        target: { value: '25' }
      });
      fireEvent.change(screen.getByLabelText('Inspector'), {
        target: { value: 'john' }
      });

      // Submit form
      fireEvent.click(screen.getByText('Submit SOP'));

      await waitFor(() => {
        expect(screen.getByText('Failed to submit SOP. Please try again.')).toBeInTheDocument();
      });
    });

    test('should handle malformed template data', () => {
      const malformedTemplate = {
        ...mockTemplate,
        sections: [
          {
            _id: 'section-1',
            title: 'Bad Section',
            fields: [
              {
                _id: 'field-1',
                name: null, // Invalid name
                label: 'Bad Field',
                type: 'text',
                required: true
              }
            ]
          }
        ]
      };

      render(
        <SOPFormRenderer
          template={malformedTemplate}
          user={mockUser}
          onSubmit={mockOnSubmit}
          onSaveDraft={mockOnSaveDraft}
        />
      );

      // Should still render without crashing
      expect(screen.getByText('Test SOP Template')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    test('should have proper ARIA labels', () => {
      render(
        <SOPFormRenderer
          template={mockTemplate}
          user={mockUser}
          onSubmit={mockOnSubmit}
          onSaveDraft={mockOnSaveDraft}
        />
      );

      expect(screen.getByLabelText('Temperature')).toBeInTheDocument();
      expect(screen.getByLabelText('Notes')).toBeInTheDocument();
      expect(screen.getByLabelText('Inspector')).toBeInTheDocument();
    });

    test('should support keyboard navigation', () => {
      render(
        <SOPFormRenderer
          template={mockTemplate}
          user={mockUser}
          onSubmit={mockOnSubmit}
          onSaveDraft={mockOnSaveDraft}
        />
      );

      const tempField = screen.getByLabelText('Temperature');
      const notesField = screen.getByLabelText('Notes');
      const inspectorField = screen.getByLabelText('Inspector');

      // Tab through fields
      tempField.focus();
      expect(document.activeElement).toBe(tempField);

      fireEvent.keyDown(tempField, { key: 'Tab' });
      expect(document.activeElement).toBe(notesField);

      fireEvent.keyDown(notesField, { key: 'Tab' });
      expect(document.activeElement).toBe(inspectorField);
    });
  });
});
