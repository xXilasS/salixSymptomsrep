import React from 'react';
import ScreeningGuideList from './screening/ScreeningGuideList';

interface ScreeningGuidesProps {
  user: any;
}

const ScreeningGuides: React.FC<ScreeningGuidesProps> = ({ user }) => {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Screening Guides</h1>
            <p className="text-gray-600 mt-1">Browse and select symptom screening protocols</p>
          </div>
          <div className="flex items-center space-x-2">
            <i className="fas fa-list-check text-teal-600 text-xl"></i>
          </div>
        </div>
        
        <ScreeningGuideList 
          user={user}
          onGuideSelected={(guide) => {
            console.log('Guide selected:', guide);
          }}
        />
      </div>
    </div>
  );
};

export default ScreeningGuides;
