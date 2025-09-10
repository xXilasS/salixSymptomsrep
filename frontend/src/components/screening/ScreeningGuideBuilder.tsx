import React, { useState } from 'react';
import { api } from '../../services/api-fetch';
import { showSuccessAlert, showErrorAlert } from '../AlertManager';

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

interface GuideData {
  id: string;
  title: string;
  description: string;
  category: string;
  synonyms: string[];
  keywords: string[];
  questions: Question[];
  estimatedDuration: number;
  priority: number;
}

interface ScreeningGuideBuilderProps {
  user: User;
  onBack: () => void;
  onSave: (guide: GuideData) => void;
}

const ScreeningGuideBuilder: React.FC<ScreeningGuideBuilderProps> = ({
  user,
  onBack,
  onSave
}) => {
  const [guide, setGuide] = useState<GuideData>({
    id: '',
    title: '',
    description: '',
    category: 'general',
    synonyms: [],
    keywords: [],
    questions: [],
    estimatedDuration: 5,
    priority: 5
  });

  const [currentQuestion, setCurrentQuestion] = useState<Question>({
    id: '',
    prompt: '',
    type: 'single-choice',
    answers: [],
    required: true,
    helpText: ''
  });

  const [currentAnswer, setCurrentAnswer] = useState<Answer>({
    label: '',
    value: '',
    next: '',
    dispositionTag: '',
    priority: 5
  });

  const [loading, setLoading] = useState(false);

  const categories = [
    { value: 'general', label: 'General' },
    { value: 'emergency', label: 'Emergency' },
    { value: 'food-safety', label: 'Food Safety' },
    { value: 'compliance', label: 'Compliance' },
    { value: 'temperature-monitoring', label: 'Temperature Monitoring' },
    { value: 'species-verification', label: 'Species Verification' },
    { value: 'haccp-process', label: 'HACCP Process' }
  ];

  const dispositionTags = [
    'ER_NOW',
    'URGENT_CARE_NOW',
    'NURSE_TRIAGE_IMMEDIATE',
    'APPT_WITHIN_24_48H_PCP',
    'SELF_CARE_HOME_REMEDIES',
    'CRITICAL_TEMP_VIOLATION',
    'TEMP_ALERT_REQUIRED',
    'SAFE_TEMPERATURE',
    'CRITICAL_MISLABELING',
    'DOCUMENTATION_REQUIRED',
    'VERIFICATION_COMPLETE',
    'IMMEDIATE_CORRECTIVE_ACTION',
    'CCP_COMPLIANT',
    'COMPLIANCE_VIOLATION',
    'COMPLIANCE_APPROVED'
  ];

  const addAnswer = () => {
    if (!currentAnswer.label.trim()) {
      showErrorAlert('Answer label is required');
      return;
    }

    const newAnswer = { ...currentAnswer };
    setCurrentQuestion({
      ...currentQuestion,
      answers: [...currentQuestion.answers, newAnswer]
    });

    setCurrentAnswer({
      label: '',
      value: '',
      next: '',
      dispositionTag: '',
      priority: 5
    });
  };

  const removeAnswer = (index: number) => {
    const updatedAnswers = currentQuestion.answers.filter((_, i) => i !== index);
    setCurrentQuestion({
      ...currentQuestion,
      answers: updatedAnswers
    });
  };

  const addQuestion = () => {
    if (!currentQuestion.prompt.trim()) {
      showErrorAlert('Question prompt is required');
      return;
    }

    if (currentQuestion.answers.length === 0) {
      showErrorAlert('At least one answer is required');
      return;
    }

    const questionId = currentQuestion.id || `q${guide.questions.length + 1}`;
    const newQuestion = {
      ...currentQuestion,
      id: questionId
    };

    setGuide({
      ...guide,
      questions: [...guide.questions, newQuestion]
    });

    setCurrentQuestion({
      id: '',
      prompt: '',
      type: 'single-choice',
      answers: [],
      required: true,
      helpText: ''
    });
  };

  const removeQuestion = (index: number) => {
    const updatedQuestions = guide.questions.filter((_, i) => i !== index);
    setGuide({
      ...guide,
      questions: updatedQuestions
    });
  };

  const saveGuide = async () => {
    if (!guide.title.trim()) {
      showErrorAlert('Guide title is required');
      return;
    }

    if (guide.questions.length === 0) {
      showErrorAlert('At least one question is required');
      return;
    }

    try {
      setLoading(true);
      const guideData = {
        ...guide,
        id: guide.id || guide.title.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_')
      };

      await api.post('/symptom-screening/guides', guideData);
      showSuccessAlert('Screening guide created successfully');
      onSave(guideData);
    } catch (error: any) {
      console.error('Error saving guide:', error);
      showErrorAlert('Failed to save screening guide');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Create Screening Guide</h2>
          <p className="text-gray-600 mt-1">Build a new symptom screening guide</p>
        </div>
        <button
          onClick={onBack}
          className="px-4 py-2 text-gray-600 hover:text-gray-800 flex items-center"
        >
          <i className="fas fa-arrow-left mr-2"></i>
          Back
        </button>
      </div>

      {/* Guide Basic Information */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Basic Information</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Title *
            </label>
            <input
              type="text"
              value={guide.title}
              onChange={(e) => setGuide({...guide, title: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              placeholder="Enter guide title"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category
            </label>
            <select
              value={guide.category}
              onChange={(e) => setGuide({...guide, category: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            >
              {categories.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              value={guide.description}
              onChange={(e) => setGuide({...guide, description: e.target.value})}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              placeholder="Describe the purpose and scope of this screening guide"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Estimated Duration (minutes)
            </label>
            <input
              type="number"
              value={guide.estimatedDuration}
              onChange={(e) => setGuide({...guide, estimatedDuration: parseInt(e.target.value) || 5})}
              min="1"
              max="60"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Priority (1-10)
            </label>
            <input
              type="number"
              value={guide.priority}
              onChange={(e) => setGuide({...guide, priority: parseInt(e.target.value) || 5})}
              min="1"
              max="10"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Current Question Builder */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Add Question</h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Question Prompt *
            </label>
            <input
              type="text"
              value={currentQuestion.prompt}
              onChange={(e) => setCurrentQuestion({...currentQuestion, prompt: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              placeholder="Enter the question to ask"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Help Text (optional)
            </label>
            <input
              type="text"
              value={currentQuestion.helpText}
              onChange={(e) => setCurrentQuestion({...currentQuestion, helpText: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              placeholder="Additional guidance for this question"
            />
          </div>

          {/* Answer Builder */}
          <div className="border-t pt-4">
            <h4 className="font-medium text-gray-900 mb-3">Add Answer Option</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Answer Label *
                </label>
                <input
                  type="text"
                  value={currentAnswer.label}
                  onChange={(e) => setCurrentAnswer({...currentAnswer, label: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  placeholder="Answer text"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Disposition Tag
                </label>
                <select
                  value={currentAnswer.dispositionTag}
                  onChange={(e) => setCurrentAnswer({...currentAnswer, dispositionTag: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                >
                  <option value="">No disposition (continue to next question)</option>
                  {dispositionTags.map(tag => (
                    <option key={tag} value={tag}>{tag.replace(/_/g, ' ')}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                onClick={addAnswer}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Add Answer
              </button>
            </div>

            {/* Current Answers */}
            {currentQuestion.answers.length > 0 && (
              <div className="mt-4">
                <h5 className="text-sm font-medium text-gray-700 mb-2">Current Answers:</h5>
                <div className="space-y-2">
                  {currentQuestion.answers.map((answer, index) => (
                    <div key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded">
                      <div>
                        <span className="font-medium">{answer.label}</span>
                        {answer.dispositionTag && (
                          <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                            {answer.dispositionTag.replace(/_/g, ' ')}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => removeAnswer(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              onClick={addQuestion}
              className="px-6 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700"
            >
              Add Question to Guide
            </button>
          </div>
        </div>
      </div>

      {/* Questions List */}
      {guide.questions.length > 0 && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Questions ({guide.questions.length})
          </h3>
          
          <div className="space-y-4">
            {guide.questions.map((question, index) => (
              <div key={index} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">
                      {index + 1}. {question.prompt}
                    </h4>
                    {question.helpText && (
                      <p className="text-sm text-gray-600 mt-1">{question.helpText}</p>
                    )}
                    <div className="mt-2 space-y-1">
                      {question.answers.map((answer, answerIndex) => (
                        <div key={answerIndex} className="text-sm text-gray-700">
                          • {answer.label}
                          {answer.dispositionTag && (
                            <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                              {answer.dispositionTag.replace(/_/g, ' ')}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={() => removeQuestion(index)}
                    className="text-red-600 hover:text-red-800 ml-4"
                  >
                    <i className="fas fa-trash"></i>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Save Button */}
      <div className="flex justify-between">
        <button
          onClick={onBack}
          className="px-4 py-2 text-gray-600 hover:text-gray-800"
        >
          Cancel
        </button>
        <button
          onClick={saveGuide}
          disabled={loading || !guide.title.trim() || guide.questions.length === 0}
          className="px-6 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50"
        >
          {loading ? 'Saving...' : 'Save Guide'}
        </button>
      </div>
    </div>
  );
};

export default ScreeningGuideBuilder;
