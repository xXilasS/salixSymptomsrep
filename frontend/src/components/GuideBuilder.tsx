import React from 'react';
import ScreeningGuideBuilder from './screening/ScreeningGuideBuilder';

interface GuideBuilderProps {
  user: any;
}

const GuideBuilder: React.FC<GuideBuilderProps> = ({ user }) => {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Guide Builder</h1>
            <p className="text-gray-600 mt-1">Create and customize symptom screening protocols</p>
          </div>
          <div className="flex items-center space-x-2">
            <i className="fas fa-tools text-teal-600 text-xl"></i>
          </div>
        </div>
        
        <ScreeningGuideBuilder user={user} />
      </div>
    </div>
  );
};

export default GuideBuilder;
