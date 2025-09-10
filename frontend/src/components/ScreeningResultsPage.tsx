import React from 'react';
import ScreeningResults from './screening/ScreeningResults';

interface ScreeningResultsPageProps {
  user: any;
}

const ScreeningResultsPage: React.FC<ScreeningResultsPageProps> = ({ user }) => {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Results & History</h1>
            <p className="text-gray-600 mt-1">View completed screening results and historical data</p>
          </div>
          <div className="flex items-center space-x-2">
            <i className="fas fa-clipboard-list text-teal-600 text-xl"></i>
          </div>
        </div>
        
        <ScreeningResults user={user} />
      </div>
    </div>
  );
};

export default ScreeningResultsPage;
