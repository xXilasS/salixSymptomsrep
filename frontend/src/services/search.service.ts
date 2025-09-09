/**
 * ENTERPRISE SEARCH SERVICE - Advanced Search & Filtering
 * Connects to backend advanced search APIs
 * Version 2.0 - Enterprise Integration
 */
import { api } from './api-fetch';
import { SOPSubmission, SOPTemplate } from '../types/sop.types';
import { SOPTemplate as ServiceSOPTemplate } from './sopData.service';

export interface SearchResult {
  id: string;
  type: 'submission' | 'template' | 'user';
  title: string;
  subtitle: string;
  description: string;
  url: string;
  icon: string;
  data: any;
  relevanceScore: number;
}

// Enterprise Search Interfaces
export interface AdvancedSearchParams {
  query?: string;
  status?: string[];
  dateFrom?: string;
  dateTo?: string;
  submittedBy?: string[];
  reviewedBy?: string[];
  location?: string[];
  template?: string[];
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
  includeFormData?: boolean;
}

export interface SearchFacets {
  status: Array<{ _id: string; count: number }>;
  templates: Array<{ _id: { id: string; title: string }; count: number }>;
  locations: Array<{ _id: { id: string; name: string }; count: number }>;
  submitters: Array<{ _id: { id: string; name: string }; count: number }>;
  dateRange: { minDate: string | null; maxDate: string | null };
}

export interface SearchResponse {
  results: any[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
  facets: SearchFacets;
  searchParams: AdvancedSearchParams;
}

class SearchService {

  // Main search function
  async search(query: string, submissions: SOPSubmission[], templates: SOPTemplate[]): Promise<SearchResult[]> {
    if (!query || query.trim().length < 2) {
      return [];
    }

    const normalizedQuery = query.toLowerCase().trim();
    const results: SearchResult[] = [];

    // Search submissions
    const submissionResults = this.searchSubmissions(normalizedQuery, submissions);
    results.push(...submissionResults);

    // Search templates
    const templateResults = this.searchTemplates(normalizedQuery, templates);
    results.push(...templateResults);

    // Search users (mock data for now)
    const userResults = this.searchUsers(normalizedQuery);
    results.push(...userResults);

    // Sort by relevance score (highest first)
    return results.sort((a, b) => b.relevanceScore - a.relevanceScore).slice(0, 10);
  }

  // Search through SOP submissions
  private searchSubmissions(query: string, submissions: SOPSubmission[]): SearchResult[] {
    return submissions
      .map(submission => {
        const relevanceScore = this.calculateSubmissionRelevance(query, submission);

        if (relevanceScore === 0) return null;

        return {
          id: submission._id,
          type: 'submission' as const,
          title: (typeof submission.template === 'object' ? submission.template?.title : null) || 'Unknown Form',
          subtitle: `Document: ${submission.documentNumber}`,
          description: `Status: ${submission.status} • Submitted: ${new Date(submission.submissionDate).toLocaleDateString()}`,
          url: `/submissions?id=${submission._id}`,
          icon: 'fas fa-file-alt',
          data: submission,
          relevanceScore
        };
      })
      .filter(Boolean) as SearchResult[];
  }

  // Search through SOP templates
  private searchTemplates(query: string, templates: SOPTemplate[]): SearchResult[] {
    return templates
      .map(template => {
        const relevanceScore = this.calculateTemplateRelevance(query, template);

        if (relevanceScore === 0) return null;

        return {
          id: template._id || (template as any).id || template.documentNumber,
          type: 'template' as const,
          title: template.title,
          subtitle: `Category: ${template.category}`,
          description: template.description,
          url: `/sop-forms?template=${template._id || (template as any).id || template.documentNumber}`,
          icon: 'fas fa-file-plus',
          data: template,
          relevanceScore
        };
      })
      .filter(Boolean) as SearchResult[];
  }

  // Search through users (mock implementation)
  private searchUsers(query: string): SearchResult[] {
    const mockUsers = [
      { id: '1', name: 'John Doe', role: 'QA Manager', email: 'john@albionmeat.com' },
      { id: '2', name: 'Jane Smith', role: 'Production Lead', email: 'jane@albionmeat.com' },
      { id: '3', name: 'Mike Johnson', role: 'USDA Inspector', email: 'mike@usda.gov' },
      { id: '4', name: 'Sarah Wilson', role: 'Admin', email: 'sarah@albionmeat.com' }
    ];

    return mockUsers
      .map(user => {
        const relevanceScore = this.calculateUserRelevance(query, user);

        if (relevanceScore === 0) return null;

        return {
          id: user.id,
          type: 'user' as const,
          title: user.name,
          subtitle: user.role,
          description: user.email,
          url: `/admin/users?id=${user.id}`,
          icon: 'fas fa-user',
          data: user,
          relevanceScore
        };
      })
      .filter(Boolean) as SearchResult[];
  }

  // Calculate relevance score for submissions
  private calculateSubmissionRelevance(query: string, submission: SOPSubmission): number {
    let score = 0;

    // Check document number (high priority)
    if (submission.documentNumber.toLowerCase().includes(query)) {
      score += 100;
    }

    // Check form title (high priority)
    if (typeof submission.template === 'object' && submission.template?.title?.toLowerCase().includes(query)) {
      score += 80;
    }

    // Check category (medium priority)
    if (typeof submission.template === 'object' && submission.template?.category?.toLowerCase().includes(query)) {
      score += 60;
    }

    // Check status (medium priority)
    if (submission.status.toLowerCase().includes(query)) {
      score += 50;
    }

    // Check submitter name (medium priority)
    if (typeof submission.submittedBy === 'object' && submission.submittedBy?.name?.toLowerCase().includes(query)) {
      score += 40;
    }

    // Check form data (low priority)
    if (submission.formData && JSON.stringify(submission.formData).toLowerCase().includes(query)) {
      score += 20;
    }

    return score;
  }

  // Calculate relevance score for templates
  private calculateTemplateRelevance(query: string, template: SOPTemplate): number {
    let score = 0;

    // Check title (high priority)
    if (template.title.toLowerCase().includes(query)) {
      score += 100;
    }

    // Check category (medium priority)
    if (template.category.toLowerCase().includes(query)) {
      score += 70;
    }

    // Check description (medium priority)
    if (template.description.toLowerCase().includes(query)) {
      score += 50;
    }

    // Check form type (low priority)
    if (template.formType.toLowerCase().includes(query)) {
      score += 30;
    }

    return score;
  }

  // Calculate relevance score for users
  private calculateUserRelevance(query: string, user: any): number {
    let score = 0;

    // Check name (high priority)
    if (user.name.toLowerCase().includes(query)) {
      score += 100;
    }

    // Check role (medium priority)
    if (user.role.toLowerCase().includes(query)) {
      score += 70;
    }

    // Check email (medium priority)
    if (user.email.toLowerCase().includes(query)) {
      score += 50;
    }

    return score;
  }

  // Get search suggestions based on partial query
  getSearchSuggestions(query: string): string[] {
    if (!query || query.length < 2) return [];

    const suggestions = [
      // Common SOP terms
      'temperature log',
      'weight formulation',
      'cooler monitoring',
      'receiving log',
      'heat pack',
      'species verification',

      // Status terms
      'approved',
      'pending',
      'submitted',
      'rejected',
      'requires correction',

      // Categories
      'processing',
      'storage',
      'receiving',
      'temperature control',

      // Document types
      'SOP-001',
      'SOP-002',
      'SOP-003',
      'SOP-004',
      'SOP-005'
    ];

    return suggestions
      .filter(suggestion => suggestion.toLowerCase().includes(query.toLowerCase()))
      .slice(0, 5);
  }

  // Format search result for display
  formatSearchResult(result: SearchResult): string {
    switch (result.type) {
      case 'submission':
        return `${result.title} (${result.subtitle})`;
      case 'template':
        return `${result.title} - ${result.subtitle}`;
      case 'user':
        return `${result.title} (${result.subtitle})`;
      default:
        return result.title;
    }
  }

  // Get icon for search result type
  getResultIcon(type: SearchResult['type']): string {
    switch (type) {
      case 'submission':
        return 'fas fa-file-alt';
      case 'template':
        return 'fas fa-file-plus';
      case 'user':
        return 'fas fa-user';
      default:
        return 'fas fa-search';
    }
  }

  // Get color for search result type
  getResultColor(type: SearchResult['type']): string {
    switch (type) {
      case 'submission':
        return 'text-blue-600';
      case 'template':
        return 'text-green-600';
      case 'user':
        return 'text-purple-600';
      default:
        return 'text-gray-600';
    }
  }
}

// Export singleton instance
export const searchService = new SearchService();
export default searchService;
