'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { CreateHrCaseRecordInput, UpdateHrCaseRecordInput } from './types';

function caseRecordsListKey(tenantId: string) {
  return ['hr-case-records', tenantId] as const;
}

function caseRecordsKey(tenantId: string, employeeId?: string) {
  return [...caseRecordsListKey(tenantId), employeeId] as const;
}

function caseRecordKey(tenantId: string, id: string) {
  return ['hr-case-record', tenantId, id] as const;
}

function myCaseRecordsKey(tenantId: string) {
  return ['my-hr-case-records', tenantId] as const;
}

export function useHrCaseRecords(tenantId: string, employeeId?: string) {
  return useQuery({
    queryKey: caseRecordsKey(tenantId, employeeId),
    queryFn: async () => {
      const { data, error } = await apiClient.GET('/api/tenants/{tenantId}/hr-case-records', {
        params: { path: { tenantId }, query: employeeId ? { employeeId } : undefined },
      });
      if (error) throw error;
      return data;
    },
  });
}

/** Self-service "shared with me" tier - every case record naming this user in an access grant. */
export function useMyHrCaseRecords(tenantId: string) {
  return useQuery({
    queryKey: myCaseRecordsKey(tenantId),
    queryFn: async () => {
      const { data, error } = await apiClient.GET('/api/tenants/{tenantId}/hr-case-records/me', {
        params: { path: { tenantId } },
      });
      if (error) throw error;
      return data;
    },
  });
}

export function useHrCaseRecord(tenantId: string, id: string) {
  return useQuery({
    queryKey: caseRecordKey(tenantId, id),
    queryFn: async () => {
      const { data, error } = await apiClient.GET('/api/tenants/{tenantId}/hr-case-records/{id}', {
        params: { path: { tenantId, id } },
      });
      if (error) throw error;
      return data;
    },
    enabled: Boolean(id),
  });
}

export function useCreateHrCaseRecord(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateHrCaseRecordInput) => {
      const { data, error } = await apiClient.POST('/api/tenants/{tenantId}/hr-case-records', {
        params: { path: { tenantId } },
        body: input,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: caseRecordsListKey(tenantId) });
    },
  });
}

export function useUpdateHrCaseRecord(tenantId: string, id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateHrCaseRecordInput) => {
      const { data, error } = await apiClient.PATCH('/api/tenants/{tenantId}/hr-case-records/{id}', {
        params: { path: { tenantId, id } },
        body: input,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: caseRecordsListKey(tenantId) });
      queryClient.invalidateQueries({ queryKey: caseRecordKey(tenantId, id) });
    },
  });
}

export function useDeleteHrCaseRecord(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await apiClient.DELETE('/api/tenants/{tenantId}/hr-case-records/{id}', {
        params: { path: { tenantId, id } },
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: caseRecordsListKey(tenantId) });
    },
  });
}

export function useAddHrCaseRecordGrant(tenantId: string, id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (granteeUserId: string) => {
      const { data, error } = await apiClient.POST('/api/tenants/{tenantId}/hr-case-records/{id}/grants', {
        params: { path: { tenantId, id } },
        body: { granteeUserId },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: caseRecordKey(tenantId, id) });
    },
  });
}

export function useRemoveHrCaseRecordGrant(tenantId: string, id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      const { data, error } = await apiClient.DELETE('/api/tenants/{tenantId}/hr-case-records/{id}/grants/{userId}', {
        params: { path: { tenantId, id, userId } },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: caseRecordKey(tenantId, id) });
    },
  });
}
