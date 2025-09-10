/**
 * 🩺 Mock Symptom Screening API Service
 * Frontend-only development without database connections
 */

// Types
export interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  tenant: string;
}

export interface Answer {
  label: string;
  value?: string;
  next?: string;
  dispositionTag?: string;
  priority?: number;
}

export interface Question {
  id: string;
  prompt: string;
  type: string;
  answers: Answer[];
  required: boolean;
  helpText?: string;
}

export interface ScreeningGuide {
  id: string;
  title: string;
  description: string;
  category: string;
  synonyms: string[];
  keywords: string[];
  questions: Question[];
  estimatedDuration: number;
  priority: number;
  isActive: boolean;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ScreeningSession {
  id: string;
  guideId: string;
  userId: string;
  status: 'active' | 'completed' | 'abandoned';
  currentQuestionId?: string;
  responses: Record<string, any>;
  startedAt: string;
  completedAt?: string;
  result?: ScreeningResult;
}

export interface ScreeningResult {
  id: string;
  sessionId: string;
  guideId: string;
  userId: string;
  disposition: string;
  riskLevel: 'critical' | 'high' | 'moderate' | 'low' | 'minimal';
  recommendations: string[];
  completedAt: string;
  duration: number;
}

// Mock Data
const mockGuides: ScreeningGuide[] = [
  {
    id: 'chest_pain',
    title: 'Chest Pain Screening',
    description: 'Comprehensive screening for chest pain symptoms to determine appropriate care level and urgency',
    category: 'emergency',
    synonyms: ['chest discomfort', 'chest pressure', 'chest tightness'],
    keywords: ['pain', 'chest', 'heart', 'cardiac'],
    questions: [
      {
        id: 'q1',
        prompt: 'Is the chest pain severe, crushing, or associated with fainting?',
        type: 'yes-no',
        answers: [
          {
            label: 'Yes - Severe/crushing pain or fainting',
            next: undefined,
            dispositionTag: 'ER_NOW',
            priority: 10
          },
          {
            label: 'No - Mild to moderate pain',
            next: 'q2',
            dispositionTag: undefined,
            priority: 5
          }
        ],
        required: true
      },
      {
        id: 'q2',
        prompt: 'Are you experiencing shortness of breath, sweating, or nausea with the chest pain?',
        type: 'yes-no',
        answers: [
          {
            label: 'Yes - Multiple symptoms present',
            next: undefined,
            dispositionTag: 'URGENT_CARE_NOW',
            priority: 8
          },
          {
            label: 'No - Chest pain only',
            next: 'q3',
            dispositionTag: undefined,
            priority: 3
          }
        ],
        required: true
      },
      {
        id: 'q3',
        prompt: 'How long have you been experiencing this chest pain?',
        type: 'single-choice',
        answers: [
          {
            label: 'Less than 30 minutes',
            next: undefined,
            dispositionTag: 'NURSE_TRIAGE_IMMEDIATE',
            priority: 7
          },
          {
            label: '30 minutes to 2 hours',
            next: undefined,
            dispositionTag: 'APPT_WITHIN_24_48H_PCP',
            priority: 4
          },
          {
            label: 'More than 2 hours',
            next: undefined,
            dispositionTag: 'APPT_WITHIN_24_48H_PCP',
            priority: 3
          }
        ],
        required: true
      }
    ],
    estimatedDuration: 5,
    priority: 9,
    isActive: true,
    isPublished: true,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z'
  },
  {
    id: 'temperature_monitoring',
    title: 'Temperature Monitoring',
    description: 'Food safety temperature monitoring and compliance screening for refrigeration units',
    category: 'food-safety',
    synonyms: ['temp check', 'temperature log', 'cooler check'],
    keywords: ['temperature', 'monitoring', 'food safety', 'refrigeration'],
    questions: [
      {
        id: 'q1',
        prompt: 'What is the current temperature reading?',
        type: 'single-choice',
        answers: [
          {
            label: 'Above 40°F (Critical violation)',
            next: undefined,
            dispositionTag: 'CRITICAL_TEMP_VIOLATION',
            priority: 10
          },
          {
            label: '35-40°F (Warning range)',
            next: 'q2',
            dispositionTag: undefined,
            priority: 6
          },
          {
            label: 'Below 35°F (Safe range)',
            next: undefined,
            dispositionTag: 'SAFE_TEMPERATURE',
            priority: 1
          }
        ],
        required: true,
        helpText: 'Check the digital thermometer display and record the exact temperature'
      },
      {
        id: 'q2',
        prompt: 'How long has the temperature been in the warning range?',
        type: 'single-choice',
        answers: [
          {
            label: 'More than 2 hours',
            next: undefined,
            dispositionTag: 'TEMP_ALERT_REQUIRED',
            priority: 8
          },
          {
            label: '1-2 hours',
            next: 'q3',
            dispositionTag: undefined,
            priority: 5
          },
          {
            label: 'Less than 1 hour',
            next: undefined,
            dispositionTag: 'TEMP_ALERT_REQUIRED',
            priority: 4
          }
        ],
        required: true
      },
      {
        id: 'q3',
        prompt: 'Have corrective actions been taken?',
        type: 'yes-no',
        answers: [
          {
            label: 'Yes - Actions documented',
            next: undefined,
            dispositionTag: 'SAFE_TEMPERATURE',
            priority: 2
          },
          {
            label: 'No - No actions taken',
            next: undefined,
            dispositionTag: 'IMMEDIATE_CORRECTIVE_ACTION',
            priority: 7
          }
        ],
        required: true
      }
    ],
    estimatedDuration: 3,
    priority: 8,
    isActive: true,
    isPublished: true,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z'
  },
  {
    id: 'species_verification',
    title: 'Species Verification',
    description: 'Verify product species matches labeling for USDA compliance and food safety',
    category: 'compliance',
    synonyms: ['species check', 'product verification', 'label verification'],
    keywords: ['species', 'verification', 'labeling', 'compliance'],
    questions: [
      {
        id: 'q1',
        prompt: 'Does the product species match the label description?',
        type: 'yes-no',
        answers: [
          {
            label: 'No - Species mismatch detected',
            next: undefined,
            dispositionTag: 'CRITICAL_MISLABELING',
            priority: 10
          },
          {
            label: 'Yes - Species matches label',
            next: 'q2',
            dispositionTag: undefined,
            priority: 2
          }
        ],
        required: true,
        helpText: 'Compare the actual product with the species listed on the packaging label'
      },
      {
        id: 'q2',
        prompt: 'Is proper documentation present and complete?',
        type: 'single-choice',
        answers: [
          {
            label: 'Missing required documentation',
            next: undefined,
            dispositionTag: 'DOCUMENTATION_REQUIRED',
            priority: 7
          },
          {
            label: 'Documentation incomplete',
            next: 'q3',
            dispositionTag: undefined,
            priority: 5
          },
          {
            label: 'Documentation complete and accurate',
            next: undefined,
            dispositionTag: 'VERIFICATION_COMPLETE',
            priority: 1
          }
        ],
        required: true
      },
      {
        id: 'q3',
        prompt: 'Can missing documentation be obtained within 24 hours?',
        type: 'yes-no',
        answers: [
          {
            label: 'Yes - Documentation can be obtained',
            next: undefined,
            dispositionTag: 'DOCUMENTATION_REQUIRED',
            priority: 4
          },
          {
            label: 'No - Documentation not available',
            next: undefined,
            dispositionTag: 'COMPLIANCE_VIOLATION',
            priority: 8
          }
        ],
        required: true
      }
    ],
    estimatedDuration: 4,
    priority: 7,
    isActive: true,
    isPublished: true,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z'
  }
];

// Mock storage for sessions and results
let mockSessions: ScreeningSession[] = [];
let mockResults: ScreeningResult[] = [];

// Helper functions
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const generateId = () => Math.random().toString(36).substr(2, 9);

const getRiskLevel = (priority: number): 'critical' | 'high' | 'moderate' | 'low' | 'minimal' => {
  if (priority >= 9) return 'critical';
  if (priority >= 7) return 'high';
  if (priority >= 5) return 'moderate';
  if (priority >= 3) return 'low';
  return 'minimal';
};

const getRecommendations = (dispositionTag: string): string[] => {
  const recommendations: Record<string, string[]> = {
    'ER_NOW': ['Call 911 immediately', 'Do not drive yourself', 'Stay calm and wait for emergency services'],
    'URGENT_CARE_NOW': ['Seek immediate medical attention', 'Go to urgent care or emergency room', 'Monitor symptoms closely'],
    'NURSE_TRIAGE_IMMEDIATE': ['Contact nurse triage line', 'Schedule appointment within 24 hours', 'Monitor symptoms'],
    'APPT_WITHIN_24_48H_PCP': ['Schedule appointment with primary care physician', 'Monitor symptoms', 'Rest and avoid strenuous activity'],
    'SELF_CARE_HOME_REMEDIES': ['Rest and monitor symptoms', 'Use over-the-counter remedies as appropriate', 'Contact healthcare provider if symptoms worsen'],
    'CRITICAL_TEMP_VIOLATION': ['Immediately adjust temperature controls', 'Document violation and corrective actions', 'Notify quality assurance team'],
    'TEMP_ALERT_REQUIRED': ['Monitor temperature closely', 'Document readings', 'Prepare corrective action plan'],
    'SAFE_TEMPERATURE': ['Continue normal monitoring', 'Document temperature reading', 'Maintain current procedures'],
    'CRITICAL_MISLABELING': ['Stop production immediately', 'Quarantine affected products', 'Notify USDA inspector'],
    'DOCUMENTATION_REQUIRED': ['Gather required documentation', 'Contact supplier for missing paperwork', 'Update tracking systems'],
    'VERIFICATION_COMPLETE': ['Continue normal operations', 'File documentation', 'Update compliance records'],
    'IMMEDIATE_CORRECTIVE_ACTION': ['Implement corrective measures immediately', 'Document all actions taken', 'Monitor effectiveness'],
    'CCP_COMPLIANT': ['Continue monitoring', 'Document compliance', 'Maintain current procedures'],
    'COMPLIANCE_VIOLATION': ['Stop affected processes', 'Implement corrective actions', 'Notify regulatory authorities']
  };
  
  return recommendations[dispositionTag] || ['Follow standard procedures', 'Document findings', 'Consult supervisor if needed'];
};

// Mock API Service
export const mockSymptomScreeningApi = {
  // Get all screening guides
  async getGuides(): Promise<ScreeningGuide[]> {
    await delay(500); // Simulate network delay
    console.log('🩺 Mock API: Getting screening guides');
    return mockGuides.filter(guide => guide.isActive && guide.isPublished);
  },

  // Get specific guide
  async getGuide(id: string): Promise<ScreeningGuide | null> {
    await delay(300);
    console.log('🩺 Mock API: Getting guide:', id);
    return mockGuides.find(guide => guide.id === id) || null;
  },

  // Start new screening session
  async startSession(guideId: string, userId: string): Promise<ScreeningSession> {
    await delay(400);
    console.log('🩺 Mock API: Starting session for guide:', guideId);
    
    const guide = mockGuides.find(g => g.id === guideId);
    if (!guide) {
      throw new Error('Guide not found');
    }

    const session: ScreeningSession = {
      id: generateId(),
      guideId,
      userId,
      status: 'active',
      currentQuestionId: guide.questions[0]?.id,
      responses: {},
      startedAt: new Date().toISOString()
    };

    mockSessions.push(session);
    return session;
  },

  // Submit answer to current question
  async submitAnswer(sessionId: string, questionId: string, answer: any): Promise<ScreeningSession> {
    await delay(300);
    console.log('🩺 Mock API: Submitting answer for session:', sessionId);
    
    const session = mockSessions.find(s => s.id === sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    const guide = mockGuides.find(g => g.id === session.guideId);
    if (!guide) {
      throw new Error('Guide not found');
    }

    // Update session with response
    session.responses[questionId] = answer;

    // Determine next question or completion
    const currentQuestion = guide.questions.find(q => q.id === questionId);
    if (!currentQuestion) {
      throw new Error('Question not found');
    }

    const selectedAnswer = currentQuestion.answers.find(a => a.label === answer.label);
    
    if (selectedAnswer?.dispositionTag || !selectedAnswer?.next) {
      // Session is complete
      session.status = 'completed';
      session.completedAt = new Date().toISOString();
      session.currentQuestionId = undefined;

      // Create result
      const result: ScreeningResult = {
        id: generateId(),
        sessionId: session.id,
        guideId: session.guideId,
        userId: session.userId,
        disposition: selectedAnswer?.dispositionTag || 'COMPLETE',
        riskLevel: getRiskLevel(selectedAnswer?.priority || 1),
        recommendations: getRecommendations(selectedAnswer?.dispositionTag || 'COMPLETE'),
        completedAt: session.completedAt,
        duration: Math.floor((new Date(session.completedAt).getTime() - new Date(session.startedAt).getTime()) / 1000)
      };

      mockResults.push(result);
      session.result = result;
    } else {
      // Move to next question
      session.currentQuestionId = selectedAnswer.next;
    }

    return session;
  },

  // Get session details
  async getSession(sessionId: string): Promise<ScreeningSession | null> {
    await delay(200);
    console.log('🩺 Mock API: Getting session:', sessionId);
    return mockSessions.find(s => s.id === sessionId) || null;
  },

  // Get user's screening results
  async getResults(userId: string): Promise<ScreeningResult[]> {
    await delay(400);
    console.log('🩺 Mock API: Getting results for user:', userId);
    return mockResults.filter(r => r.userId === userId).sort((a, b) => 
      new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
    );
  },

  // Get dashboard analytics
  async getDashboardAnalytics(): Promise<any> {
    await delay(600);
    console.log('🩺 Mock API: Getting dashboard analytics');
    
    const totalSessions = mockSessions.length;
    const completedSessions = mockSessions.filter(s => s.status === 'completed').length;
    const activeSessions = mockSessions.filter(s => s.status === 'active').length;
    
    const riskDistribution = mockResults.reduce((acc, result) => {
      acc[result.riskLevel] = (acc[result.riskLevel] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalSessions,
      completedSessions,
      activeSessions,
      completionRate: totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0,
      riskDistribution,
      averageDuration: mockResults.length > 0 ? 
        Math.round(mockResults.reduce((sum, r) => sum + r.duration, 0) / mockResults.length) : 0,
      recentResults: mockResults.slice(-5).reverse()
    };
  }
};

export default mockSymptomScreeningApi;
