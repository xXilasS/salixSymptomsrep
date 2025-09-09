import axios from 'axios';
import type { AxiosRequestConfig, AxiosResponse } from 'axios';

// BULLETPROOF API CONFIGURATION v17.0 - Vite Proxy Compatible
const isDev = import.meta.env.DEV;
const apiUrl = import.meta.env.VITE_API_URL || (isDev ? '/api' : '/api');

console.log('� DEV mode?', import.meta.env.DEV);
console.log('🔧 Raw VITE_API_URL:', import.meta.env.VITE_API_URL);
console.log('🚀 Using API baseURL:', apiUrl);
console.log('🚀 Salix SOP API Configuration - Version 17.0 - VITE PROXY COMPATIBLE');
console.log('🔍 Local dev: localhost:8080/api, Production: Railway URL');
console.log('🕐 Build timestamp:', '2025-05-27T04:00:00Z');

const api = axios.create({
  baseURL: apiUrl,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true // Important for CORS with credentials
});

// Request interceptor for debugging and auth token
api.interceptors.request.use(
  (config) => {
    

    // Add auth token
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling and token expiration
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    

    // Handle token expiration
    if (error.response && error.response.status === 401) {
      // Clear local storage on any 401 error
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      // Redirect to login page
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

// Generic GET request
export const get = async <T>(url: string, params?: any, config?: AxiosRequestConfig): Promise<T> => {
  const response: AxiosResponse<T> = await api.get(url, { params, ...config });
  return response.data;
};

// Generic POST request
export const post = async <T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> => {
  

  try {
    const response: AxiosResponse<T> = await api.post(url, data, config);
    return response.data;
  } catch (error: any) {
    throw error;
  }
};

// Generic PUT request
export const put = async <T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> => {
  const response: AxiosResponse<T> = await api.put(url, data, config);
  return response.data;
};

// Generic DELETE request
export const del = async <T>(url: string, config?: AxiosRequestConfig): Promise<T> => {
  const response: AxiosResponse<T> = await api.delete(url, config);
  return response.data;
};

// File upload POST request
export const uploadFile = async <T>(url: string, file: File, fieldName: string = 'file', data?: any, config?: AxiosRequestConfig): Promise<T> => {
  const formData = new FormData();
  formData.append(fieldName, file);

  // Add additional data if provided
  if (data) {
    Object.keys(data).forEach(key => {
      formData.append(key, data[key]);
    });
  }

  const response: AxiosResponse<T> = await api.post(url, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    ...config,
  });

  return response.data;
};

export default api;
