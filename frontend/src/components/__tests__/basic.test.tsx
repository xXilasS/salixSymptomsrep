/**
 * Basic Frontend Tests
 * 
 * Simple tests to verify our frontend test infrastructure works
 */

import React from 'react';
import { render, screen } from '@testing-library/react';
import { createMockUser, createMockSubmission } from '../../test/setup';

// Simple test component
const TestComponent: React.FC<{ message: string }> = ({ message }) => {
  return <div data-testid="test-message">{message}</div>;
};

describe('🔧 Basic Frontend Tests', () => {
  test('should render a simple component', () => {
    render(<TestComponent message="Hello, World!" />);
    
    expect(screen.getByTestId('test-message')).toBeInTheDocument();
    expect(screen.getByText('Hello, World!')).toBeInTheDocument();
  });

  test('should create mock user with correct structure', () => {
    const user = createMockUser({
      name: 'John Doe',
      email: 'john@example.com'
    });

    expect(user).toEqual({
      id: '1',
      name: 'John Doe',
      email: 'john@example.com',
      role: 'qa'
    });
  });

  test('should create mock submission with correct structure', () => {
    const submission = createMockSubmission({
      status: 'submitted'
    });

    expect(submission).toMatchObject({
      _id: '1',
      template: 'template-1',
      status: 'submitted',
      submittedBy: expect.objectContaining({
        name: 'Test User'
      })
    });
  });

  test('should handle DOM queries correctly', () => {
    render(
      <div>
        <h1>Test Title</h1>
        <button type="button">Click me</button>
        <input aria-label="Test input" />
      </div>
    );

    // Test various query methods
    expect(screen.getByRole('heading')).toBeInTheDocument();
    expect(screen.getByRole('button')).toBeInTheDocument();
    expect(screen.getByLabelText('Test input')).toBeInTheDocument();
    expect(screen.getByText('Test Title')).toBeInTheDocument();
  });

  test('should handle attributes and properties', () => {
    render(
      <div>
        <input 
          type="email" 
          placeholder="Enter email"
          aria-required="true"
          data-testid="email-input"
        />
        <button disabled data-testid="submit-button">
          Submit
        </button>
      </div>
    );

    const emailInput = screen.getByTestId('email-input');
    const submitButton = screen.getByTestId('submit-button');

    expect(emailInput).toHaveAttribute('type', 'email');
    expect(emailInput).toHaveAttribute('placeholder', 'Enter email');
    expect(emailInput).toHaveAttribute('aria-required', 'true');
    expect(submitButton).toBeDisabled();
  });

  test('should handle conditional rendering', () => {
    const ConditionalComponent: React.FC<{ showContent: boolean }> = ({ showContent }) => (
      <div>
        {showContent && <p data-testid="conditional-content">Content is visible</p>}
        {!showContent && <p data-testid="no-content">No content</p>}
      </div>
    );

    // Test when content is shown
    const { rerender } = render(<ConditionalComponent showContent={true} />);
    expect(screen.getByTestId('conditional-content')).toBeInTheDocument();
    expect(screen.queryByTestId('no-content')).not.toBeInTheDocument();

    // Test when content is hidden
    rerender(<ConditionalComponent showContent={false} />);
    expect(screen.queryByTestId('conditional-content')).not.toBeInTheDocument();
    expect(screen.getByTestId('no-content')).toBeInTheDocument();
  });

  test('should handle async operations', async () => {
    const AsyncComponent: React.FC = () => {
      const [loading, setLoading] = React.useState(true);
      const [data, setData] = React.useState<string | null>(null);

      React.useEffect(() => {
        setTimeout(() => {
          setData('Loaded data');
          setLoading(false);
        }, 100);
      }, []);

      if (loading) {
        return <div data-testid="loading">Loading...</div>;
      }

      return <div data-testid="data">{data}</div>;
    };

    render(<AsyncComponent />);

    // Initially should show loading
    expect(screen.getByTestId('loading')).toBeInTheDocument();

    // Wait for data to load
    const dataElement = await screen.findByTestId('data');
    expect(dataElement).toBeInTheDocument();
    expect(dataElement).toHaveTextContent('Loaded data');
    expect(screen.queryByTestId('loading')).not.toBeInTheDocument();
  });

  test('should handle form elements', () => {
    render(
      <form data-testid="test-form">
        <input name="username" defaultValue="testuser" />
        <select name="role" defaultValue="admin">
          <option value="admin">Admin</option>
          <option value="user">User</option>
        </select>
        <textarea name="description" defaultValue="Test description" />
        <input type="checkbox" name="active" defaultChecked />
      </form>
    );

    const form = screen.getByTestId('test-form');
    expect(form).toBeInTheDocument();

    const usernameInput = screen.getByDisplayValue('testuser');
    const roleSelect = screen.getByRole('combobox');
    const descriptionTextarea = screen.getByDisplayValue('Test description');
    const activeCheckbox = screen.getByRole('checkbox');

    expect(usernameInput).toBeInTheDocument();
    expect(roleSelect).toBeInTheDocument();
    expect(descriptionTextarea).toBeInTheDocument();
    expect(activeCheckbox).toBeChecked();
  });

  test('should handle CSS classes and styling', () => {
    render(
      <div 
        className="container mx-auto p-4"
        style={{ backgroundColor: 'red' }}
        data-testid="styled-element"
      >
        Styled content
      </div>
    );

    const element = screen.getByTestId('styled-element');
    expect(element).toHaveClass('container', 'mx-auto', 'p-4');
    expect(element).toHaveStyle('background-color: rgb(255, 0, 0)');
  });
});
