import React, { useState, useEffect } from 'react';
import mockSymptomScreeningApi, { ScreeningGuide } from '../../services/mockSymptomScreeningApi';
import { showErrorAlert } from '../AlertManager';

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  tenant: string;
}

interface ScreeningGuide {
  _id: string;
  id: string;
  title: string;
  description: string;
  category: string;
  synonyms: string[];
  keywords: string[];
  questionCount: number;
  estimatedDuration: number;
  usageCount: number;
  priority: number;
  isActive: boolean;
  createdBy: {
    name: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

interface ScreeningGuideListProps {
  user: User;
  onSelectGuide: (guideId: string, guideTitle: string) => void;
  onBack: () => void;
}

const ScreeningGuideList: React.FC<ScreeningGuideListProps> = ({
  user,
  onSelectGuide,
  onBack
}) => {
  const [guides, setGuides] = useState<ScreeningGuide[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [filteredGuides, setFilteredGuides] = useState<ScreeningGuide[]>([]);

  const categories = [
    { value: 'all', label: 'All Categories' },
    { value: 'general', label: 'General' },
    { value: 'emergency', label: 'Emergency' },
    { value: 'pediatric', label: 'Pediatric' },
    { value: 'geriatric', label: 'Geriatric' },
    { value: 'mental-health', label: 'Mental Health' },
    { value: 'chronic-conditions', label: 'Chronic Conditions' },
    { value: 'food-safety', label: 'Food Safety' },
    { value: 'compliance', label: 'Compliance' },
    { value: 'temperature-monitoring', label: 'Temperature Monitoring' },
    { value: 'species-verification', label: 'Species Verification' },
    { value: 'haccp-process', label: 'HACCP Process' }
  ];

  useEffect(() => {
    fetchGuides();
  }, []);

  useEffect(() => {
    filterGuides();
  }, [guides, searchTerm, selectedCategory]);

  const fetchGuides = async () => {
    try {
      setLoading(true);
      const data = await mockSymptomScreeningApi.getGuides();
      setGuides(data || []);
    } catch (error: any) {
      console.error('Error fetching guides:', error);
      showErrorAlert('Failed to load screening guides');
      // Set mock data for development
      setGuides([
        {
          _id: '1',
          id: 'chest_pain',
          title: 'Chest Pain Screening',
          description: 'Comprehensive screening for chest pain symptoms to determine appropriate care level',
          category: 'emergency',
          synonyms: ['chest discomfort', 'chest pressure'],
          keywords: ['pain', 'chest', 'heart'],
          questionCount: 8,
          estimatedDuration: 5,
          usageCount: 45,
          priority: 9,
          isActive: true,
          createdBy: { name: 'Dr. Smith', email: 'dr.smith@example.com' },
          createdAt: '2024-01-15T10:00:00Z',
          updatedAt: '2024-01-20T14:30:00Z'
        },
        {
          _id: '2',
          id: 'temperature_monitoring',
          title: 'Temperature Monitoring',
          description: 'Food safety temperature monitoring and compliance screening',
          category: 'food-safety',
          synonyms: ['temp check', 'temperature log'],
          keywords: ['temperature', 'monitoring', 'food safety'],
          questionCount: 5,
          estimatedDuration: 3,
          usageCount: 120,
          priority: 8,
          isActive: true,
          createdBy: { name: 'Safety Manager', email: 'safety@example.com' },
          createdAt: '2024-01-10T09:00:00Z',
          updatedAt: '2024-01-18T16:45:00Z'
        },
        {
          _id: '3',
          id: 'species_verification',
          title: 'Species Verification',
          description: 'Verify product species matches labeling for compliance',
          category: 'compliance',
          synonyms: ['species check', 'product verification'],
          keywords: ['species', 'verification', 'labeling'],
          questionCount: 6,
          estimatedDuration: 4,
          usageCount: 85,
          priority: 7,
          isActive: true,
          createdBy: { name: 'QA Manager', email: 'qa@example.com' },
          createdAt: '2024-01-12T11:00:00Z',
          updatedAt: '2024-01-19T13:20:00Z'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const filterGuides = () => {
    let filtered = guides;

    // Filter by category
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(guide => guide.category === selectedCategory);
    }

    // Filter by search term
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(guide =>
        guide.title.toLowerCase().includes(term) ||
        guide.description.toLowerCase().includes(term) ||
        guide.synonyms.some(synonym => synonym.toLowerCase().includes(term)) ||
        guide.keywords.some(keyword => keyword.toLowerCase().includes(term))
      );
    }

    // Sort by priority and usage
    filtered.sort((a, b) => {
      if (a.priority !== b.priority) {
        return b.priority - a.priority;
      }
      return b.usageCount - a.usageCount;
    });

    setFilteredGuides(filtered);
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'emergency': return 'bg-red-100 text-red-800';
      case 'food-safety': return 'bg-orange-100 text-orange-800';
      case 'compliance': return 'bg-blue-100 text-blue-800';
      case 'general': return 'bg-gray-100 text-gray-800';
      case 'pediatric': return 'bg-pink-100 text-pink-800';
      case 'geriatric': return 'bg-purple-100 text-purple-800';
      case 'mental-health': return 'bg-indigo-100 text-indigo-800';
      case 'chronic-conditions': return 'bg-yellow-100 text-yellow-800';
      case 'temperature-monitoring': return 'bg-cyan-100 text-cyan-800';
      case 'species-verification': return 'bg-green-100 text-green-800';
      case 'haccp-process': return 'bg-teal-100 text-teal-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) {
      return `${minutes} min`;
    }
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
        <span className="ml-3 text-gray-600">Loading screening guides...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Select Screening Guide</h2>
          <p className="text-gray-600 mt-1">Choose a guide to start a new screening session</p>
        </div>
        <button
          onClick={onBack}
          className="px-4 py-2 text-gray-600 hover:text-gray-800 flex items-center"
        >
          <i className="fas fa-arrow-left mr-2"></i>
          Back to Dashboard
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Search */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search Guides
            </label>
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by title, description, or keywords..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
              <i className="fas fa-search absolute left-3 top-3 text-gray-400"></i>
            </div>
          </div>

          {/* Category Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            >
              {categories.map(category => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Results Count */}
        <div className="mt-4 text-sm text-gray-600">
          Showing {filteredGuides.length} of {guides.length} guides
        </div>
      </div>

      {/* Guides List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredGuides.map((guide) => (
          <div
            key={guide._id}
            className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow cursor-pointer"
            onClick={() => onSelectGuide(guide.id, guide.title)}
          >
            <div className="p-6">
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">
                    {guide.title}
                  </h3>
                  <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getCategoryColor(guide.category)}`}>
                    {guide.category.replace('-', ' ').toUpperCase()}
                  </span>
                </div>
                <div className="text-right text-sm text-gray-500">
                  <div>Priority: {guide.priority}/10</div>
                  <div>{guide.usageCount} uses</div>
                </div>
              </div>

              {/* Description */}
              <p className="text-gray-600 text-sm mb-4" style={{
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden'
              }}>
                {guide.description}
              </p>

              {/* Metadata */}
              <div className="flex items-center justify-between text-sm text-gray-500">
                <div className="flex items-center space-x-4">
                  <span className="flex items-center">
                    <i className="fas fa-question-circle mr-1"></i>
                    {guide.questionCount} questions
                  </span>
                  <span className="flex items-center">
                    <i className="fas fa-clock mr-1"></i>
                    ~{formatDuration(guide.estimatedDuration)}
                  </span>
                </div>
                <div className="flex items-center">
                  <i className="fas fa-arrow-right text-teal-600"></i>
                </div>
              </div>

              {/* Keywords */}
              {guide.keywords.length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <div className="flex flex-wrap gap-1">
                    {guide.keywords.slice(0, 3).map((keyword, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded"
                      >
                        {keyword}
                      </span>
                    ))}
                    {guide.keywords.length > 3 && (
                      <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                        +{guide.keywords.length - 3} more
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* No Results */}
      {filteredGuides.length === 0 && (
        <div className="text-center py-12">
          <i className="fas fa-search text-4xl text-gray-300 mb-4"></i>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No guides found</h3>
          <p className="text-gray-600">
            Try adjusting your search terms or category filter
          </p>
        </div>
      )}
    </div>
  );
};

export default ScreeningGuideList;
