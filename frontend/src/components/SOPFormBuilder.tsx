import { useState, useEffect } from 'react';
import sopDataService, { SOPTemplate } from '../services/sopData.service';
import notificationService from '../services/notification.service';
import { showSuccessAlert, showErrorAlert, showWarningAlert } from '../components/AlertManager';

// Modern form imports
import ModernSOPForm from './modern/ModernSOPForm';
import type { SOPFormType } from '../types/sop.types';

interface SOPFormBuilderProps {
  onClose: () => void;
  user: any;
}

const SOPFormBuilder: React.FC<SOPFormBuilderProps> = ({ onClose, user }) => {
  const [templates, setTemplates] = useState<SOPTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<SOPTemplate | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(1); // 1: Select Template, 2: Fill Form, 3: Review

  useEffect(() => {
    fetchFormTemplates();
  }, []);

  const fetchFormTemplates = async () => {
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

        setTemplates(formTemplates);
      } else {
        console.error('Failed to fetch templates:', response.statusText);
        // Fallback to hardcoded templates if API fails
        const formTemplates = sopDataService.getSOPTemplates();
        setTemplates(formTemplates);
      }
    } catch (error) {
      console.error('Error fetching form templates:', error);
      // Fallback to hardcoded templates if API fails
      const formTemplates = sopDataService.getSOPTemplates();
      setTemplates(formTemplates);
    } finally {
      setLoading(false);
    }
  };

  const handleTemplateSelect = (template: SOPTemplate) => {
    setSelectedTemplate(template);
    setStep(2);
  };

  const handleFormSubmit = async (formData: any, templateId?: string) => {
    try {
      // Find the template ID for the selected form
      let template = templateId;
      if (!template) {
        const templateMapping = sopDataService.getTemplateMapping();
        template = templateMapping[selectedTemplate?.id || ''];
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
        if (selectedTemplate) {
          notificationService.notifySOPSubmitted(
            result.data?.submissionId || 'unknown',
            selectedTemplate.title,
            user?.name || 'Unknown User'
          );
        }

        // Show success alert
        showSuccessAlert(
          'SOP Form Submitted!',
          'Your form has been submitted successfully and is now under review.',
          {
            text: 'View Submissions',
            onClick: () => {
              console.log('Navigate to submissions');
            }
          }
        );

        onClose();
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

  const handleSaveDraft = async (formData: any, templateId?: string) => {
    try {
      // Find the template ID for the selected form
      let template = templateId;
      if (!template) {
        const templateMapping = sopDataService.getTemplateMapping();
        template = templateMapping[selectedTemplate?.id || ''];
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

  const handleFormCancel = () => {
    setStep(1);
    setSelectedTemplate(null);
  };

  const getFormTypeIcon = (formType: string) => {
    switch (formType) {
      case 'table':
        return 'fas fa-table';
      case 'grid':
        return 'fas fa-th';
      case 'standard':
        return 'fas fa-file-alt';
      default:
        return 'fas fa-file';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category.toLowerCase()) {
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'temperature control':
        return 'bg-red-100 text-red-800';
      case 'storage':
        return 'bg-green-100 text-green-800';
      case 'receiving':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-8 card-hover border border-gray-100">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading SOP form templates...</p>
          </div>
        </div>
      </div>
    );
  }

  if (step === 1) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6 card-hover border border-gray-100">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Create New SOP</h2>
            <p className="text-gray-600 mt-1">Choose a template to get started</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors"
          >
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((template) => (
            <div
              key={template.id}
              onClick={() => handleTemplateSelect(template)}
              className="border border-gray-200 rounded-lg p-6 hover:border-blue-300 hover:shadow-lg transition-all duration-200 cursor-pointer group"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="h-12 w-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                  <i className={`${getFormTypeIcon(template.formType)} text-white text-xl`}></i>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getCategoryColor(template.category)}`}>
                  {template.category}
                </span>
              </div>

              <h3 className="font-semibold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
                {template.title}
              </h3>

              <p className="text-sm text-gray-600 mb-4">
                {template.description}
              </p>

              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500 capitalize">
                  {template.formType} form
                </span>
                <i className="fas fa-arrow-right text-blue-500 group-hover:translate-x-1 transition-transform"></i>
              </div>
            </div>
          ))}
        </div>


      </div>
    );
  }

  if (step === 2 && selectedTemplate) {
    // Map template titles and form types to modern form types
    const getModernFormType = (template: SOPTemplate): SOPFormType | null => {
      const title = template.title.toLowerCase();
      const formType = template.formType?.toLowerCase();

      // Map by title patterns
      if (title.includes('pest control')) {
        return 'pest-control-log';
      }
      if (title.includes('meat processing') || title.includes('species verification')) {
        return 'sop-check-1-species-verification';
      }
      if (title.includes('heat pack') && title.includes('temperature')) {
        return 'heat-pack-temperature-log';
      }
      if (title.includes('temperature monitoring') || (title.includes('cooler') && title.includes('temperature'))) {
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

      // Fallback: try to map by form type
      if (formType === 'table' && title.includes('meat')) {
        return 'sop-check-1-species-verification';
      }

      return null;
    };

    const modernFormType = getModernFormType(selectedTemplate);

    if (modernFormType) {
      return (
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <button
              onClick={handleFormCancel}
              className="flex items-center text-blue-600 hover:text-blue-800 transition-colors duration-200"
            >
              <i className="fas fa-arrow-left mr-2"></i>
              Back to Templates
            </button>

          </div>

          <ModernSOPForm
            formType={modernFormType as any}
            onSubmit={handleFormSubmit}
            onSaveDraft={handleSaveDraft}
            onCancel={handleFormCancel}
            mode="create"
          />
        </div>
      );
    }

    // Default placeholder for other forms
    return (
      <div className="bg-white rounded-xl shadow-lg p-6 card-hover border border-gray-100">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setStep(1)}
              className="text-gray-500 hover:text-gray-700 transition-colors"
            >
              <i className="fas fa-arrow-left text-xl"></i>
            </button>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{selectedTemplate.title}</h2>
              <p className="text-gray-600 mt-1">{selectedTemplate.description}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors"
          >
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        <div className="text-center py-16">
          <div className="h-24 w-24 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <i className={`${getFormTypeIcon(selectedTemplate.formType)} text-white text-3xl`}></i>
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-4">Dynamic Form Builder</h3>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">
            The interactive form builder for "{selectedTemplate.title}" will be implemented here.
            This will include all the fields, validation, and submission logic.
          </p>
          <div className="space-y-2 text-sm text-gray-500">
            <p>✅ Template selected: {selectedTemplate.title}</p>
            <p>✅ Form type: {selectedTemplate.formType}</p>
            <p>✅ Category: {selectedTemplate.category}</p>
            <p>🔄 Interactive form rendering - Coming next!</p>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default SOPFormBuilder;
