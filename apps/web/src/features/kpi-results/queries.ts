'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { SubmitKpiResultsInput } from './types';

function myCurrentWeekFormKey(tenantId: string) {
  return ['kpi-results-my-current-week', tenantId] as const;
}

function mySubmissionsKey(tenantId: string) {
  return ['kpi-results-mine', tenantId] as const;
}

function submissionsListKey(tenantId: string, organizationUnitId?: string, weekStart?: string) {
  return ['kpi-results', tenantId, organizationUnitId ?? null, weekStart ?? null] as const;
}

function submissionCommentsKey(tenantId: string, id: string) {
  return ['kpi-result-comments', tenantId, id] as const;
}

function dashboardKey(tenantId: string, organizationUnitId?: string, weeks?: number) {
  return ['kpi-results-dashboard', tenantId, organizationUnitId ?? null, weeks ?? null] as const;
}

export function useMyKpiCurrentWeekForm(tenantId: string) {
  return useQuery({
    queryKey: myCurrentWeekFormKey(tenantId),
    queryFn: async () => {
      const { data, error } = await apiClient.GET('/api/tenants/{tenantId}/kpi-results/me/current-week', {
        params: { path: { tenantId } },
      });
      if (error) throw error;
      return data;
    },
  });
}

export function useMyKpiResults(tenantId: string) {
  return useQuery({
    queryKey: mySubmissionsKey(tenantId),
    queryFn: async () => {
      const { data, error } = await apiClient.GET('/api/tenants/{tenantId}/kpi-results/me', {
        params: { path: { tenantId } },
      });
      if (error) throw error;
      return data;
    },
  });
}

export function useSubmitMyKpiResults(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: SubmitKpiResultsInput) => {
      const { data, error } = await apiClient.POST('/api/tenants/{tenantId}/kpi-results/me', {
        params: { path: { tenantId } },
        body: input,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: myCurrentWeekFormKey(tenantId) });
      queryClient.invalidateQueries({ queryKey: mySubmissionsKey(tenantId) });
    },
  });
}

export function useKpiResultSubmissions(tenantId: string, organizationUnitId?: string, weekStart?: string) {
  return useQuery({
    queryKey: submissionsListKey(tenantId, organizationUnitId, weekStart),
    queryFn: async () => {
      const { data, error } = await apiClient.GET('/api/tenants/{tenantId}/kpi-results', {
        params: { path: { tenantId }, query: { organizationUnitId, weekStart } },
      });
      if (error) throw error;
      return data;
    },
  });
}

export function useKpiResultComments(tenantId: string, submissionId: string | null) {
  return useQuery({
    queryKey: submissionCommentsKey(tenantId, submissionId ?? ''),
    queryFn: async () => {
      const { data, error } = await apiClient.GET('/api/tenants/{tenantId}/kpi-results/{id}/comments', {
        params: { path: { tenantId, id: submissionId as string } },
      });
      if (error) throw error;
      return data;
    },
    enabled: Boolean(submissionId),
  });
}

export function useKpiResultsDashboard(tenantId: string, organizationUnitId?: string, weeks?: number) {
  return useQuery({
    queryKey: dashboardKey(tenantId, organizationUnitId, weeks),
    queryFn: async () => {
      const { data, error } = await apiClient.GET('/api/tenants/{tenantId}/kpi-results/dashboard', {
        params: { path: { tenantId }, query: { organizationUnitId, weeks: weeks ? String(weeks) : undefined } },
      });
      if (error) throw error;
      return data;
    },
  });
}

function cycleSummaryKey(tenantId: string, employeeId: string, from: string, to: string) {
  return ['kpi-results-cycle-summary', tenantId, employeeId, from, to] as const;
}

/**
 * KPI performance for one employee over an arbitrary date range (e.g. a
 * performance review cycle) - used to show read-only KPI context on the
 * review screen. Access is narrower than the rest of this feature (self,
 * their direct manager, or a KPI_SCORECARD_MANAGE holder - see
 * KpiResultService.assertCanViewSummary), so a caller without access gets a
 * 403 here; retry is disabled and the caller is expected to just hide the
 * summary card rather than surface an error for that case.
 */
export function useKpiCycleSummary(tenantId: string, employeeId: string, from: string, to: string) {
  return useQuery({
    queryKey: cycleSummaryKey(tenantId, employeeId, from, to),
    queryFn: async () => {
      const { data, error } = await apiClient.GET('/api/tenants/{tenantId}/kpi-results/summary', {
        params: { path: { tenantId }, query: { employeeId, from, to } },
      });
      if (error) throw error;
      return data;
    },
    enabled: Boolean(tenantId && employeeId && from && to),
    retry: false,
  });
}

export function useAddKpiResultComment(tenantId: string, submissionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: string) => {
      const { data, error } = await apiClient.POST('/api/tenants/{tenantId}/kpi-results/{id}/comments', {
        params: { path: { tenantId, id: submissionId } },
        body: { body },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: submissionCommentsKey(tenantId, submissionId) });
    },
  });
}
