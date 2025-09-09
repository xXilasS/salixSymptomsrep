import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../utils/apiClient';
import { showErrorAlert } from '../utils/alertUtils';

interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

interface UseApiOptions {
  immediate?: boolean;
  onSuccess?: (data: any) => void;
  onError?: (error: string) => void;
  showErrorAlert?: boolean;
}

/**
 * Custom hook for API calls
 * Eliminates repetitive API call patterns and provides consistent state management
 */
export function useApi<T = any>(
  apiCall: () => Promise<any>,
  options: UseApiOptions = {}
) {
  const {
    immediate = true,
    onSuccess,
    onError,
    showErrorAlert: showAlert = true
  } = options;

  const [state, setState] = useState<UseApiState<T>>({
    data: null,
    loading: immediate,
    error: null
  });

  const execute = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const response = await apiCall();
      
      if (response.success) {
        setState({
          data: response.data,
          loading: false,
          error: null
        });
        
        if (onSuccess) {
          onSuccess(response.data);
        }
      } else {
        const errorMessage = response.error || response.message || 'An error occurred';
        setState({
          data: null,
          loading: false,
          error: errorMessage
        });
        
        if (showAlert) {
          showErrorAlert('API Error', errorMessage);
        }
        
        if (onError) {
          onError(errorMessage);
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Network error occurred';
      setState({
        data: null,
        loading: false,
        error: errorMessage
      });
      
      if (showAlert) {
        showErrorAlert('Network Error', errorMessage);
      }
      
      if (onError) {
        onError(errorMessage);
      }
    }
  }, [apiCall, onSuccess, onError, showAlert]);

  useEffect(() => {
    if (immediate) {
      execute();
    }
  }, [execute, immediate]);

  const refetch = useCallback(() => {
    execute();
  }, [execute]);

  return {
    ...state,
    execute,
    refetch
  };
}

/**
 * Hook for dashboard statistics
 */
export function useDashboardStats() {
  return useApi(() => apiClient.getDashboardStats());
}

/**
 * Hook for SOP submissions
 */
export function useSubmissions(params?: Record<string, any>) {
  return useApi(() => apiClient.getSubmissions(params));
}

/**
 * Hook for single SOP submission
 */
export function useSubmission(id: string, immediate: boolean = true) {
  return useApi(() => apiClient.getSubmission(id), { immediate });
}

/**
 * Hook for SOP templates
 */
export function useTemplates() {
  return useApi(() => apiClient.getTemplates());
}

/**
 * Hook for reports
 */
export function useReport(
  type: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly',
  params?: Record<string, any>
) {
  const getReportData = useCallback(() => {
    switch (type) {
      case 'daily':
        return apiClient.getDailyReport(params?.date);
      case 'weekly':
        return apiClient.getWeeklyReport(params?.week, params?.year);
      case 'monthly':
        return apiClient.getMonthlyReport(params?.month, params?.year);
      case 'quarterly':
        return apiClient.getQuarterlyReport(params?.quarter, params?.year);
      case 'yearly':
        return apiClient.getYearlyReport(params?.year);
      default:
        throw new Error(`Unknown report type: ${type}`);
    }
  }, [type, params]);

  return useApi(getReportData, { immediate: false });
}

/**
 * Hook for mutations (POST, PUT, DELETE operations)
 */
export function useMutation<T = any>(
  mutationFn: (...args: any[]) => Promise<any>,
  options: UseApiOptions = {}
) {
  const [state, setState] = useState<UseApiState<T>>({
    data: null,
    loading: false,
    error: null
  });

  const mutate = useCallback(async (...args: any[]) => {
    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const response = await mutationFn(...args);
      
      if (response.success) {
        setState({
          data: response.data,
          loading: false,
          error: null
        });
        
        if (options.onSuccess) {
          options.onSuccess(response.data);
        }
        
        return response.data;
      } else {
        const errorMessage = response.error || response.message || 'An error occurred';
        setState({
          data: null,
          loading: false,
          error: errorMessage
        });
        
        if (options.showErrorAlert !== false) {
          showErrorAlert('Operation Failed', errorMessage);
        }
        
        if (options.onError) {
          options.onError(errorMessage);
        }
        
        throw new Error(errorMessage);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Network error occurred';
      setState({
        data: null,
        loading: false,
        error: errorMessage
      });
      
      if (options.showErrorAlert !== false) {
        showErrorAlert('Network Error', errorMessage);
      }
      
      if (options.onError) {
        options.onError(errorMessage);
      }
      
      throw error;
    }
  }, [mutationFn, options]);

  return {
    ...state,
    mutate
  };
}

/**
 * Specific mutation hooks for common operations
 */
export function useCreateSubmission() {
  return useMutation((data: any) => apiClient.createSubmission(data));
}

export function useUpdateSubmission() {
  return useMutation((id: string, data: any) => apiClient.updateSubmission(id, data));
}

export function useSubmitSubmission() {
  return useMutation((id: string) => apiClient.submitSubmission(id));
}

export function useApproveSubmission() {
  return useMutation((id: string, comments?: string) => 
    apiClient.approveSubmission(id, comments)
  );
}

export function useRejectSubmission() {
  return useMutation((id: string, reason: string, deadline?: string) => 
    apiClient.rejectSubmission(id, reason, deadline)
  );
}

export function useResubmitSubmission() {
  return useMutation((id: string, data: any, notes: string) => 
    apiClient.resubmitSubmission(id, data, notes)
  );
}

export default useApi;
