import React, { useEffect, useRef } from 'react';
import type { SOPFormTemplate } from '../../types/sop.types';

interface HTMLFormViewerProps {
  formTemplate: SOPFormTemplate;
}

const HTMLFormViewer: React.FC<HTMLFormViewerProps> = ({ formTemplate }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (iframeRef.current) {
      const iframe = iframeRef.current;
      const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;

      if (iframeDoc) {
        // Write the HTML content to the iframe
        iframeDoc.open();
        iframeDoc.write(formTemplate.htmlContent);
        iframeDoc.close();

        // Add custom styles to make the form fit in the iframe
        const style = iframeDoc.createElement('style');
        style.textContent = `
          body {
            margin: 0;
            padding: 10px;
            font-family: Arial, sans-serif;
          }
          table {
            width: 100%;
            border-collapse: collapse;
          }
          th, td {
            padding: 8px;
            border: 1px solid #ddd;
          }
          th {
            background-color: #f2f2f2;
            text-align: left;
          }
          input, select, textarea {
            width: 100%;
            padding: 5px;
            box-sizing: border-box;
          }
        `;
        iframeDoc.head.appendChild(style);

        // Add the original CSS content if available
        if (formTemplate.cssContent) {
          const originalStyle = iframeDoc.createElement('style');
          originalStyle.textContent = formTemplate.cssContent;
          iframeDoc.head.appendChild(originalStyle);
        }

        // Make all form elements read-only
        const inputs = iframeDoc.querySelectorAll('input, select, textarea');
        inputs.forEach((element) => {
          const input = element as HTMLElement;
          if (input instanceof HTMLInputElement ||
              input instanceof HTMLSelectElement ||
              input instanceof HTMLTextAreaElement) {
            input.disabled = true;
          }
        });

        // Adjust iframe height to match content
        const resizeIframe = () => {
          if (iframe && iframeDoc && iframeDoc.body) {
            iframe.style.height = iframeDoc.body.scrollHeight + 'px';
          }
        };

        // Resize initially and when window resizes
        resizeIframe();
        window.addEventListener('resize', resizeIframe);

        return () => {
          window.removeEventListener('resize', resizeIframe);
        };
      }
    }
  }, [formTemplate.htmlContent, formTemplate.cssContent]);

  return (
    <div className="bg-white shadow-md rounded-lg p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">{formTemplate.title}</h2>
        <p className="text-sm text-gray-500">
          Document #: {formTemplate.documentNumber} | Version: {formTemplate.version}
        </p>
        {formTemplate.description && (
          <p className="mt-2 text-gray-700">{formTemplate.description}</p>
        )}
      </div>

      <div className="border border-gray-300 rounded-lg overflow-hidden">
        <iframe
          ref={iframeRef}
          title={formTemplate.title}
          className="w-full"
          style={{ border: 'none', minHeight: '500px' }}
        />
      </div>

      <div className="mt-4 text-sm text-gray-500">
        <p>Original filename: {formTemplate.filename}</p>
        <p>Category: {formTemplate.category}</p>
        <p>Form type: {formTemplate.formType}</p>
      </div>
    </div>
  );
};

export default HTMLFormViewer;
