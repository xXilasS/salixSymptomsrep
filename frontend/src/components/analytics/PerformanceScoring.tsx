import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  RadialBarChart,
  RadialBar,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import { API_URL } from '../../config';

interface PerformanceData {
  overallScore: number;
  categoryScores: any[];
  userPerformance: any[];
  achievements: any[];
  trends: any[];
}

const PerformanceScoring: React.FC = () => {
  const [performanceData, setPerformanceData] = useState<PerformanceData | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState('current');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPerformanceData();
  }, [selectedPeriod]);

  const fetchPerformanceData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_URL}/analytics/performance?period=${selectedPeriod}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const result = await response.json();
        setPerformanceData(result.data);
      } else {
        throw new Error('Failed to fetch performance data');
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Failed to fetch performance data:', error);
      }
      // No fallback - show error state instead of mock data
      setPerformanceData(null);
    } finally {
      setLoading(false);
    }
  };

  // All data now comes from real database via API - no mock data generation

  const getScoreColor = (score: number) => {
    if (score >= 95) return 'text-green-600';
    if (score >= 85) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBg = (score: number) => {
    if (score >= 95) return 'bg-green-100 border-green-300';
    if (score >= 85) return 'bg-yellow-100 border-yellow-300';
    return 'bg-red-100 border-red-300';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
        <span className="ml-3 text-lg text-gray-600">Calculating scores...</span>
      </div>
    );
  }

  if (!performanceData) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Failed to load performance data</p>
      </div>
    );
  }

  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      {/* Header */}
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <div className="text-3xl">🏆</div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Performance Scoring</h2>
            <p className="text-gray-600">Gamified compliance tracking and team leaderboards</p>
          </div>
        </div>
        <select
          value={selectedPeriod}
          onChange={(e) => setSelectedPeriod(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
        >
          <option value="current">Current Month</option>
          <option value="last">Last Month</option>
          <option value="quarter">This Quarter</option>
        </select>
      </div>

      {/* Overall Score */}
      <motion.div
        className={`p-8 rounded-xl border-2 ${getScoreBg(performanceData.overallScore)} text-center`}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Overall Compliance Score</h3>
        <div className={`text-6xl font-bold ${getScoreColor(performanceData.overallScore)} mb-2`}>
          {performanceData.overallScore}
        </div>
        <div className="text-2xl mb-2">
          {performanceData.overallScore >= 95 ? '🌟' :
           performanceData.overallScore >= 85 ? '⭐' : '📈'}
        </div>
        <p className="text-gray-600">
          {performanceData.overallScore >= 95 ? 'Exceptional Performance!' :
           performanceData.overallScore >= 85 ? 'Good Performance' : 'Room for Improvement'}
        </p>
      </motion.div>

      {/* Category Scores */}
      <motion.div
        className="bg-white p-6 rounded-xl shadow-lg border border-gray-100"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <h3 className="text-lg font-semibold text-gray-900 mb-4">📊 Category Breakdown</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {performanceData.categoryScores.map((category, index) => (
            <motion.div
              key={category.name}
              className="text-center"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.3 + index * 0.1 }}
            >
              <ResponsiveContainer width="100%" height={120}>
                <RadialBarChart
                  cx="50%"
                  cy="50%"
                  innerRadius="60%"
                  outerRadius="90%"
                  data={[{ ...category, fill: category.color }]}
                  startAngle={90}
                  endAngle={-270}
                >
                  <RadialBar
                    dataKey="score"
                    cornerRadius={10}
                    fill={category.color}
                  />
                </RadialBarChart>
              </ResponsiveContainer>
              <div className="mt-2">
                <p className="font-semibold text-gray-900">{category.name}</p>
                <p className={`text-lg font-bold ${getScoreColor(category.score)}`}>
                  {category.score}%
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Leaderboard */}
      <motion.div
        className="bg-white p-6 rounded-xl shadow-lg border border-gray-100"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.4 }}
      >
        <h3 className="text-lg font-semibold text-gray-900 mb-4">🏅 Team Leaderboard</h3>
        <div className="space-y-3">
          {performanceData.userPerformance.map((user, index) => (
            <motion.div
              key={user.name}
              className={`flex items-center justify-between p-4 rounded-lg border ${
                index === 0 ? 'bg-yellow-50 border-yellow-200' :
                index === 1 ? 'bg-gray-50 border-gray-200' :
                index === 2 ? 'bg-orange-50 border-orange-200' :
                'bg-gray-50 border-gray-200'
              }`}
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.5 + index * 0.1 }}
            >
              <div className="flex items-center space-x-4">
                <div className="text-2xl">{user.badge}</div>
                <div>
                  <p className="font-semibold text-gray-900">{user.name}</p>
                  <p className="text-sm text-gray-600">{user.submissions} submissions</p>
                </div>
              </div>
              <div className="text-right">
                <p className={`text-lg font-bold ${getScoreColor(user.score)}`}>
                  {user.score}%
                </p>
                <p className="text-sm text-gray-500">Rank #{user.rank}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Achievements */}
      <motion.div
        className="bg-white p-6 rounded-xl shadow-lg border border-gray-100"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.6 }}
      >
        <h3 className="text-lg font-semibold text-gray-900 mb-4">🎖️ Achievements</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {performanceData.achievements.map((achievement, index) => (
            <motion.div
              key={achievement.title}
              className={`p-4 rounded-lg border-2 ${
                achievement.earned
                  ? 'bg-green-50 border-green-200'
                  : 'bg-gray-50 border-gray-200'
              }`}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.7 + index * 0.1 }}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center space-x-3">
                  <div className={`text-2xl ${achievement.earned ? '' : 'grayscale'}`}>
                    {achievement.icon}
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">{achievement.title}</h4>
                    <p className="text-sm text-gray-600">{achievement.description}</p>
                  </div>
                </div>
                {achievement.earned && (
                  <div className="text-green-600 font-bold">✓</div>
                )}
              </div>

              {!achievement.earned && (
                <div className="mt-3">
                  <div className="flex justify-between text-sm text-gray-600 mb-1">
                    <span>Progress</span>
                    <span>{achievement.progress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${achievement.progress}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Performance Trend */}
      <motion.div
        className="bg-white p-6 rounded-xl shadow-lg border border-gray-100"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.8 }}
      >
        <h3 className="text-lg font-semibold text-gray-900 mb-4">📈 Performance Trend</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={performanceData.trends}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis dataKey="week" stroke="#6B7280" />
            <YAxis domain={[70, 100]} stroke="#6B7280" />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1F2937',
                border: 'none',
                borderRadius: '8px',
                color: '#F9FAFB'
              }}
            />
            <Bar dataKey="score" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
            <Bar dataKey="target" fill="#E5E7EB" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </motion.div>
    </motion.div>
  );
};

export default PerformanceScoring;
