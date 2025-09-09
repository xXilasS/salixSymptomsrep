import { useState, useEffect } from 'react';
import SOPFormBuilder from './SOPFormBuilder';
import ModernSOPForm from './modern/ModernSOPForm';
import sopDataService, { SOPTemplate } from '../services/sopData.service';
import notificationService from '../services/notification.service';
import { showSuccessAlert, showErrorAlert, showWarningAlert } from '../components/AlertManager';
import { templateResolutionService } from '../services/templateResolution.service';
import SOPLimitsReference from './SOPLimitsReference';
import { SOPFormType } from '../schemas/sopValidation';
import printService from '../services/print.service';

interface SOPFormsProps {
  user: any;
}

const SOPForms: React.FC<SOPFormsProps> = ({ user }) => {
  const [forms, setForms] = useState<SOPTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [showNewForm, setShowNewForm] = useState(false);
  const [selectedForm, setSelectedForm] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'edit' | 'view' | 'print'>('edit');

  useEffect(() => {
    // Clear template cache to force reload of new templates
    templateResolutionService.clearCache();
    fetchSOPForms();
  }, []);

  const fetchSOPForms = async () => {
    try {
      // Fetch templates from database API
      const response = await fetch('/api/sop-templates', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        // Handle different response structures
        let templates = [];
        if (data.success && Array.isArray(data.data)) {
          templates = data.data;
        } else if (Array.isArray(data)) {
          templates = data;
        }

        // Transform to match expected format
        const formTemplates = templates.map(template => ({
          id: template._id || template.id,
          title: template.title,
          category: template.category,
          description: template.description,
          formType: template.formType || 'table',
          lastUpdated: new Date(template.updatedAt || template.createdAt).toLocaleDateString(),
          status: template.isActive ? 'approved' : 'draft'
        }));

        setForms(formTemplates);
      } else {
        console.error('Failed to fetch templates:', response.statusText);
        // Fallback to hardcoded templates if API fails
        const templates = sopDataService.getSOPTemplates();
        setForms(templates);
      }
    } catch (error) {
      console.error('Error loading SOP forms:', error);
      // Fallback to hardcoded templates if API fails
      const templates = sopDataService.getSOPTemplates();
      setForms(templates);
    } finally {
      setLoading(false);
    }
  };

  const filterForms = (filter: string) => {
    setActiveFilter(filter);
  };

  const filteredForms = forms.filter(form => {
    if (activeFilter === 'all') return true;
    return form.status === activeFilter;
  });

  const handleFormSubmit = async (formData: any, templateId?: string) => {
    try {
      // Find the template ID for the selected form
      let template = templateId;
      if (!template) {
        const templateMapping = sopDataService.getTemplateMapping();
        template = templateMapping[selectedForm || ''];
      }

      if (!template) {
        showWarningAlert(
          'Template Not Found',
          'The template for this form could not be found. Please contact your administrator for assistance.',
          {
            text: 'Contact Support',
            onClick: () => {
              console.log('Contact support clicked');
            }
          }
        );
        return;
      }

      // Use unified data service for form submission
      const result = await sopDataService.submitSOPForm(formData, template);

      if (result.success) {
        // Create notification for successful submission
        const selectedFormData = forms.find(f => f.id === selectedForm);
        if (selectedFormData) {
          notificationService.notifySOPSubmitted(
            result.data?.submissionId || 'unknown',
            selectedFormData.title,
            user?.name || 'Unknown User'
          );
        }

        // Show success alert
        showSuccessAlert(
          'Form Submitted Successfully!',
          'Your SOP form has been submitted for review and will be processed by the QA team.',
          {
            text: 'View Submissions',
            onClick: () => {
              // Could navigate to submissions page
              console.log('Navigate to submissions');
            }
          }
        );

        setSelectedForm(null);
        setViewMode('edit');
      } else {
        showErrorAlert(
          'Submission Failed',
          result.message || 'There was an error submitting your form. Please check your data and try again.',
          {
            text: 'Retry',
            onClick: () => {
              // Could retry the submission
              console.log('Retry submission');
            }
          }
        );
      }
    } catch (error) {
      console.error('Error submitting form:', error);
      showErrorAlert(
        'Network Error',
        'Unable to submit form due to a network error. Please check your connection and try again.',
        {
          text: 'Try Again',
          onClick: () => {
            // Could retry the submission
            console.log('Try again clicked');
          }
        }
      );
    }
  };

  // Handle save draft
  const handleSaveDraft = async (formData: any, templateId?: string) => {
    try {
      // Find the template ID for the selected form
      let template = templateId;
      if (!template) {
        const templateMapping = sopDataService.getTemplateMapping();
        template = templateMapping[selectedForm || ''];
      }

      if (!template) {
        showWarningAlert(
          'Template Not Found',
          'The template for this form could not be found. Please contact your administrator for assistance.',
          {
            text: 'Contact Support',
            onClick: () => {
              console.log('Contact support clicked');
            }
          }
        );
        return;
      }

      // Use unified data service for draft saving
      const result = await sopDataService.saveDraftSOPForm(formData, template);

      if (result.success) {
        // Show success alert
        showSuccessAlert(
          'Draft Saved Successfully!',
          'Your SOP form has been saved as a draft. You can continue working on it later.',
          {
            text: 'Continue Editing',
            onClick: () => {
              // Stay on the form
              console.log('Continue editing');
            }
          }
        );
      } else {
        showErrorAlert(
          'Save Failed',
          result.message || 'There was an error saving your draft. Please check your data and try again.',
          {
            text: 'Retry',
            onClick: () => {
              // Could retry the save
              console.log('Retry save');
            }
          }
        );
      }
    } catch (error) {
      console.error('Error saving draft:', error);
      showErrorAlert(
        'Network Error',
        'Unable to save draft due to a network error. Please check your connection and try again.',
        {
          text: 'Try Again',
          onClick: () => {
            // Could retry the save
            console.log('Try again clicked');
          }
        }
      );
    }
  };

  // Handle view form (read-only)
  const handleViewForm = (formId: string) => {
    // Set the form to view mode
    setSelectedForm(formId);
    setViewMode('view');
  };

  // Handle print form - using your print service logic
  const handlePrintForm = (formId: string) => {
    try {
      const printWindow = window.open('', '_blank', 'width=800,height=600');
      if (!printWindow) {
        showWarningAlert(
          'Popup Blocked',
          'Please allow popups for this site to enable printing functionality.',
          {
            text: 'Learn How',
            onClick: () => {
              console.log('Show popup help');
            }
          }
        );
        return;
      }

      // Get form data
      const selectedFormData = forms.find(f => f.id === formId);

      // Generate print content using your service style
      const printContent = generateSOPTemplateHTML(selectedFormData, formId);

      printWindow.document.open();
      printWindow.document.write(printContent);
      printWindow.document.close();

      // Wait for content to load, then print (your service pattern)
      printWindow.onload = () => {
        setTimeout(() => {
          printWindow.print();
          // Don't auto-close, let user close manually
        }, 500);
      };

      // Fallback if onload doesn't fire (your service pattern)
      setTimeout(() => {
        if (printWindow && !printWindow.closed) {
          printWindow.print();
        }
      }, 1000);

      // Show success message
      showSuccessAlert(
        'Print Started',
        'SOP form template is being prepared for printing'
      );
    } catch (error) {
      console.error('Print error:', error);
      showErrorAlert(
        'Print Error',
        'Unable to open print window. Please try again or check your browser settings.',
        {
          text: 'Try Again',
          onClick: () => {
            handlePrintForm(formId);
          }
        }
      );
    }
  };

  // Generate HTML for SOP template printing (matching your print service style)
  const generateSOPTemplateHTML = (formData: SOPTemplate | undefined, formId: string): string => {
    const currentDate = new Date().toLocaleDateString();

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>SOP Form Template - ${formData?.title || formId}</title>
          <meta charset="UTF-8">
          <style>
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              margin: 0;
              padding: 20px;
              background: white;
              color: #1f2937;
              line-height: 1.5;
            }

            .header {
              text-align: center;
              margin-bottom: 30px;
              border-bottom: 2px solid #2563eb;
              padding-bottom: 20px;
            }

            .logo {
              font-size: 24px;
              font-weight: bold;
              color: #2563eb;
              margin-bottom: 10px;
            }

            .title {
              font-size: 20px;
              font-weight: bold;
              color: #1f2937;
              margin: 10px 0;
            }

            .subtitle {
              font-size: 14px;
              color: #6b7280;
            }

            .form-section {
              margin-bottom: 25px;
              border: 1px solid #e5e7eb;
              border-radius: 8px;
              padding: 20px;
              background: #f9fafb;
            }

            .section-title {
              font-size: 16px;
              font-weight: 600;
              color: #374151;
              margin-bottom: 15px;
              border-bottom: 1px solid #d1d5db;
              padding-bottom: 8px;
            }

            .form-field {
              margin-bottom: 12px;
              padding: 10px;
              background: white;
              border: 1px solid #e5e7eb;
              border-radius: 4px;
            }

            .field-label {
              font-weight: 600;
              color: #374151;
              margin-right: 8px;
            }

            .field-value {
              color: #6b7280;
            }

            .template-info {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 15px;
              margin-bottom: 20px;
            }

            .info-card {
              background: white;
              border: 1px solid #e5e7eb;
              border-radius: 6px;
              padding: 15px;
            }

            .info-title {
              font-weight: 600;
              color: #374151;
              margin-bottom: 8px;
            }

            .info-content {
              color: #6b7280;
              font-size: 14px;
            }

            .footer {
              margin-top: 40px;
              padding-top: 20px;
              border-top: 1px solid #e5e7eb;
              text-align: center;
              color: #6b7280;
              font-size: 12px;
              background: #f9fafb;
              border-radius: 6px;
              padding: 15px;
            }

            @media print {
              body {
                margin: 10px;
                font-size: 11px;
              }
              .no-print { display: none; }
              .form-section {
                page-break-inside: avoid;
              }
            }
          </style>
        </head>
        <body>
          <!-- Header -->
          <div class="header">
            <div class="logo">🥩 Salix SOP</div>
            <div class="title">${formData?.title || 'SOP Form Template'}</div>
            <div class="subtitle">Template ID: ${formId} | Generated: ${currentDate}</div>
          </div>

          <!-- Template Information -->
          <div class="template-info">
            <div class="info-card">
              <div class="info-title">📋 Template Details</div>
              <div class="info-content">
                <div><strong>ID:</strong> ${formId}</div>
                <div><strong>Title:</strong> ${formData?.title || 'Unknown'}</div>
                <div><strong>Category:</strong> ${formData?.category || 'Unknown'}</div>
                <div><strong>Status:</strong> ${formData?.status || 'Active'}</div>
              </div>
            </div>
            <div class="info-card">
              <div class="info-title">📝 Form Information</div>
              <div class="info-content">
                <div><strong>Type:</strong> Modern Dynamic Form</div>
                <div><strong>Entries:</strong> Variable (as needed)</div>
                <div><strong>Validation:</strong> Real-time</div>
                <div><strong>Features:</strong> Save Draft, Submit</div>
              </div>
            </div>
          </div>

          <!-- Description Section -->
          <div class="form-section">
            <div class="section-title">📄 Description</div>
            <div class="form-field">
              <span class="field-value">${formData?.description || 'This is a modern SOP form template with dynamic entry capabilities. Users can add or remove entries as needed and save drafts for later completion.'}</span>
            </div>
          </div>

          <!-- Form Structure Section -->
          <div class="form-section">
            <div class="section-title">🏗️ Form Structure</div>
            <div class="form-field">
              <span class="field-label">Submitter Information:</span>
              <span class="field-value">Name, Date, Department</span>
            </div>
            <div class="form-field">
              <span class="field-label">Dynamic Entries:</span>
              <span class="field-value">Variable number of data entry rows</span>
            </div>
            <div class="form-field">
              <span class="field-label">Validation Rules:</span>
              <span class="field-value">USDA compliance checks and business logic</span>
            </div>
            <div class="form-field">
              <span class="field-label">Actions Available:</span>
              <span class="field-value">Save Draft, Submit for Approval, Cancel</span>
            </div>
          </div>

          <!-- Usage Instructions -->
          <div class="form-section">
            <div class="section-title">📖 Usage Instructions</div>
            <div class="form-field">
              <span class="field-label">1. Access:</span>
              <span class="field-value">Use "New SOP" button in the sidebar</span>
            </div>
            <div class="form-field">
              <span class="field-label">2. Fill Data:</span>
              <span class="field-value">Add entries as needed using + button</span>
            </div>
            <div class="form-field">
              <span class="field-label">3. Save Draft:</span>
              <span class="field-value">Save incomplete work for later</span>
            </div>
            <div class="form-field">
              <span class="field-label">4. Submit:</span>
              <span class="field-value">Submit completed form for approval</span>
            </div>
          </div>

          <!-- Footer -->
          <div class="footer">
            <div>Generated from Salix SOP System on ${currentDate}</div>
            <div>Template ID: ${formId} | For official use only</div>
          </div>
        </body>
      </html>
    `;
  };

  const renderSelectedForm = () => {
    const selectedFormData = forms.find(f => f.id === selectedForm);

    // Helper function to determine if a form is supported
    const isModernFormSupported = (formId: string, formData?: any): boolean => {
      // Check hardcoded form IDs
      const supportedFormIds = [
        'jerky-cook-cool', 'pest-control', 'sop-check-1', 'heat-pack',
        'cooler-temps', 'receiving-log', 'weight-formulation',
        'haccp-process-verification-log', 'haccp-fully-cooked-nss', 'haccp-heat-treated-nfc'
      ];

      if (supportedFormIds.includes(formId)) {
        return true;
      }

      // Check by form title patterns for database forms
      if (formData?.title) {
        const title = formData.title.toLowerCase();
        return (
          title.includes('jerky') ||
          title.includes('pest control') ||
          title.includes('species verification') ||
          title.includes('heat pack') ||
          title.includes('cooler') ||
          title.includes('receiving') ||
          title.includes('weight') ||
          title.includes('haccp')
        );
      }

      return false;
    };

    // Modern form implementation for all supported forms
    if (isModernFormSupported(selectedForm, selectedFormData)) {
      // Helper function to determine form type
      const getFormType = (formId: string, formData?: any): SOPFormType => {
        // Direct mapping for hardcoded form IDs
        const formTypeMapping: { [key: string]: SOPFormType } = {
          'jerky-cook-cool': 'jerky-cook-cool-worksheet',
          'pest-control': 'pest-control-log',
          'sop-check-1': 'sop-check-1-species-verification',
          'heat-pack': 'heat-pack-temperature-log',
          'cooler-temps': 'cooler-temperature-monitoring',
          'receiving-log': 'product-receiving-temperature-log',
          'weight-formulation': 'weight-formulation-record-log',
          'haccp-process-verification-log': 'haccp-process-verification-log',
          'haccp-fully-cooked-nss': 'haccp-fully-cooked-nss',
          'haccp-heat-treated-nfc': 'haccp-heat-treated-nfc'
        };

        // Check direct mapping first
        if (formTypeMapping[formId]) {
          return formTypeMapping[formId];
        }

        // Map by title for database forms
        if (formData?.title) {
          const title = formData.title.toLowerCase();
          if (title.includes('jerky') && (title.includes('cook') || title.includes('cool'))) {
            return 'jerky-cook-cool-worksheet';
          }
          if (title.includes('pest control')) {
            return 'pest-control-log';
          }
          if (title.includes('species verification') || title.includes('sop check 1')) {
            return 'sop-check-1-species-verification';
          }
          if (title.includes('heat pack')) {
            return 'heat-pack-temperature-log';
          }
          if (title.includes('cooler') && title.includes('temperature')) {
            return 'cooler-temperature-monitoring';
          }
          if (title.includes('receiving') && title.includes('temperature')) {
            return 'product-receiving-temperature-log';
          }
          if (title.includes('weight') && title.includes('formulation')) {
            return 'weight-formulation-record-log';
          }
          if (title.includes('haccp') && title.includes('process')) {
            return 'haccp-process-verification-log';
          }
        }

        // Fallback to first available form type
        return 'sop-check-1-species-verification';
      };

      const modernFormType = getFormType(selectedForm, selectedFormData);

      return (
        <div className={`space-y-6 ${viewMode === 'print' ? 'print-mode' : ''}`}>
          {/* Header - Hidden in print mode */}
          {viewMode !== 'print' && (
            <div className="flex items-center justify-between no-print">
              <button
                onClick={() => {
                  setSelectedForm(null);
                  setViewMode('edit');
                }}
                className="flex items-center text-blue-600 hover:text-blue-800 transition-colors duration-200"
              >
                <i className="fas fa-arrow-left mr-2"></i>
                Back to Forms
              </button>
              <div className="flex items-center space-x-3">
                {viewMode === 'view' && (
                  <>
                    <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                      <i className="fas fa-eye mr-1"></i>View Form
                    </span>
                    <button
                      onClick={() => setViewMode('print')}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition-colors duration-200 flex items-center"
                    >
                      <i className="fas fa-print mr-2"></i>Print
                    </button>
                  </>
                )}
                {viewMode === 'edit' && (
                  <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                    <i className="fas fa-magic mr-1"></i>Modern Form ✨
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Print Header - Only visible in print mode */}
          {viewMode === 'print' && (
            <div className="print-only text-center mb-6">
              <h1 className="text-2xl font-bold text-gray-900">Standard Operating Procedure</h1>
              <p className="text-lg text-gray-700">{selectedFormData?.title}</p>
              <p className="text-sm text-gray-600">Generated on {new Date().toLocaleDateString()}</p>
            </div>
          )}

          <ModernSOPForm
            formType={modernFormType}
            onSubmit={viewMode === 'edit' ? handleFormSubmit : () => {}}
            onSaveDraft={viewMode === 'edit' ? handleSaveDraft : undefined}
            onCancel={() => {
              setSelectedForm(null);
              setViewMode('edit');
            }}
            mode={viewMode === 'edit' ? 'create' : 'view'}
            className={viewMode === 'print' ? 'print-optimized' : ''}
          />

          {/* Print Footer - Only visible in print mode */}
          {viewMode === 'print' && (
            <div className="print-only text-center mt-6 text-sm text-gray-600">
              <p>For official use only - Do not distribute without authorization</p>
            </div>
          )}
        </div>
      );
    }

    // All forms now use modern implementation - no legacy forms needed
    return (
      <div className="space-y-6">
        {/* Back Button */}
        <div className="flex items-center">
          <button
            onClick={() => {
              setSelectedForm(null);
              setViewMode('edit');
            }}
            className="flex items-center text-blue-600 hover:text-blue-800 transition-colors duration-200"
          >
            <i className="fas fa-arrow-left mr-2"></i>
            Back to Forms
          </button>
        </div>

        {/* Info Card */}
        <div className="bg-white rounded-xl shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="fas fa-info-circle text-blue-600 text-2xl"></i>
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            Form Viewing Only
          </h3>
          <p className="text-gray-600 mb-4">
            This tab is for viewing and printing forms only. To create new forms, use the "New SOP" button.
          </p>

          <button
            onClick={() => {
              setSelectedForm(null);
              setViewMode('edit');
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition-colors duration-200"
          >
            Back to Forms List
          </button>
        </div>
      </div>
    );
  };

  const getStatusBadge = (status: string) => {
    const baseClasses = "px-2 inline-flex text-xs leading-5 font-semibold rounded-full";
    switch (status) {
      case 'approved':
        return `${baseClasses} bg-green-100 text-green-800`;
      case 'submitted':
        return `${baseClasses} bg-blue-100 text-blue-800`;
      case 'draft':
        return `${baseClasses} bg-gray-100 text-gray-800`;
      case 'rejected':
        return `${baseClasses} bg-red-100 text-red-800`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800`;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (selectedForm) {
    return renderSelectedForm();
  }

  if (showNewForm) {
    return (
      <SOPFormBuilder
        onClose={() => setShowNewForm(false)}
        user={user}
      />
    );
  }

  return (
    <div className="w-full space-y-3 xs:space-y-4 sm:space-y-6 mobile-no-scroll">
      <div className="bg-white rounded-lg shadow p-3 xs:p-4 sm:p-6 w-full">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-3 xs:mb-4 sm:mb-6 space-y-2 xs:space-y-3 sm:space-y-0">
          <h2 className="text-base xs:text-lg font-semibold mobile-heading-responsive">Standard Operating Procedures</h2>
          <button
            onClick={() => setShowNewForm(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-3 xs:px-4 py-2 rounded-md w-full sm:w-auto text-sm xs:text-base mobile-button mobile-touch-target"
          >
            <i className="fas fa-plus mr-2"></i>New SOP
          </button>
        </div>

      {/* Filter Tabs - Mobile Responsive */}
      <div className="mb-3 xs:mb-4 sm:mb-6 w-full">
        <div className="flex border-b border-gray-200 overflow-x-auto">
          {['all', 'draft', 'submitted', 'approved'].map((filter) => (
            <button
              key={filter}
              onClick={() => filterForms(filter)}
              className={`px-2 xs:px-3 sm:px-4 py-1.5 xs:py-2 text-xs xs:text-sm font-medium capitalize whitespace-nowrap mobile-touch-target mobile-text-responsive ${
                activeFilter === filter
                  ? 'border-b-2 border-blue-500 text-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* Forms List - Mobile Cards / Desktop Table */}
      <div className="w-full">
        {/* Mobile Card View - Responsive for all screen sizes */}
        <div className="block sm:hidden space-y-2 xs:space-y-3">
          {filteredForms.map((form) => (
            <div key={form.id} className="bg-white border border-gray-200 rounded-lg p-3 xs:p-4 w-full mobile-card">
              <div className="flex items-start justify-between mb-2 xs:mb-3">
                <div className="flex-1 min-w-0 pr-2">
                  <h3 className="text-xs xs:text-sm font-medium text-gray-900 mobile-text-ellipsis mobile-text-responsive">{sopDataService.getSOPDisplayName(form.id)}</h3>
                  <p className="text-xs xs:text-sm text-gray-600 mt-1 mobile-text-wrap mobile-text-responsive">{form.title}</p>
                  <div className="flex items-center mt-1 xs:mt-2">
                    <span className="inline-flex items-center px-1.5 xs:px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                      <i className="fas fa-check-circle mr-1 text-xs"></i>
                      Interactive
                    </span>
                  </div>
                </div>
                <span className={getStatusBadge(form.status)}>
                  {form.status.charAt(0).toUpperCase() + form.status.slice(1)}
                </span>
              </div>

              <div className="text-xs text-gray-500 mb-2 xs:mb-3 mobile-text-responsive">
                <div>Category: {form.category}</div>
                <div>Updated: {form.lastUpdated}</div>
              </div>

              <div className="flex space-x-1.5 xs:space-x-2">
                <button
                  onClick={() => handleViewForm(form.id)}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white px-2 xs:px-3 py-2 rounded-md transition-colors duration-200 flex items-center justify-center text-xs xs:text-sm mobile-button mobile-touch-target"
                >
                  <i className="fas fa-eye mr-1 text-xs"></i>View Form
                </button>
                <button
                  onClick={() => handlePrintForm(form.id)}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-2 xs:px-3 py-2 rounded-md transition-colors duration-200 flex items-center text-xs xs:text-sm mobile-touch-target"
                >
                  <i className="fas fa-print mr-1 text-xs"></i>Print
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table View */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Form Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Title
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Last Updated
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredForms.map((form) => (
                <tr key={form.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {sopDataService.getSOPDisplayName(form.id)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="flex items-center">
                      {form.title}
                      <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                        <i className="fas fa-check-circle mr-1"></i>
                        Interactive
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {form.category}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {form.lastUpdated}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={getStatusBadge(form.status)}>
                      {form.status.charAt(0).toUpperCase() + form.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleViewForm(form.id)}
                        className="bg-green-100 hover:bg-green-200 text-green-700 px-3 py-1 rounded-md transition-colors duration-200 flex items-center"
                      >
                        <i className="fas fa-eye mr-1"></i>View Form
                      </button>
                      <button
                        onClick={() => handlePrintForm(form.id)}
                        className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded-md transition-colors duration-200 flex items-center"
                      >
                        <i className="fas fa-print mr-1"></i>Print
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {filteredForms.length === 0 && (
        <div className="text-center py-12">
          <i className="fas fa-file-alt text-6xl text-gray-300 mb-4"></i>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">No SOPs Found</h3>
          <p className="text-gray-500">
            {activeFilter === 'all'
              ? 'No SOPs have been created yet.'
              : `No SOPs with status "${activeFilter}" found.`
            }
          </p>
        </div>
      )}
      </div>

      {/* USDA Limits Reference */}
      <SOPLimitsReference />
    </div>
  );
};

export default SOPForms;
