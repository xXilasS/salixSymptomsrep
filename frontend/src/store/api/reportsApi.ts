// Advanced Reports API with RTK Query
// Features: Intelligent caching, background refresh, report scheduling

import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { RootState } from '../index';

// Enhanced base query for reports
const baseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.PROD ? '/api/reports' : '/api/reports',
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.token;
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    headers.set('x-report-client', 'advanced-webapp');
    return headers;
  },
});

export const reportsApi = createApi({
  reducerPath: 'reportsApi',
  baseQuery,
  tagTypes: ['Report', 'ReportTemplate', 'Schedule'],

  endpoints: (builder) => ({
    // Advanced report generation with caching
    getDailyReport: builder.query<any, string>({
      query: (date) => ({
        url: '/daily',
        params: { date },
      }),
      providesTags: (result, error, date) => [
        { type: 'Report', id: `daily-${date}` },
        { type: 'Report', id: 'LIST' },
      ],
      // Cache daily reports for 1 hour
      keepUnusedDataFor: 3600,

      // Transform response to add computed fields
      transformResponse: (response: any) => ({
        ...response.data,
        generatedAt: new Date().toISOString(),
        cacheKey: `daily-${response.data?.reportInfo?.date}`,
        isStale: false,
      }),
    }),

    getWeeklyReport: builder.query<any, { week: number; year: number }>({
      query: ({ week, year }) => ({
        url: '/weekly',
        params: { week, year },
      }),
      providesTags: (result, error, { week, year }) => [
        { type: 'Report', id: `weekly-${year}-${week}` },
        { type: 'Report', id: 'LIST' },
      ],
      keepUnusedDataFor: 7200, // 2 hours

      transformResponse: (response: any) => ({
        ...response.data,
        generatedAt: new Date().toISOString(),
        cacheKey: `weekly-${response.data?.reportInfo?.year}-${response.data?.reportInfo?.week}`,
        isStale: false,
      }),
    }),

    getMonthlyReport: builder.query<any, { month: number; year: number }>({
      query: ({ month, year }) => ({
        url: '/monthly',
        params: { month, year },
      }),
      providesTags: (result, error, { month, year }) => [
        { type: 'Report', id: `monthly-${year}-${month}` },
        { type: 'Report', id: 'LIST' },
      ],
      keepUnusedDataFor: 14400, // 4 hours

      transformResponse: (response: any) => ({
        ...response.data,
        generatedAt: new Date().toISOString(),
        cacheKey: `monthly-${response.data?.reportInfo?.year}-${response.data?.reportInfo?.month}`,
        isStale: false,
      }),
    }),

    getQuarterlyReport: builder.query<any, { quarter: number; year: number }>({
      query: ({ quarter, year }) => ({
        url: '/quarterly',
        params: { quarter, year },
      }),
      providesTags: (result, error, { quarter, year }) => [
        { type: 'Report', id: `quarterly-${year}-${quarter}` },
        { type: 'Report', id: 'LIST' },
      ],
      keepUnusedDataFor: 28800, // 8 hours

      transformResponse: (response: any) => ({
        ...response.data,
        generatedAt: new Date().toISOString(),
        cacheKey: `quarterly-${response.data?.reportInfo?.year}-${response.data?.reportInfo?.quarter}`,
        isStale: false,
      }),
    }),

    getYearlyReport: builder.query<any, number>({
      query: (year) => ({
        url: '/yearly',
        params: { year },
      }),
      providesTags: (result, error, year) => [
        { type: 'Report', id: `yearly-${year}` },
        { type: 'Report', id: 'LIST' },
      ],
      keepUnusedDataFor: 86400, // 24 hours

      transformResponse: (response: any) => ({
        ...response.data,
        generatedAt: new Date().toISOString(),
        cacheKey: `yearly-${response.data?.reportInfo?.year}`,
        isStale: false,
      }),
    }),

    // Advanced custom report generation
    generateCustomReport: builder.mutation<any, {
      type: string;
      parameters: Record<string, any>;
      format?: 'json' | 'pdf' | 'excel';
      schedule?: {
        frequency: 'once' | 'daily' | 'weekly' | 'monthly';
        startDate: string;
        endDate?: string;
        recipients: string[];
      };
    }>({
      query: (reportConfig) => ({
        url: '/custom',
        method: 'POST',
        body: reportConfig,
      }),

      // Optimistically add to report list
      async onQueryStarted(reportConfig, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;

          // If scheduled, add to schedules
          if (reportConfig.schedule) {
            dispatch(
              reportsApi.util.updateQueryData('getReportSchedules', undefined, (draft) => {
                draft.push({
                  id: data.scheduleId,
                  type: reportConfig.type,
                  parameters: reportConfig.parameters,
                  schedule: reportConfig.schedule,
                  status: 'active',
                  createdAt: new Date().toISOString(),
                });
              })
            );
          }
        } catch (error) {
          console.error('Custom report generation failed:', error);
        }
      },

      invalidatesTags: [{ type: 'Report', id: 'LIST' }],
    }),

    // Report templates management
    getReportTemplates: builder.query<any[], void>({
      query: () => '/templates',
      providesTags: ['ReportTemplate'],
      keepUnusedDataFor: 3600,

      transformResponse: (response: any) => {
        return response.data?.map((template: any) => ({
          ...template,
          isCustomizable: template.parameters?.length > 0,
          estimatedTime: template.complexity === 'high' ? '5-10 minutes' :
                        template.complexity === 'medium' ? '2-5 minutes' : '< 2 minutes',
        })) || [];
      },
    }),

    createReportTemplate: builder.mutation<any, {
      name: string;
      description: string;
      type: string;
      parameters: any[];
      query: string;
      visualization?: any;
    }>({
      query: (template) => ({
        url: '/templates',
        method: 'POST',
        body: template,
      }),
      invalidatesTags: ['ReportTemplate'],
    }),

    // Report scheduling
    getReportSchedules: builder.query<any[], void>({
      query: () => '/schedules',
      providesTags: ['Schedule'],
      keepUnusedDataFor: 1800, // 30 minutes

      transformResponse: (response: any) => {
        return response.data?.map((schedule: any) => ({
          ...schedule,
          nextRun: schedule.nextRunAt ? new Date(schedule.nextRunAt) : null,
          isActive: schedule.status === 'active',
          canModify: schedule.createdBy === 'current-user', // Would be dynamic
        })) || [];
      },
    }),

    updateReportSchedule: builder.mutation<any, {
      id: string;
      updates: Partial<any>;
    }>({
      query: ({ id, updates }) => ({
        url: `/schedules/${id}`,
        method: 'PATCH',
        body: updates,
      }),

      // Optimistic update
      async onQueryStarted({ id, updates }, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          reportsApi.util.updateQueryData('getReportSchedules', undefined, (draft) => {
            const schedule = draft.find(s => s.id === id);
            if (schedule) {
              Object.assign(schedule, updates);
            }
          })
        );

        try {
          await queryFulfilled;
        } catch {
          patchResult.undo();
        }
      },

      invalidatesTags: (result, error, { id }) => [{ type: 'Schedule', id }],
    }),

    deleteReportSchedule: builder.mutation<void, string>({
      query: (id) => ({
        url: `/schedules/${id}`,
        method: 'DELETE',
      }),

      // Optimistic removal
      async onQueryStarted(id, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          reportsApi.util.updateQueryData('getReportSchedules', undefined, (draft) => {
            return draft.filter(schedule => schedule.id !== id);
          })
        );

        try {
          await queryFulfilled;
        } catch {
          patchResult.undo();
        }
      },

      invalidatesTags: (result, error, id) => [{ type: 'Schedule', id }],
    }),

    // Report history and analytics
    getReportHistory: builder.query<any[], {
      limit?: number;
      offset?: number;
      type?: string;
      dateRange?: [string, string];
    }>({
      query: (params = {}) => ({
        url: '/history',
        params: {
          limit: 50,
          offset: 0,
          ...params,
        },
      }),
      providesTags: ['Report'],
      keepUnusedDataFor: 1800,

      // Merge pages for infinite scroll
      serializeQueryArgs: ({ queryArgs }) => {
        const { limit, offset, ...rest } = queryArgs;
        return rest;
      },
      merge: (currentCache, newItems, { arg }) => {
        if (arg.offset === 0) {
          return newItems;
        }
        return [...currentCache, ...newItems];
      },
      forceRefetch({ currentArg, previousArg }) {
        return currentArg?.offset !== previousArg?.offset;
      },
    }),

    // Export report data
    exportReport: builder.mutation<Blob, {
      reportId: string;
      format: 'pdf' | 'excel' | 'csv';
      options?: {
        includeCharts: boolean;
        includeRawData: boolean;
        watermark?: string;
      };
    }>({
      query: ({ reportId, format, options }) => ({
        url: `/export/${reportId}`,
        method: 'POST',
        body: { format, options },
        responseHandler: (response) => response.blob(),
      }),

      // Handle file download
      async onQueryStarted({ reportId, format }, { queryFulfilled }) {
        try {
          const { data: blob } = await queryFulfilled;

          // Create download link
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `report-${reportId}.${format}`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);
        } catch (error) {
          console.error('Export failed:', error);
        }
      },
    }),

    // Real-time report status
    getReportStatus: builder.query<any, string>({
      query: (reportId: string) => `/status/${reportId}`,

      // Keep data for 30 seconds
      keepUnusedDataFor: 30,
    }),
  }),
});

// Export hooks
export const {
  useGetDailyReportQuery,
  useGetWeeklyReportQuery,
  useGetMonthlyReportQuery,
  useGetQuarterlyReportQuery,
  useGetYearlyReportQuery,
  useGenerateCustomReportMutation,
  useGetReportTemplatesQuery,
  useCreateReportTemplateMutation,
  useGetReportSchedulesQuery,
  useUpdateReportScheduleMutation,
  useDeleteReportScheduleMutation,
  useGetReportHistoryQuery,
  useExportReportMutation,
  useGetReportStatusQuery,

  // Utilities
  util: {
    updateQueryData: updateReportQueryData,
    invalidateTags: invalidateReportTags,
    prefetch: prefetchReport,
  },
} = reportsApi;
