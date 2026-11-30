'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { CreateDelegationOfAuthorityInput, UpdateDelegationOfAuthorityInput } from './types';

function delegationsListKey(tenantId: string) {
  return ['delegations-of-authority', tenantId] as const;
}

function delegationsKey(tenantId: string, organizationId?: string) {
  return [...delegationsListKey(tenantId), organizationId] as const;
}

function delegationKey(tenantId: string, id: string) {
  return ['delegation-of-authority', tenantId, id] as const;
}

function myDelegationsKey(tenantId: string) {
  return ['my-delegations-of-authority', tenantId] as const;
}

/** Self-service: resolves the caller's own company server-side - no ORGANIZATION_READ (and no company picker) required. */
export function useMyDelegationsOfAuthority(tenantId: string) {
  return useQuery({
    queryKey: myDelegationsKey(tenantId),
    queryFn: async () => {
      const { data, error } = await apiClient.GET('/api/tenants/{tenantId}/delegations-of-authority/me', {
        params: { path: { tenantId } },
      });
      if (error) throw error;
      return data;
    },
  });
}

export function useDelegationsOfAuthority(tenantId: string, organizationId?: string) {
  return useQuery({
    queryKey: delegationsKey(tenantId, organizationId),
    queryFn: async () => {
      const { data, error } = await apiClient.GET('/api/tenants/{tenantId}/delegations-of-authority', {
        params: { path: { tenantId }, query: { organizationId: organizationId ?? '' } },
      });
      if (error) throw error;
      return data;
    },
    enabled: Boolean(organizationId),
  });
}

export function useDelegationOfAuthority(tenantId: string, id: string) {
  return useQuery({
    queryKey: delegationKey(tenantId, id),
    queryFn: async () => {
      const { data, error } = await apiClient.GET('/api/tenants/{tenantId}/delegations-of-authority/{id}', {
        params: { path: { tenantId, id } },
      });
      if (error) throw error;
      return data;
    },
    enabled: Boolean(id),
  });
}

export function useCreateDelegationOfAuthority(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateDelegationOfAuthorityInput) => {
      const { data, error } = await apiClient.POST('/api/tenants/{tenantId}/delegations-of-authority', {
        params: { path: { tenantId } },
        body: input,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: delegationsListKey(tenantId) });
    },
  });
}

export function useUpdateDelegationOfAuthority(tenantId: string, id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateDelegationOfAuthorityInput) => {
      const { data, error } = await apiClient.PATCH('/api/tenants/{tenantId}/delegations-of-authority/{id}', {
        params: { path: { tenantId, id } },
        body: input,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: delegationsListKey(tenantId) });
      queryClient.invalidateQueries({ queryKey: delegationKey(tenantId, id) });
    },
  });
}

export function useDeleteDelegationOfAuthority(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await apiClient.DELETE('/api/tenants/{tenantId}/delegations-of-authority/{id}', {
        params: { path: { tenantId, id } },
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: delegationsListKey(tenantId) });
    },
  });
}
