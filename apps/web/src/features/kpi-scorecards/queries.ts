'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type {
  CreateKpiScorecardTemplateInput,
  SetKpiScorecardAssignmentsInput,
  UpdateKpiScorecardTemplateInput,
} from './types';

function templatesListKey(tenantId: string) {
  return ['kpi-scorecard-templates', tenantId] as const;
}

function templatesKey(tenantId: string, organizationId?: string) {
  return [...templatesListKey(tenantId), organizationId] as const;
}

function templateKey(tenantId: string, id: string) {
  return ['kpi-scorecard-template', tenantId, id] as const;
}

function assignmentsKey(tenantId: string, employeeId: string) {
  return ['kpi-scorecard-assignments', tenantId, employeeId] as const;
}

export function useKpiScorecardTemplates(tenantId: string, organizationId?: string) {
  return useQuery({
    queryKey: templatesKey(tenantId, organizationId),
    queryFn: async () => {
      const { data, error } = await apiClient.GET('/api/tenants/{tenantId}/kpi-scorecard-templates', {
        params: { path: { tenantId }, query: { organizationId: organizationId ?? '' } },
      });
      if (error) throw error;
      return data;
    },
    enabled: Boolean(organizationId),
  });
}

export function useKpiScorecardTemplate(tenantId: string, id: string) {
  return useQuery({
    queryKey: templateKey(tenantId, id),
    queryFn: async () => {
      const { data, error } = await apiClient.GET('/api/tenants/{tenantId}/kpi-scorecard-templates/{id}', {
        params: { path: { tenantId, id } },
      });
      if (error) throw error;
      return data;
    },
    enabled: Boolean(id),
  });
}

export function useCreateKpiScorecardTemplate(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateKpiScorecardTemplateInput) => {
      const { data, error } = await apiClient.POST('/api/tenants/{tenantId}/kpi-scorecard-templates', {
        params: { path: { tenantId } },
        body: input,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: templatesListKey(tenantId) });
    },
  });
}

export function useUpdateKpiScorecardTemplate(tenantId: string, id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateKpiScorecardTemplateInput) => {
      const { data, error } = await apiClient.PATCH('/api/tenants/{tenantId}/kpi-scorecard-templates/{id}', {
        params: { path: { tenantId, id } },
        body: input,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: templatesListKey(tenantId) });
      queryClient.invalidateQueries({ queryKey: templateKey(tenantId, id) });
    },
  });
}

export function useDeleteKpiScorecardTemplate(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await apiClient.DELETE('/api/tenants/{tenantId}/kpi-scorecard-templates/{id}', {
        params: { path: { tenantId, id } },
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: templatesListKey(tenantId) });
    },
  });
}

export function useKpiScorecardAssignments(tenantId: string, employeeId: string) {
  return useQuery({
    queryKey: assignmentsKey(tenantId, employeeId),
    queryFn: async () => {
      const { data, error } = await apiClient.GET(
        '/api/tenants/{tenantId}/employees/{employeeId}/kpi-scorecard-assignments',
        { params: { path: { tenantId, employeeId } } },
      );
      if (error) throw error;
      return data;
    },
    enabled: Boolean(employeeId),
  });
}

export function useSetKpiScorecardAssignments(tenantId: string, employeeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: SetKpiScorecardAssignmentsInput) => {
      const { data, error } = await apiClient.PUT(
        '/api/tenants/{tenantId}/employees/{employeeId}/kpi-scorecard-assignments',
        { params: { path: { tenantId, employeeId } }, body: input },
      );
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: assignmentsKey(tenantId, employeeId) });
    },
  });
}
