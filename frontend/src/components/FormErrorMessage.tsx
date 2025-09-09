import React from 'react';
import { FieldError, Merge, FieldErrorsImpl } from 'react-hook-form';

type SingleErrorType = string | FieldError | Merge<FieldError, FieldErrorsImpl<any>> | undefined;
type ErrorType = SingleErrorType | string[];

interface FormErrorMessageProps {
  error?: SingleErrorType;
  errors?: string[];
  className?: string;
  containerClassName?: string;
  onClear?: () => void;
}

/**
 * Displays form error messages
 * Can handle a single error or an array of errors
 */
const FormErrorMessage: React.FC<FormErrorMessageProps> = ({ 
  error,
  errors = [],
  className = 'text-red-600 text-sm',
  containerClassName = 'bg-red-50 border border-red-200 rounded-md p-4 mb-6',
  onClear
}) => {
  // Handle single error case
  if (error) {
    let message = '';
    
    if (typeof error === 'string') {
      message = error;
    } else if (error && typeof error === 'object' && 'message' in error) {
      message = typeof error.message === 'string' ? error.message : String(error.message);
    } else {
      message = 'Invalid input';
    }
      
    return <p className={className}>{message}</p>;
  }
  
  // Handle multiple errors case (used in form submissions)
  if (errors.length > 0) {
    return (
      <div className={containerClassName}>
        <div className="flex justify-between items-start">
          <h3 className="text-red-800 font-medium">Please fix the following errors:</h3>
          {onClear && (
            <button 
              onClick={onClear}
              className="text-red-600 hover:text-red-800"
              aria-label="Dismiss"
            >
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          )}
        </div>
        <ul className="mt-2 list-disc list-inside">
          {errors.map((err, index) => (
            <li key={index} className={className}>
              {err}
            </li>
          ))}
        </ul>
      </div>
    );
  }
  
  return null;
};

export default FormErrorMessage;
