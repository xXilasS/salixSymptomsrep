import React, { useState, useEffect } from 'react';
import { Card, CardContent, Typography, Box, LinearProgress, Chip, Divider, CircularProgress, Alert } from '@mui/material';
import { TrendingUp as TrendingUpIcon, TrendingDown as TrendingDownIcon, TrendingFlat as TrendingFlatIcon } from '@mui/icons-material';
import aiAnalyticsService, { ComplianceTrend } from '../../services/aiAnalytics.service';
import { useFeatureFlag } from '../../contexts/FeatureFlagContext';

interface ComplianceTrendsProps {
  filters?: Record<string, any>;
}

const ComplianceTrends: React.FC<ComplianceTrendsProps> = ({ filters = {} }) => {
  const [trends, setTrends] = useState<ComplianceTrend | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const { isFeatureEnabled } = useFeatureFlag();

  // Check if AI features are enabled
  const aiEnabled = isFeatureEnabled('aiCompliance');

  useEffect(() => {
    if (!aiEnabled) return;
    
    fetchTrends();
  }, [JSON.stringify(filters), aiEnabled]);

  const fetchTrends = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await aiAnalyticsService.getComplianceTrends(filters);
      setTrends(response.data);
    } catch (err) {
      console.error('Error fetching compliance trends:', err);
      setError('Unable to load compliance trends. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  // If AI features are disabled or no submissions analyzed, don't render anything
  if (!aiEnabled || (trends && trends.submissionsAnalyzed === 0)) return null;

  // Get score color based on compliance score
  const getScoreColor = (score: number) => {
    if (score >= 90) return 'success.main';
    if (score >= 70) return 'warning.main';
    return 'error.main';
  };

  // Get trend icon and color
  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving':
        return <TrendingUpIcon sx={{ color: 'success.main' }} />;
      case 'declining':
        return <TrendingDownIcon sx={{ color: 'error.main' }} />;
      default:
        return <TrendingFlatIcon sx={{ color: 'grey.500' }} />;
    }
  };

  return (
    <Card sx={{ mb: 3 }}>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Compliance Trends
        </Typography>
        
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
        ) : trends ? (
          <Box>
            {/* Average Compliance Score */}
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <Box sx={{ flexGrow: 1, mr: 2 }}>
                <Typography variant="h4" sx={{ color: getScoreColor(trends.averageComplianceScore) }}>
                  {trends.averageComplianceScore}%
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Average Compliance Score
                </Typography>
                <LinearProgress 
                  variant="determinate" 
                  value={trends.averageComplianceScore} 
                  sx={{ 
                    mt: 1, 
                    height: 8, 
                    borderRadius: 4,
                    backgroundColor: 'grey.300',
                    '& .MuiLinearProgress-bar': {
                      backgroundColor: getScoreColor(trends.averageComplianceScore)
                    }
                  }} 
                />
              </Box>
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                {getTrendIcon(trends.complianceTrend)}
                <Typography variant="caption" sx={{ mt: 0.5 }}>
                  {trends.complianceTrend.charAt(0).toUpperCase() + trends.complianceTrend.slice(1)}
                </Typography>
              </Box>
            </Box>
            
            <Divider sx={{ my: 2 }} />
            
            {/* Common Risk Factors */}
            {trends.commonRiskFactors.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                  Common Risk Factors
                </Typography>
                
                {trends.commonRiskFactors.map((factor, index) => (
                  <Box key={index} sx={{ mb: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="body2">{factor.factor}</Typography>
                      <Typography variant="body2" fontWeight="bold">{factor.percentage}%</Typography>
                    </Box>
                    <LinearProgress 
                      variant="determinate" 
                      value={factor.percentage} 
                      sx={{ 
                        height: 6, 
                        borderRadius: 3,
                        backgroundColor: 'grey.200'
                      }} 
                    />
                  </Box>
                ))}
              </Box>
            )}
            
            {/* Anomaly Rate */}
            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                Anomaly Rate
              </Typography>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                <Typography variant="body2">Submissions flagged as anomalies</Typography>
                <Typography variant="body2" fontWeight="bold">{trends.anomalyRate}%</Typography>
              </Box>
              <LinearProgress 
                variant="determinate" 
                value={trends.anomalyRate} 
                sx={{ 
                  height: 6, 
                  borderRadius: 3,
                  backgroundColor: 'grey.200',
                  '& .MuiLinearProgress-bar': {
                    backgroundColor: trends.anomalyRate > 20 ? 'error.main' : 'warning.main'
                  }
                }} 
              />
            </Box>
            
            <Divider sx={{ my: 2 }} />
            
            {/* Submissions Count */}
            <Box sx={{ textAlign: 'right' }}>
              <Chip 
                label={`${trends.submissionsAnalyzed} submissions analyzed`} 
                size="small" 
                color="primary" 
                variant="outlined" 
              />
            </Box>
          </Box>
        ) : (
          <Box sx={{ textAlign: 'center', p: 2 }}>
            <Typography variant="body1">
              No compliance data available yet.
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Submit more SOPs to see compliance trends.
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

export default ComplianceTrends;