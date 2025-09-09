import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import { format, addDays } from 'date-fns';
import { API_URL } from '../../config';

interface PredictiveData {
  complianceForecast: any[];
  riskPredictions: any[];
  recommendations: string[];
  alerts: any[];
}

const PredictiveInsights: React.FC = () => {
  const [predictiveData, setPredictiveData] = useState<PredictiveData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPredictiveData();
  }, []);

  const fetchPredictiveData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_URL}/analytics/insights`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const result = await response.json();
        setPredictiveData(result.data);
      } else {
        throw new Error('Failed to fetch predictive data');
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Failed to fetch predictive data:', error);
      }
      // No fallback - show error state instead of mock data
      setPredictiveData(null);
    } finally {
      setLoading(false);
    }
  };

  // All data now comes from real database via API - no mock data generation

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-pulse flex space-x-4">
          <div className="rounded-full bg-blue-400 h-4 w-4"></div>
          <div className="rounded-full bg-blue-400 h-4 w-4"></div>
          <div className="rounded-full bg-blue-400 h-4 w-4"></div>
        </div>
        <span className="ml-3 text-lg text-gray-600">Analyzing patterns...</span>
      </div>
    );
  }

  if (!predictiveData) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Failed to load predictive insights</p>
      </div>
    );
  }

  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* Header */}
      <div className="flex items-center space-x-3">
        <div className="text-3xl">🔮</div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Predictive Insights</h2>
          <p className="text-gray-600">AI-powered compliance forecasting and risk analysis</p>
        </div>
      </div>

      {/* Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {predictiveData.alerts.map((alert, index) => (
          <motion.div
            key={index}
            className={`p-4 rounded-lg border-l-4 ${
              alert.type === 'warning'
                ? 'bg-yellow-50 border-yellow-400'
                : 'bg-blue-50 border-blue-400'
            }`}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <div className="flex justify-between items-start">
              <div>
                <h4 className="font-semibold text-gray-900">{alert.title}</h4>
                <p className="text-sm text-gray-600 mt-1">{alert.message}</p>
                <div className="flex space-x-4 mt-2 text-xs text-gray-500">
                  <span>Probability: {alert.probability}%</span>
                  <span>Impact: {alert.impact}</span>
                  <span>Timeframe: {alert.timeframe}</span>
                </div>
              </div>
              <div className="text-2xl">
                {alert.type === 'warning' ? '⚠️' : 'ℹ️'}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Compliance Forecast */}
      <motion.div
        className="bg-white p-6 rounded-xl shadow-lg border border-gray-100"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <h3 className="text-lg font-semibold text-gray-900 mb-4">📈 7-Day Compliance Forecast</h3>
        <ResponsiveContainer width="100%" height={400}>
          <LineChart data={predictiveData.complianceForecast}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis dataKey="date" stroke="#6B7280" />
            <YAxis domain={[75, 100]} stroke="#6B7280" />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1F2937',
                border: 'none',
                borderRadius: '8px',
                color: '#F9FAFB'
              }}
            />
            <ReferenceLine x="Today" stroke="#EF4444" strokeDasharray="2 2" />

            {/* Historical data */}
            <Line
              type="monotone"
              dataKey="actual"
              stroke="#3B82F6"
              strokeWidth={3}
              dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
              connectNulls={false}
              name="Historical"
            />

            {/* Predicted data */}
            <Line
              type="monotone"
              dataKey="predicted"
              stroke="#10B981"
              strokeWidth={3}
              strokeDasharray="5 5"
              dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
              connectNulls={false}
              name="Predicted"
            />

            {/* Confidence intervals */}
            <Line
              type="monotone"
              dataKey="confidence_upper"
              stroke="#10B981"
              strokeWidth={1}
              strokeOpacity={0.5}
              dot={false}
              connectNulls={false}
              name="Upper Confidence"
            />
            <Line
              type="monotone"
              dataKey="confidence_lower"
              stroke="#10B981"
              strokeWidth={1}
              strokeOpacity={0.5}
              dot={false}
              connectNulls={false}
              name="Lower Confidence"
            />
          </LineChart>
        </ResponsiveContainer>
      </motion.div>

      {/* Risk Predictions */}
      <motion.div
        className="bg-white p-6 rounded-xl shadow-lg border border-gray-100"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <h3 className="text-lg font-semibold text-gray-900 mb-4">🎯 Risk Category Analysis</h3>
        <div className="space-y-4">
          {predictiveData.riskPredictions.map((risk, index) => (
            <div key={index} className="border border-gray-200 rounded-lg p-4">
              <div className="flex justify-between items-center mb-2">
                <h4 className="font-medium text-gray-900">{risk.category}</h4>
                <div className={`px-2 py-1 rounded text-xs font-medium ${
                  risk.trend === 'increasing'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-green-100 text-green-800'
                }`}>
                  {risk.trend === 'increasing' ? '📈 Increasing' : '📉 Decreasing'}
                </div>
              </div>

              <div className="flex items-center space-x-4 mb-3">
                <div className="flex-1">
                  <div className="flex justify-between text-sm text-gray-600 mb-1">
                    <span>Current: {risk.current_risk}%</span>
                    <span>Predicted: {risk.predicted_risk}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full ${
                        risk.predicted_risk > risk.current_risk ? 'bg-red-500' : 'bg-green-500'
                      }`}
                      style={{ width: `${Math.max(risk.current_risk, risk.predicted_risk)}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-sm text-gray-600 mb-1">Key Factors:</p>
                <div className="flex flex-wrap gap-2">
                  {risk.factors.map((factor: string, factorIndex: number) => (
                    <span
                      key={factorIndex}
                      className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded"
                    >
                      {factor}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* AI Recommendations */}
      <motion.div
        className="bg-gradient-to-r from-purple-50 to-blue-50 p-6 rounded-xl border border-purple-200"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <span className="mr-2">🤖</span>
          AI-Powered Recommendations
        </h3>
        <div className="space-y-3">
          {predictiveData.recommendations.map((recommendation, index) => (
            <motion.div
              key={index}
              className="flex items-start space-x-3 p-3 bg-white rounded-lg shadow-sm"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 + index * 0.1 }}
            >
              <div className="flex-shrink-0 w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center text-sm font-bold text-purple-600">
                {index + 1}
              </div>
              <p className="text-gray-700 text-sm">{recommendation}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default PredictiveInsights;
