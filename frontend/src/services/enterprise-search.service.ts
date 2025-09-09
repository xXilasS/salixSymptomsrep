/**
 * ENTERPRISE SEARCH SERVICE
 * Advanced search capabilities connecting to backend APIs
 * Version 1.0 - Full Enterprise Integration
 */
import { api } from './api-fetch';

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

export interface QuickSearchResult {
  _id: string;
  documentNumber: string;
  status: string;
  template: { title: string };
  submittedBy: { name: string };
  submissionDate: string;
}

class EnterpriseSearchService {
  
  /**
   * Advanced search with filters and facets
   */
  async advancedSearch(params: AdvancedSearchParams): Promise<SearchResponse> {
    try {
      console.log('🔍 Advanced search with params:', params);
      
      const response = await api.get<SearchResponse>('/search', params);
      
      console.log('✅ Advanced search results:', response);
      return response;
    } catch (error) {
      console.error('❌ Advanced search error:', error);
      throw error;
    }
  }

  /**
   * Quick search for autocomplete
   */
  async quickSearch(query: string, limit: number = 10): Promise<QuickSearchResult[]> {
    try {
      if (!query || query.length < 2) {
        return [];
      }

      console.log('🔍 Quick search:', query);
      
      const response = await api.get<{ data: QuickSearchResult[] }>('/search/quick', {
        q: query,
        limit
      });
      
      console.log('✅ Quick search results:', response.data);
      return response.data || [];
    } catch (error) {
      console.error('❌ Quick search error:', error);
      return [];
    }
  }

  /**
   * Get search suggestions
   */
  async getSearchSuggestions(): Promise<string[]> {
    try {
      const response = await api.get<{ data: string[] }>('/search/suggestions');
      return response.data || [];
    } catch (error) {
      console.error('❌ Search suggestions error:', error);
      return [
        'approved',
        'pending',
        'rejected',
        'HACCP',
        'temperature',
        'cleaning',
        'inspection'
      ];
    }
  }

  /**
   * Save search query
   */
  async saveSearch(searchParams: AdvancedSearchParams, name: string): Promise<any> {
    try {
      const response = await api.post('/search/save', {
        searchParams,
        name
      });
      
      console.log('💾 Search saved:', response);
      return response;
    } catch (error) {
      console.error('❌ Save search error:', error);
      throw error;
    }
  }

  /**
   * Get saved searches
   */
  async getSavedSearches(): Promise<any[]> {
    try {
      const response = await api.get<{ data: any[] }>('/search/saved');
      return response.data || [];
    } catch (error) {
      console.error('❌ Get saved searches error:', error);
      return [];
    }
  }

  /**
   * Export search results
   */
  async exportSearchResults(params: AdvancedSearchParams, format: 'csv' | 'excel' | 'pdf' = 'csv'): Promise<Blob> {
    try {
      console.log('📊 Exporting search results:', params, format);
      
      const response = await fetch('/api/search/export', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ ...params, format })
      });

      if (!response.ok) {
        throw new Error('Export failed');
      }

      return response.blob();
    } catch (error) {
      console.error('❌ Export error:', error);
      throw error;
    }
  }

  /**
   * Build search query string for URL
   */
  buildSearchQuery(params: AdvancedSearchParams): string {
    const searchParams = new URLSearchParams();
    
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        if (Array.isArray(value)) {
          value.forEach(v => searchParams.append(key, v));
        } else {
          searchParams.append(key, String(value));
        }
      }
    });
    
    return searchParams.toString();
  }

  /**
   * Parse search query from URL
   */
  parseSearchQuery(queryString: string): AdvancedSearchParams {
    const params = new URLSearchParams(queryString);
    const result: AdvancedSearchParams = {};
    
    // Handle array parameters
    const arrayParams = ['status', 'submittedBy', 'reviewedBy', 'location', 'template'];
    
    for (const [key, value] of params.entries()) {
      if (arrayParams.includes(key)) {
        if (!result[key as keyof AdvancedSearchParams]) {
          (result as any)[key] = [];
        }
        (result as any)[key].push(value);
      } else {
        (result as any)[key] = value;
      }
    }
    
    return result;
  }

  /**
   * Format search results for display
   */
  formatSearchResult(result: any): string {
    return `${result.template?.title || 'Unknown'} - ${result.documentNumber} (${result.status})`;
  }

  /**
   * Get search result icon based on status
   */
  getResultIcon(status: string): string {
    switch (status) {
      case 'approved':
        return 'fas fa-check-circle text-green-600';
      case 'pending':
      case 'submitted':
        return 'fas fa-clock text-yellow-600';
      case 'rejected':
        return 'fas fa-times-circle text-red-600';
      case 'draft':
        return 'fas fa-edit text-gray-600';
      default:
        return 'fas fa-file-alt text-blue-600';
    }
  }

  /**
   * Get search result color based on status
   */
  getResultColor(status: string): string {
    switch (status) {
      case 'approved':
        return 'text-green-600 bg-green-50';
      case 'pending':
      case 'submitted':
        return 'text-yellow-600 bg-yellow-50';
      case 'rejected':
        return 'text-red-600 bg-red-50';
      case 'draft':
        return 'text-gray-600 bg-gray-50';
      default:
        return 'text-blue-600 bg-blue-50';
    }
  }
}

// Export singleton instance
export const enterpriseSearchService = new EnterpriseSearchService();
export default enterpriseSearchService;
