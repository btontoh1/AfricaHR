'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { CreateActionItemInput, UpdateActionItemInput } from './types';

function actionItemsListKey(tenantId: string) {
  return ['action-items', tenantId] as const;
}

function actionItemsKey(tenantId: string, organizationId: string) {
  return [...actionItemsListKey(tenantId), organizationId] as const;
}

function actionItemKey(tenantId: string, id: string) {
  return ['action-item', tenantId, id] as const;
}

function myActionItemsKey(tenantId: string) {
  return ['my-action-items', tenantId] as const;
}

export function useActionItems(tenantId: string, organizationId: string) {
  return useQuery({
    queryKey: actionItemsKey(tenantId, organizationId),
    queryFn: async () => {
      const { data, error } = await apiClient.GET(
        '/api/tenants/{tenantId}/organizations/{organizationId}/action-items',
        { params: { path: { tenantId, organizationId } } },
      );
      if (error) throw error;
      return data;
    },
    enabled: Boolean(organizationId),
  });
}

export function useActionItem(tenantId: string, id: string) {
  return useQuery({
    queryKey: actionItemKey(tenantId, id),
    queryFn: async () => {
      const { data, error } = await apiClient.GET('/api/tenants/{tenantId}/action-items/{id}', {
        params: { path: { tenantId, id } },
      });
      if (error) throw error;
      return data;
    },
    enabled: Boolean(id),
  });
}

/** Self-service: every action item assigned to the caller's own employee record. */
export function useMyActionItems(tenantId: string) {
  return useQuery({
    queryKey: myActionItemsKey(tenantId),
    queryFn: async () => {
      const { data, error } = await apiClient.GET('/api/tenants/{tenantId}/action-items/me', {
        params: { path: { tenantId } },
      });
      if (error) throw error;
      return data;
    },
  });
}

export function useCreateActionItem(tenantId: string, organizationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateActionItemInput) => {
      const { data, error } = await apiClient.POST(
        '/api/tenants/{tenantId}/organizations/{organizationId}/action-items',
        { params: { path: { tenantId, organizationId } }, body: input },
      );
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: actionItemsListKey(tenantId) });
    },
  });
}

export function useUpdateActionItem(tenantId: string, id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateActionItemInput) => {
      const { data, error } = await apiClient.PATCH('/api/tenants/{tenantId}/action-items/{id}', {
        params: { path: { tenantId, id } },
        body: input,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: actionItemsListKey(tenantId) });
      queryClient.invalidateQueries({ queryKey: actionItemKey(tenantId, id) });
    },
  });
}

export function useCompleteActionItem(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await apiClient.POST('/api/tenants/{tenantId}/action-items/{id}/complete', {
        params: { path: { tenantId, id } },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: actionItemsListKey(tenantId) });
      queryClient.invalidateQueries({ queryKey: actionItemKey(tenantId, id) });
    },
  });
}

export function useCancelActionItem(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await apiClient.POST('/api/tenants/{tenantId}/action-items/{id}/cancel', {
        params: { path: { tenantId, id } },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: actionItemsListKey(tenantId) });
      queryClient.invalidateQueries({ queryKey: actionItemKey(tenantId, id) });
    },
  });
}

export function useCompleteMyActionItem(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await apiClient.POST('/api/tenants/{tenantId}/action-items/me/{id}/complete', {
        params: { path: { tenantId, id } },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: myActionItemsKey(tenantId) });
    },
  });
}
