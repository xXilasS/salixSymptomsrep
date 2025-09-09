import React, { useState, useEffect } from 'react';
import { Card, CardContent, Typography, Box, LinearProgress, Chip, List, ListItem, ListItemIcon, ListItemText, Button, Alert, Divider, CircularProgress } from '@mui/material';
import { Warning as WarningIcon, CheckCircle as CheckCircleIcon, Error as ErrorIcon, Refresh as RefreshIcon, Info as InfoIcon } from '@mui/icons-material';
import aiAnalyticsService, { AIAnalysis } from '../../services/aiAnalytics.service';
import { useFeatureFlag } from '../../contexts/FeatureFlagContext';

interface AIComplianceInsightsProps {
  submissionId: string;
}

const AIComplianceInsights: React.FC<AIComplianceInsightsProps> = ({ submissionId }) => {
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const { isFeatureEnabled } = useFeatureFlag();

  // Check if AI features are enabled
  const aiEnabled = isFeatureEnabled('aiCompliance');

  useEffect(() => {
    if (!aiEnabled) return;
    
    fetchAnalysis();
  }, [submissionId, aiEnabled]);

  const fetchAnalysis = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await aiAnalyticsService.getSubmissionAnalysis(submissionId);
      setAnalysis(response.data);
    } catch (err) {
      console.error('Error fetching AI analysis:', err);
      setError('Unable to load compliance analysis. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const handleReanalyze = async () => {
    setAnalyzing(true);
    setError(null);
    
    try {
      const response = await aiAnalyticsService.analyzeSubmission(submissionId);
      setAnalysis(response.data);
    } catch (err) {
      console.error('Error triggering analysis:', err);
      setError('Unable to analyze submission. Please try again later.');
    } finally {
      setAnalyzing(false);
    }
  };

  // If AI features are disabled, don't render anything
  if (!aiEnabled) return null;

  // Get score color based on compliance score
  const getScoreColor = (score: number) => {
    if (score >= 90) return 'success.main';
    if (score >= 70) return 'warning.main';
    return 'error.main';
  };

  // Get score label based on compliance score
  const getScoreLabel = (score: number) => {
    if (score >= 90) return 'High Compliance';
    if (score >= 70) return 'Moderate Compliance';
    return 'Low Compliance';
  };

  return (
    <Card sx={{ mt: 3, mb: 3 }}>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          AI Compliance Insights
        </Typography>
        
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
        ) : analysis ? (
          <Box>
            {/* Compliance Score */}
            <Box sx={{ textAlign: 'center', mb: 2 }}>
              <Typography variant="h3" sx={{ color: getScoreColor(analysis.complianceScore) }}>
                {analysis.complianceScore}%
              </Typography>
              <Typography variant="subtitle1" sx={{ color: getScoreColor(analysis.complianceScore) }}>
                {getScoreLabel(analysis.complianceScore)}
              </Typography>
              <LinearProgress 
                variant="determinate" 
                value={analysis.complianceScore} 
                sx={{ 
                  mt: 1, 
                  height: 10, 
                  borderRadius: 5,
                  backgroundColor: 'grey.300',
                  '& .MuiLinearProgress-bar': {
                    backgroundColor: getScoreColor(analysis.complianceScore)
                  }
                }} 
              />
            </Box>
            
            {/* Anomaly Detection */}
            {analysis.anomalyDetection.isAnomaly && (
              <Alert 
                severity="error" 
                sx={{ mb: 2 }}
                icon={<WarningIcon />}
              >
                <Typography variant="subtitle1" fontWeight="bold">Anomaly Detected</Typography>
                <Typography variant="body2">
                  This submission contains unusual patterns that may require additional review.
                  Confidence: {analysis.anomalyDetection.confidenceScore}%
                </Typography>
              </Alert>
            )}
            
            {/* Risk Factors */}
            {analysis.riskFactors.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                  Risk Factors
                </Typography>
                <List dense>
                  {analysis.riskFactors.map((factor, index) => (
                    <ListItem key={index}>
                      <ListItemIcon sx={{ minWidth: 36 }}>
                        <WarningIcon color="warning" fontSize="small" />
                      </ListItemIcon>
                      <ListItemText primary={factor} />
                    </ListItem>
                  ))}
                </List>
              </Box>
            )}
            
            {/* Recommendations */}
            {analysis.recommendations.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                  Recommendations
                </Typography>
                <List dense>
                  {analysis.recommendations.map((recommendation, index) => (
                    <ListItem key={index}>
                      <ListItemIcon sx={{ minWidth: 36 }}>
                        <InfoIcon color="info" fontSize="small" />
                      </ListItemIcon>
                      <ListItemText primary={recommendation} />
                    </ListItem>
                  ))}
                </List>
              </Box>
            )}
            
            <Divider sx={{ my: 2 }} />
            
            {/* Analysis Timestamp */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="caption" color="text.secondary">
                Analysis performed: {new Date(analysis.analyzedAt).toLocaleString()}
              </Typography>
              <Button 
                startIcon={<RefreshIcon />}
                size="small"
                onClick={handleReanalyze}
                disabled={analyzing}
              >
                {analyzing ? 'Analyzing...' : 'Reanalyze'}
              </Button>
            </Box>
          </Box>
        ) : (
          <Box sx={{ textAlign: 'center', p: 2 }}>
            <Typography variant="body1" gutterBottom>
              No compliance analysis available for this submission.
            </Typography>
            <Button 
              variant="contained" 
              startIcon={<RefreshIcon />}
              onClick={handleReanalyze}
              disabled={analyzing}
              sx={{ mt: 1 }}
            >
              {analyzing ? 'Analyzing...' : 'Analyze Now'}
            </Button>
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

export default AIComplianceInsights;