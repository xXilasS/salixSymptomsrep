// Centralized API Client
// Eliminates duplicate API call patterns and provides consistent error handling

interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  body?: any;
  headers?: Record<string, string>;
  requireAuth?: boolean;
}

class ApiClient {
  private baseUrl: string;
  private defaultHeaders: Record<string, string>;

  constructor(baseUrl: string = '/api') {
    this.baseUrl = baseUrl;
    this.defaultHeaders = {
      'Content-Type': 'application/json',
    };
  }

  /**
   * Get authentication token from localStorage
   */
  private getAuthToken(): string | null {
    return localStorage.getItem('token');
  }

  /**
   * Build headers with authentication if required
   */
  private buildHeaders(options: ApiRequestOptions): Record<string, string> {
    const headers = { ...this.defaultHeaders, ...options.headers };

    if (options.requireAuth !== false) {
      const token = this.getAuthToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    return headers;
  }

  /**
   * Generic API request method
   */
  async request<T = any>(
    endpoint: string,
    options: ApiRequestOptions = {}
  ): Promise<ApiResponse<T>> {
    try {
      const url = `${this.baseUrl}${endpoint}`;
      const headers = this.buildHeaders(options);

      const fetchOptions: RequestInit = {
        method: options.method || 'GET',
        headers,
      };

      if (options.body && options.method !== 'GET') {
        fetchOptions.body = JSON.stringify(options.body);
      }

      const response = await fetch(url, fetchOptions);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      return data;
    } catch (error) {
      console.error(`API Error [${options.method || 'GET'} ${endpoint}]:`, error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  // Convenience methods for common HTTP verbs
  async get<T = any>(endpoint: string, options: Omit<ApiRequestOptions, 'method'> = {}): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...options, method: 'GET' });
  }

  async post<T = any>(endpoint: string, body?: any, options: Omit<ApiRequestOptions, 'method' | 'body'> = {}): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...options, method: 'POST', body });
  }

  async put<T = any>(endpoint: string, body?: any, options: Omit<ApiRequestOptions, 'method' | 'body'> = {}): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...options, method: 'PUT', body });
  }

  async delete<T = any>(endpoint: string, options: Omit<ApiRequestOptions, 'method'> = {}): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' });
  }

  async patch<T = any>(endpoint: string, body?: any, options: Omit<ApiRequestOptions, 'method' | 'body'> = {}): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...options, method: 'PATCH', body });
  }
}

// Specialized API methods for common SOP operations
export class SOPApiClient extends ApiClient {

  // Dashboard APIs
  async getDashboardStats() {
    return this.get('/dashboard/stats');
  }

  async getRecentSubmissions() {
    return this.get('/dashboard/recent-submissions');
  }

  // SOP Submissions APIs
  async getSubmissions(params?: Record<string, any>) {
    const queryString = params ? `?${new URLSearchParams(params).toString()}` : '';
    return this.get(`/sop-submissions${queryString}`);
  }

  async getSubmission(id: string) {
    return this.get(`/sop-submissions/${id}`);
  }

  async createSubmission(data: any) {
    return this.post('/sop-submissions', data);
  }

  async updateSubmission(id: string, data: any) {
    return this.put(`/sop-submissions/${id}`, data);
  }

  async submitSubmission(id: string) {
    return this.put(`/sop-submissions/${id}/submit`);
  }

  async approveSubmission(id: string, comments?: string) {
    return this.post(`/sop-submissions/${id}/approve`, { comments });
  }

  async rejectSubmission(id: string, rejectionReason: string, correctionDeadline?: string) {
    return this.post(`/sop-submissions/${id}/reject`, { rejectionReason, correctionDeadline });
  }

  async resubmitSubmission(id: string, data: any, correctionNotes: string) {
    return this.post(`/sop-submissions/${id}/resubmit`, { ...data, correctionNotes });
  }

  async getAuditTrail(id: string) {
    return this.get(`/sop-submissions/${id}/audit-trail`);
  }

  // SOP Templates APIs
  async getTemplates() {
    return this.get('/sop-templates');
  }

  async getTemplate(id: string) {
    return this.get(`/sop-templates/${id}`);
  }

  // Reports APIs
  async getDailyReport(date?: string) {
    const params = date ? `?date=${date}` : '';
    return this.get(`/reports/daily${params}`);
  }

  async getWeeklyReport(week?: number, year?: number) {
    const params = new URLSearchParams();
    if (week) params.append('week', week.toString());
    if (year) params.append('year', year.toString());
    const queryString = params.toString() ? `?${params.toString()}` : '';
    return this.get(`/reports/weekly${queryString}`);
  }

  async getMonthlyReport(month?: number, year?: number) {
    const params = new URLSearchParams();
    if (month) params.append('month', month.toString());
    if (year) params.append('year', year.toString());
    const queryString = params.toString() ? `?${params.toString()}` : '';
    return this.get(`/reports/monthly${queryString}`);
  }

  async getQuarterlyReport(quarter?: number, year?: number) {
    const params = new URLSearchParams();
    if (quarter) params.append('quarter', quarter.toString());
    if (year) params.append('year', year.toString());
    const queryString = params.toString() ? `?${params.toString()}` : '';
    return this.get(`/reports/quarterly${queryString}`);
  }

  async getYearlyReport(year?: number) {
    const params = year ? `?year=${year}` : '';
    return this.get(`/reports/yearly${params}`);
  }

  // Authentication APIs
  async login(email: string, password: string) {
    return this.post('/auth/login', { email, password }, { requireAuth: false });
  }

  async logout() {
    return this.post('/auth/logout');
  }

  async getCurrentUser() {
    return this.get('/auth/me');
  }

  // User Management APIs
  async getUsers() {
    return this.get('/users');
  }

  async getUser(id: string) {
    return this.get(`/users/${id}`);
  }

  async updateUser(id: string, data: any) {
    return this.put(`/users/${id}`, data);
  }
}

// Create singleton instance
export const apiClient = new SOPApiClient();

// Export default instance for convenience
export default apiClient;
