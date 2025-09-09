/**
 * ENTERPRISE-GRADE FETCH API SERVICE
 * Simple, reliable, no axios complexity
 * Version 2.0 - Clean Fetch Implementation
 */

// Environment-aware API configuration
const isDev = import.meta.env.DEV;
const apiUrl = import.meta.env.VITE_API_URL || (isDev ? 'http://localhost:3000/api' : '/api');

console.log('🔧 DEV mode?', isDev);
console.log('🔧 Raw VITE_API_URL:', import.meta.env.VITE_API_URL);
console.log('🚀 Using API baseURL:', apiUrl);
console.log('🚀 Salix SOP API Configuration - Version 2.1 - PRODUCTION READY');
console.log('🔍 Local dev: localhost:3000/api, Production: Railway URL');
console.log('🕐 Build timestamp:', new Date().toISOString());

/**
 * API Error class for better error handling
 */
class APIError extends Error {
  status: number;
  statusText: string;
  data?: any;
  
  constructor(status: number, statusText: string, data?: any) {
    super(`API Error: ${status} ${statusText}`);
    this.name = 'APIError';
    this.status = status;
    this.statusText = statusText;
    this.data = data;
  }
}

/**
 * Get authentication headers
 */
const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` })
  };
};

/**
 * Handle API response
 */
const handleResponse = async (response: Response) => {
  console.log(`📡 Response: ${response.status} ${response.statusText}`);
  
  if (!response.ok) {
    let errorData;
    try {
      errorData = await response.json();
    } catch {
      errorData = { message: response.statusText };
    }

    // Handle token expiration
    if (response.status === 401) {
      console.warn('🔐 Authentication failed - redirecting to login');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }

    throw new APIError(response.status, response.statusText, errorData);
  }

  return response.json();
};

/**
 * Mock data for specific endpoints
 */
const mockResponses: Record<string, any> = {
  
  // AI Analytics endpoints
  '/ai-analytics/compliance-trends': {
    data: {
      averageComplianceScore: 87.5,
      complianceTrend: 'improving',
      commonRiskFactors: [
        {
          factor: 'Incomplete temperature logs',
          count: 12,
          percentage: 24
        },
        {
          factor: 'Missing supervisor signature',
          count: 8,
          percentage: 16
        },
        {
          factor: 'Incorrect date format',
          count: 5,
          percentage: 10
        }
      ],
      anomalyRate: 3.2,
      submissionsAnalyzed: 50
    }
  },
  
  // SOP submissions that need correction
  '/sop-submissions/needs-correction': {
    data: [
      {
        _id: 'rev-001',
        documentNumber: 'SOP-001-REV1',
        template: {
          _id: '68328a895bffc90d17ff3356',
          title: 'Species Verification Form',
          documentNumber: 'SOP-001',
          category: 'Processing'
        },
        status: 'requires-correction',
        submissionDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        completionDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        submittedBy: {
          _id: 'current-user',
          name: 'Current User',
          email: 'user@example.com'
        },
        reviewedBy: {
          name: 'QA Manager',
          email: 'qa@example.com'
        },
        reviewDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        reviewComments: 'Please correct the species identification section and resubmit.',
        correctionDeadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        formData: {},
        version: 1
      }
    ]
  }
};

/**
 * Check if we should return mock data for this endpoint
 */
const shouldMock = (endpoint: string): boolean => {
  // Extract the base endpoint without query parameters
  const baseEndpoint = endpoint.split('?')[0];

  // Check if this is one of our mock endpoints - reduced list
  const mockEndpoints = [
    '/ai-analytics/compliance-trends',
    '/sop-submissions/needs-correction'
  ];

  return mockEndpoints.some(mockEndpoint =>
    baseEndpoint === mockEndpoint ||
    baseEndpoint.startsWith(mockEndpoint + '/')
  );
};

/**
 * Get mock response for an endpoint
 */
const getMockResponse = (endpoint: string): any => {
  // Extract the base endpoint without query parameters
  const baseEndpoint = endpoint.split('?')[0];
  
  // Find the exact match first
  if (mockResponses[baseEndpoint]) {
    if (process.env.NODE_ENV === 'development') {
      console.log(`🔄 Using mock data for ${baseEndpoint}`);
    }
    return mockResponses[baseEndpoint];
  }

  // If no exact match, find a parent endpoint
  for (const mockEndpoint of Object.keys(mockResponses)) {
    if (baseEndpoint.startsWith(mockEndpoint + '/')) {
      if (process.env.NODE_ENV === 'development') {
        console.log(`🔄 Using parent mock data for ${baseEndpoint} from ${mockEndpoint}`);
      }
      return mockResponses[mockEndpoint];
    }
  }
  
  // Default mock response
  return { data: [] };
};

/**
 * Core request function
 */
const request = async (endpoint: string, options: RequestInit = {}) => {
  const url = `${apiUrl}${endpoint}`;
  
  // Only use mock data in development mode, not in production
  if (isDev && shouldMock(endpoint) && options.method === 'GET') {
    return getMockResponse(endpoint);
  }
  
  const config: RequestInit = {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...options.headers
    }
  };

  try {
    const response = await fetch(url, config);
    return handleResponse(response);
  } catch (error) {
    if (error instanceof APIError) {
      // Only use mock data in development mode, not in production
      if (isDev && error.status === 404 && shouldMock(endpoint)) {
        return getMockResponse(endpoint);
      }
      throw error;
    }
    // Only use mock data in development mode, not in production
    if (isDev && shouldMock(endpoint)) {
      return getMockResponse(endpoint);
    }
    
    throw new Error('Network error occurred');
  }
};

/**
 * HTTP Methods - Simple and Reliable
 */
export const get = async <T = any>(url: string, params?: Record<string, any>): Promise<T> => {
  let endpoint = url;
  
  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    });
    endpoint = `${url}?${searchParams.toString()}`;
  }
  
  return request(endpoint, { method: 'GET' });
};

export const post = async <T = any>(url: string, data?: any): Promise<T> => {
  return request(url, {
    method: 'POST',
    body: data ? JSON.stringify(data) : undefined
  });
};

export const put = async <T = any>(url: string, data?: any): Promise<T> => {
  return request(url, {
    method: 'PUT',
    body: data ? JSON.stringify(data) : undefined
  });
};

export const del = async <T = any>(url: string): Promise<T> => {
  return request(url, { method: 'DELETE' });
};

/**
 * File upload with FormData
 */
export const uploadFile = async <T = any>(
  url: string, 
  file: File, 
  fieldName: string = 'file', 
  additionalData?: Record<string, any>
): Promise<T> => {
  const formData = new FormData();
  formData.append(fieldName, file);

  if (additionalData) {
    Object.entries(additionalData).forEach(([key, value]) => {
      formData.append(key, String(value));
    });
  }

  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return request(url, {
    method: 'POST',
    body: formData,
    headers
  });
};

/**
 * API object for backward compatibility
 */
export const api = {
  get,
  post,
  put,
  delete: del,
  uploadFile
};

export default api;
