import React, { useState, useEffect } from 'react';
import mockSymptomScreeningApi, { ScreeningGuide, ScreeningSession as SessionType, Question } from '../../services/mockSymptomScreeningApi';
import { showSuccessAlert, showErrorAlert, showWarningAlert } from '../AlertManager';

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  tenant: string;
}

interface Answer {
  label: string;
  value?: string;
  next?: string;
  dispositionTag?: string;
  priority?: number;
}

interface Question {
  id: string;
  prompt: string;
  type: string;
  answers: Answer[];
  required: boolean;
  helpText?: string;
}

interface ScreeningSessionProps {
  user: User;
  guideId: string;
  guideTitle: string;
  sessionId: string;
  onSessionCreated: (sessionId: string) => void;
  onSessionCompleted: () => void;
  onSessionAbandoned: () => void;
}

interface SessionData {
  sessionId: string;
  status: string;
  responses: any[];
  currentQuestionId?: string;
}

const ScreeningSession: React.FC<ScreeningSessionProps> = ({
  user,
  guideId,
  guideTitle,
  sessionId: initialSessionId,
  onSessionCreated,
  onSessionCompleted,
  onSessionAbandoned
}) => {
  const [sessionData, setSessionData] = useState<SessionData | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<Answer | null>(null);
  const [textResponse, setTextResponse] = useState('');
  const [numericResponse, setNumericResponse] = useState('');
  const [patientInfo, setPatientInfo] = useState({
    firstName: '',
    lastName: '',
    facilityName: '',
    operatorName: '',
    department: ''
  });
  const [showPatientForm, setShowPatientForm] = useState(!initialSessionId);

  useEffect(() => {
    if (initialSessionId) {
      // Resume existing session
      fetchSession(initialSessionId);
    } else {
      // Show patient info form for new session
      setShowPatientForm(true);
    }
  }, [initialSessionId]);

  const startNewSession = async () => {
    try {
      setLoading(true);

      // Get the guide first
      const guide = await mockSymptomScreeningApi.getGuide(guideId);
      if (!guide) {
        throw new Error('Guide not found');
      }

      // Start session
      const session = await mockSymptomScreeningApi.startSession(guideId, user._id);

      // Get first question
      const firstQuestion = guide.questions.find(q => q.id === session.currentQuestionId);
      if (!firstQuestion) {
        throw new Error('First question not found');
      }

      setSessionData(session);
      setCurrentQuestion(firstQuestion);
      setShowPatientForm(false);
      onSessionCreated(session.sessionId);
      showSuccessAlert('Screening session started successfully');
    } catch (error: any) {
      console.error('Error starting session:', error);
      showErrorAlert('Failed to start screening session');
    } finally {
      setLoading(false);
    }
  };

  const fetchSession = async (sessionId: string) => {
    try {
      setLoading(true);
      const session = await mockSymptomScreeningApi.getSession(sessionId);
      if (!session) {
        throw new Error('Session not found');
      }

      setSessionData(session);

      // Get current question if session is active
      if (session.status === 'active' && session.currentQuestionId) {
        const guide = await mockSymptomScreeningApi.getGuide(session.guideId);
        if (guide) {
          const question = guide.questions.find(q => q.id === session.currentQuestionId);
          if (question) {
            setCurrentQuestion(question);
          }
        }
      }
    } catch (error: any) {
      console.error('Error fetching session:', error);
      showErrorAlert('Failed to load screening session');
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (!sessionData || !currentQuestion || !selectedAnswer) {
      showWarningAlert('Please select an answer before continuing');
      return;
    }

    try {
      setLoading(true);

      // Submit answer to mock API
      const updatedSession = await mockSymptomScreeningApi.submitAnswer(
        sessionData.id,
        currentQuestion.id,
        {
          label: selectedAnswer.label,
          textResponse: textResponse || null,
          numericResponse: numericResponse ? parseFloat(numericResponse) : null
        }
      );

      setSessionData(updatedSession);

      if (updatedSession.status === 'completed') {
        // Session is complete
        showSuccessAlert('Screening completed successfully');
        onSessionCompleted();
      } else if (updatedSession.currentQuestionId) {
        // Move to next question
        const guide = await mockSymptomScreeningApi.getGuide(updatedSession.guideId);
        if (guide) {
          const nextQuestion = guide.questions.find(q => q.id === updatedSession.currentQuestionId);
          if (nextQuestion) {
            setCurrentQuestion(nextQuestion);
            setQuestionHistory([...questionHistory, nextQuestion]);
            setSelectedAnswer(null);
            setTextResponse('');
            setNumericResponse('');
          }
        }
      }
    } catch (error: any) {
      console.error('Error submitting answer:', error);
      showErrorAlert('Failed to submit answer');
    } finally {
      setLoading(false);
    }
  };

  const abandonSession = async () => {
    if (!sessionData) return;

    try {
      // For mock API, we'll just call the abandon callback
      // In real implementation, this would update the session status
      console.log('🩺 Mock API: Abandoning session:', sessionData.id);
      onSessionAbandoned();
    } catch (error: any) {
      console.error('Error abandoning session:', error);
      showErrorAlert('Failed to abandon session');
    }
  };

  const getDispositionColor = (tag: string) => {
    if (tag.includes('ER') || tag.includes('CRITICAL')) return 'text-red-600 bg-red-100';
    if (tag.includes('URGENT') || tag.includes('IMMEDIATE')) return 'text-orange-600 bg-orange-100';
    if (tag.includes('COMPLIANCE_VIOLATION')) return 'text-red-600 bg-red-100';
    if (tag.includes('COMPLIANCE_APPROVED')) return 'text-green-600 bg-green-100';
    return 'text-blue-600 bg-blue-100';
  };

  if (showPatientForm) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Patient/Subject Information
          </h2>
          <p className="text-gray-600 mb-6">
            Please provide basic information before starting the {guideTitle} screening.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                First Name
              </label>
              <input
                type="text"
                value={patientInfo.firstName}
                onChange={(e) => setPatientInfo({...patientInfo, firstName: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Last Name
              </label>
              <input
                type="text"
                value={patientInfo.lastName}
                onChange={(e) => setPatientInfo({...patientInfo, lastName: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Facility Name
              </label>
              <input
                type="text"
                value={patientInfo.facilityName}
                onChange={(e) => setPatientInfo({...patientInfo, facilityName: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Operator Name
              </label>
              <input
                type="text"
                value={patientInfo.operatorName}
                onChange={(e) => setPatientInfo({...patientInfo, operatorName: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Department
              </label>
              <input
                type="text"
                value={patientInfo.department}
                onChange={(e) => setPatientInfo({...patientInfo, department: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex justify-between mt-6">
            <button
              onClick={onSessionAbandoned}
              className="px-4 py-2 text-gray-600 hover:text-gray-800"
            >
              Cancel
            </button>
            <button
              onClick={startNewSession}
              disabled={loading}
              className="px-6 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50"
            >
              {loading ? 'Starting...' : 'Start Screening'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
        <span className="ml-3 text-gray-600">Loading question...</span>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Progress Header */}
      <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{guideTitle}</h2>
            <p className="text-sm text-gray-600">
              Session: {sessionData?.sessionId.slice(-8)}
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-600">
              Question {(sessionData?.responses.length || 0) + 1}
            </span>
            <button
              onClick={abandonSession}
              className="text-red-600 hover:text-red-800 text-sm"
            >
              Abandon Session
            </button>
          </div>
        </div>
      </div>

      {/* Question Card */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="mb-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            {currentQuestion.prompt}
          </h3>
          {currentQuestion.helpText && (
            <p className="text-sm text-gray-600">{currentQuestion.helpText}</p>
          )}
        </div>

        {/* Answer Options */}
        <div className="space-y-3 mb-6">
          {currentQuestion.answers.map((answer, index) => (
            <div
              key={index}
              className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                selectedAnswer === answer
                  ? 'border-teal-500 bg-teal-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => setSelectedAnswer(answer)}
            >
              <div className="flex items-center justify-between">
                <span className="text-gray-900">{answer.label}</span>
                {answer.dispositionTag && (
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDispositionColor(answer.dispositionTag)}`}>
                    {answer.dispositionTag.replace(/_/g, ' ')}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Additional Input Fields */}
        {currentQuestion.type === 'text-input' && (
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Additional Details
            </label>
            <textarea
              value={textResponse}
              onChange={(e) => setTextResponse(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              placeholder="Enter additional information..."
            />
          </div>
        )}

        {currentQuestion.type === 'numeric-input' && (
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Numeric Value
            </label>
            <input
              type="number"
              value={numericResponse}
              onChange={(e) => setNumericResponse(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              placeholder="Enter numeric value..."
            />
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-between">
          <button
            onClick={abandonSession}
            className="px-4 py-2 text-gray-600 hover:text-gray-800"
          >
            Cancel
          </button>
          <button
            onClick={submitAnswer}
            disabled={!selectedAnswer || loading}
            className="px-6 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50"
          >
            {loading ? 'Submitting...' : selectedAnswer?.dispositionTag ? 'Complete Screening' : 'Next Question'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ScreeningSession;
