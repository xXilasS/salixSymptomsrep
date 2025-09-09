import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import ModernSOPForm from './modern/ModernSOPForm';
import templateResolutionService from '../services/templateResolution.service';
import type { SOPFormType } from '../types/sop.types';

interface SOPFormViewerProps {
  mode?: 'view' | 'print';
}

const SOPFormViewer: React.FC<SOPFormViewerProps> = ({ mode = 'view' }) => {
  const { formId } = useParams<{ formId: string }>();
  const [formType, setFormType] = useState<SOPFormType | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (formId) {
      // Use template resolution service to normalize form type
      const normalizedFormType = templateResolutionService.normalizeFormType(formId) as SOPFormType;
      setFormType(normalizedFormType);
    }
    setLoading(false);
  }, [formId]);

  useEffect(() => {
    // Add print styles for print mode
    if (mode === 'print') {
      document.title = `SOP Form - ${formId}`;
      
      // Add print-specific styles
      const printStyles = document.createElement('style');
      printStyles.textContent = `
        @media print {
          body { margin: 0; padding: 20px; }
          .no-print { display: none !important; }
          .print-only { display: block !important; }
          .bg-white { background: white !important; }
          .shadow-lg { box-shadow: none !important; }
          .border { border: 1px solid #000 !important; }
        }
        .print-only { display: none; }
      `;
      document.head.appendChild(printStyles);

      return () => {
        document.head.removeChild(printStyles);
      };
    }
  }, [mode, formId]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportPDF = () => {
    // This would integrate with a PDF generation library
    console.log('Export PDF functionality would be implemented here');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!formType) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <i className="fas fa-exclamation-triangle text-red-600 text-4xl mb-4"></i>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Form Not Found</h2>
          <p className="text-gray-600">The requested SOP form could not be found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${mode === 'print' ? 'bg-white' : 'bg-gray-50'}`}>
      {/* Header - Hidden in print mode */}
      {mode === 'view' && (
        <div className="no-print bg-white shadow-sm border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-900">SOP Form Viewer</h1>
              <p className="text-sm text-gray-600">Read-only view of {formId}</p>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={handlePrint}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition-colors duration-200 flex items-center"
              >
                <i className="fas fa-print mr-2"></i>Print
              </button>
              <button
                onClick={handleExportPDF}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md transition-colors duration-200 flex items-center"
              >
                <i className="fas fa-file-pdf mr-2"></i>Export PDF
              </button>
              <button
                onClick={() => window.close()}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md transition-colors duration-200 flex items-center"
              >
                <i className="fas fa-times mr-2"></i>Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print Header - Only visible in print mode */}
      <div className="print-only text-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Standard Operating Procedure</h1>
        <p className="text-lg text-gray-700">{formId.toUpperCase()}</p>
        <p className="text-sm text-gray-600">Generated on {new Date().toLocaleDateString()}</p>
      </div>

      {/* Form Content */}
      <div className={`${mode === 'view' ? 'p-6' : 'p-4'}`}>
        <ModernSOPForm
          formType={formType as any}
          mode="view"
          className={mode === 'print' ? 'print-optimized' : ''}
          onSubmit={() => {}} // No-op for view mode
          onCancel={() => {}} // No-op for view mode
        />
      </div>

      {/* Print Footer - Only visible in print mode */}
      <div className="print-only text-center mt-6 text-sm text-gray-600">
        <p>This document was generated from the Salix SOP System</p>
        <p>For official use only - Do not distribute without authorization</p>
      </div>
    </div>
  );
};

export default SOPFormViewer;
