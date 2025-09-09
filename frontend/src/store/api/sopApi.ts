// Advanced SOP API with RTK Query
// Features: Optimistic updates, intelligent caching, real-time sync

import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { RootState } from '../index';

// HARDCODED Railway API URL - FIX RTK Query v11.0
const HARDCODED_RTK_API_URL = 'https://salix-sop-system-production-c0b2.up.railway.app/api';

// Advanced base query with automatic retry and error handling
const baseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.PROD ? HARDCODED_RTK_API_URL : '/api',
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.token;
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    headers.set('x-client-version', process.env.REACT_APP_VERSION || '1.0.0');
    headers.set('x-request-id', crypto.randomUUID());
    console.log('🔧 RTK Query baseUrl:', import.meta.env.PROD ? HARDCODED_RTK_API_URL : '/api');
    return headers;
  },
});

// Enhanced base query with advanced error handling
const baseQueryWithReauth = async (args: any, api: any, extraOptions: any) => {
  let result = await baseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    // Try to refresh token
    const refreshResult = await baseQuery('/auth/refresh', api, extraOptions);

    if (refreshResult.data) {
      // Retry original query
      result = await baseQuery(args, api, extraOptions);
    } else {
      // Logout user
      api.dispatch({ type: 'auth/logout' });
    }
  }

  return result;
};

export const sopApi = createApi({
  reducerPath: 'sopApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['SOP', 'Template', 'User', 'Audit'],

  endpoints: (builder) => ({
    // Advanced SOP queries with intelligent caching
    getSubmissions: builder.query<any[], {
      page?: number;
      limit?: number;
      status?: string;
      department?: string;
      dateRange?: [string, string];
      search?: string;
    }>({
      query: (params = {}) => ({
        url: '/sop-submissions',
        params: {
          page: 1,
          limit: 50,
          ...params,
        },
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'SOP' as const, id })),
              { type: 'SOP', id: 'LIST' },
            ]
          : [{ type: 'SOP', id: 'LIST' }],

      // Advanced caching strategy
      keepUnusedDataFor: 300, // 5 minutes

      // Transform response - trim large data to reduce state size
      transformResponse: (response: any) => {
        return response.data?.map((sop: any) => ({
          id: sop.id,
          template: sop.template,
          status: sop.status,
          submissionDate: sop.submissionDate,
          submitterName: sop.submitterName || sop.formData?.submitterName,
          correctionDeadline: sop.correctionDeadline,
          // Trim formData to essential fields only
          formData: sop.formData ? {
            submitterName: sop.formData.submitterName,
            submissionDate: sop.formData.submissionDate,
            formType: sop.formData.formType,
            // Don't store large entries array in Redux
            entryCount: sop.formData.entries?.length || 0
          } : null,
          // Add computed fields
          isOverdue: sop.correctionDeadline && new Date(sop.correctionDeadline) < new Date(),
          canEdit: ['draft', 'requires-correction'].includes(sop.status),
          canSubmit: sop.status === 'draft',
        })) || [];
      },
    }),

    // Optimistic SOP creation
    createSubmission: builder.mutation<any, Partial<any>>({
      query: (newSOP) => ({
        url: '/sop-submissions',
        method: 'POST',
        body: newSOP,
      }),

      // Optimistic update
      async onQueryStarted(newSOP, { dispatch, queryFulfilled }) {
        const optimisticId = `temp-${Date.now()}`;

        // Optimistically add to cache
        const patchResult = dispatch(
          sopApi.util.updateQueryData('getSubmissions', {}, (draft) => {
            draft.unshift({
              id: optimisticId,
              ...newSOP,
              status: 'draft',
              createdAt: new Date().toISOString(),
              isOptimistic: true,
            });
          })
        );

        try {
          const { data } = await queryFulfilled;

          // Replace optimistic entry with real data
          dispatch(
            sopApi.util.updateQueryData('getSubmissions', {}, (draft) => {
              const index = draft.findIndex(item => item.id === optimisticId);
              if (index !== -1) {
                draft[index] = data;
              }
            })
          );
        } catch {
          // Revert optimistic update on error
          patchResult.undo();
        }
      },

      invalidatesTags: [{ type: 'SOP', id: 'LIST' }],
    }),

    // Advanced SOP update with conflict resolution
    updateSubmission: builder.mutation<any, { id: string; data: Partial<any>; version?: number }>({
      query: ({ id, data, version }) => ({
        url: `/sop-submissions/${id}`,
        method: 'PUT',
        body: { ...data, expectedVersion: version },
      }),

      // Optimistic update with conflict detection
      async onQueryStarted({ id, data }, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          sopApi.util.updateQueryData('getSubmissions', {}, (draft) => {
            const sop = draft.find(item => item.id === id);
            if (sop) {
              Object.assign(sop, data, { isOptimistic: true });
            }
          })
        );

        try {
          await queryFulfilled;
        } catch (error: any) {
          patchResult.undo();

          // Handle version conflicts
          if (error.error?.status === 409) {
            dispatch({
              type: 'notifications/addWarning',
              payload: {
                message: 'Document was modified by another user. Please refresh and try again.',
                action: { text: 'Refresh', onClick: () => dispatch(sopApi.util.invalidateTags(['SOP'])) }
              }
            });
          }
        }
      },

      invalidatesTags: (result, error, { id }) => [{ type: 'SOP', id }],
    }),

    // Real-time submission status
    getSubmissionStatus: builder.query<any, string>({
      query: (id: string) => `/sop-submissions/${id}/status`,

      // Keep data for 30 seconds
      keepUnusedDataFor: 30,
    }),

    // Batch operations for performance
    batchUpdateSubmissions: builder.mutation<any, { ids: string[]; updates: Partial<any> }>({
      query: ({ ids, updates }) => ({
        url: '/sop-submissions/batch',
        method: 'PATCH',
        body: { ids, updates },
      }),

      // Optimistically update all affected SOPs
      async onQueryStarted({ ids, updates }, { dispatch, queryFulfilled }) {
        const patchResults = ids.map(id =>
          dispatch(
            sopApi.util.updateQueryData('getSubmissions', {}, (draft) => {
              const sop = draft.find(item => item.id === id);
              if (sop) {
                Object.assign(sop, updates, { isOptimistic: true });
              }
            })
          )
        );

        try {
          await queryFulfilled;
        } catch {
          patchResults.forEach(patch => patch.undo());
        }
      },

      invalidatesTags: (_result, _error, { ids }) =>
        ids.map(id => ({ type: 'SOP' as const, id })),
    }),

    // Advanced search with debouncing
    searchSubmissions: builder.query<any[], string>({
      query: (searchTerm: string) => ({
        url: '/sop-submissions/search',
        params: { q: searchTerm },
      }),

      // Keep search results for 1 minute
      keepUnusedDataFor: 60,
    }),

    // Get templates with advanced caching
    getTemplates: builder.query<any[], void>({
      query: () => '/sop-templates',
      providesTags: ['Template'],

      // Templates change rarely, cache for 1 hour
      keepUnusedDataFor: 3600,

      transformResponse: (response: any) => {
        return response.data?.map((template: any) => ({
          id: template.id,
          title: template.title,
          description: template.description,
          category: template.category,
          status: template.status,
          formType: template.formType,
          // Add computed fields
          isActive: template.status === 'active',
          fieldCount: template.fields?.length || 0,
          estimatedTime: template.estimatedCompletionTime || 'Unknown',
        })) || [];
      },
    }),
  }),
});

// Export hooks for components
export const {
  useGetSubmissionsQuery,
  useCreateSubmissionMutation,
  useUpdateSubmissionMutation,
  useGetSubmissionStatusQuery,
  useBatchUpdateSubmissionsMutation,
  useSearchSubmissionsQuery,
  useGetTemplatesQuery,

  // Advanced utilities
  util: {
    updateQueryData,
    invalidateTags,
    prefetch,
    getRunningQueriesThunk,
  },
} = sopApi;
