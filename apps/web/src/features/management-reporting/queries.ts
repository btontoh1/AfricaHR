'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type {
  CreateCorrespondenceInput,
  CreateDecisionInput,
  CreateMeetingMinutesInput,
  UpdateCorrespondenceInput,
  UpdateDecisionInput,
  UpdateMeetingMinutesInput,
} from './types';

function meetingMinutesListKey(tenantId: string) {
  return ['meeting-minutes', tenantId] as const;
}

function meetingMinutesForOrgKey(tenantId: string, organizationId: string) {
  return [...meetingMinutesListKey(tenantId), organizationId] as const;
}

function meetingMinutesKey(tenantId: string, id: string) {
  return ['meeting-minute', tenantId, id] as const;
}

function correspondenceListKey(tenantId: string) {
  return ['correspondence', tenantId] as const;
}

function correspondenceForOrgKey(tenantId: string, organizationId: string) {
  return [...correspondenceListKey(tenantId), organizationId] as const;
}

function correspondenceItemKey(tenantId: string, id: string) {
  return ['correspondence-item', tenantId, id] as const;
}

export function useMeetingMinutesList(tenantId: string, organizationId: string) {
  return useQuery({
    queryKey: meetingMinutesForOrgKey(tenantId, organizationId),
    queryFn: async () => {
      const { data, error } = await apiClient.GET(
        '/api/tenants/{tenantId}/organizations/{organizationId}/meeting-minutes',
        { params: { path: { tenantId, organizationId } } },
      );
      if (error) throw error;
      return data;
    },
    enabled: Boolean(organizationId),
  });
}

export function useMeetingMinutesItem(tenantId: string, id: string) {
  return useQuery({
    queryKey: meetingMinutesKey(tenantId, id),
    queryFn: async () => {
      const { data, error } = await apiClient.GET('/api/tenants/{tenantId}/meeting-minutes/{id}', {
        params: { path: { tenantId, id } },
      });
      if (error) throw error;
      return data;
    },
    enabled: Boolean(id),
  });
}

export function useCreateMeetingMinutes(tenantId: string, organizationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateMeetingMinutesInput) => {
      const { data, error } = await apiClient.POST(
        '/api/tenants/{tenantId}/organizations/{organizationId}/meeting-minutes',
        { params: { path: { tenantId, organizationId } }, body: input },
      );
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: meetingMinutesListKey(tenantId) });
    },
  });
}

export function useUpdateMeetingMinutes(tenantId: string, id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateMeetingMinutesInput) => {
      const { data, error } = await apiClient.PATCH('/api/tenants/{tenantId}/meeting-minutes/{id}', {
        params: { path: { tenantId, id } },
        body: input,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: meetingMinutesListKey(tenantId) });
      queryClient.invalidateQueries({ queryKey: meetingMinutesKey(tenantId, id) });
    },
  });
}

export function useAddDecision(tenantId: string, meetingMinutesId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateDecisionInput) => {
      const { data, error } = await apiClient.POST('/api/tenants/{tenantId}/meeting-minutes/{id}/decisions', {
        params: { path: { tenantId, id: meetingMinutesId } },
        body: input,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: meetingMinutesKey(tenantId, meetingMinutesId) });
      queryClient.invalidateQueries({ queryKey: meetingMinutesListKey(tenantId) });
    },
  });
}

export function useUpdateDecision(tenantId: string, meetingMinutesId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ decisionId, input }: { decisionId: string; input: UpdateDecisionInput }) => {
      const { data, error } = await apiClient.PATCH(
        '/api/tenants/{tenantId}/meeting-minutes/{id}/decisions/{decisionId}',
        { params: { path: { tenantId, id: meetingMinutesId, decisionId } }, body: input },
      );
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: meetingMinutesKey(tenantId, meetingMinutesId) });
      queryClient.invalidateQueries({ queryKey: meetingMinutesListKey(tenantId) });
    },
  });
}

export function useCorrespondenceList(tenantId: string, organizationId: string) {
  return useQuery({
    queryKey: correspondenceForOrgKey(tenantId, organizationId),
    queryFn: async () => {
      const { data, error } = await apiClient.GET(
        '/api/tenants/{tenantId}/organizations/{organizationId}/correspondence',
        { params: { path: { tenantId, organizationId } } },
      );
      if (error) throw error;
      return data;
    },
    enabled: Boolean(organizationId),
  });
}

export function useCorrespondenceItem(tenantId: string, id: string) {
  return useQuery({
    queryKey: correspondenceItemKey(tenantId, id),
    queryFn: async () => {
      const { data, error } = await apiClient.GET('/api/tenants/{tenantId}/correspondence/{id}', {
        params: { path: { tenantId, id } },
      });
      if (error) throw error;
      return data;
    },
    enabled: Boolean(id),
  });
}

export function useCreateCorrespondence(tenantId: string, organizationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateCorrespondenceInput) => {
      const { data, error } = await apiClient.POST(
        '/api/tenants/{tenantId}/organizations/{organizationId}/correspondence',
        { params: { path: { tenantId, organizationId } }, body: input },
      );
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: correspondenceListKey(tenantId) });
    },
  });
}

export function useUpdateCorrespondence(tenantId: string, id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateCorrespondenceInput) => {
      const { data, error } = await apiClient.PATCH('/api/tenants/{tenantId}/correspondence/{id}', {
        params: { path: { tenantId, id } },
        body: input,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: correspondenceListKey(tenantId) });
      queryClient.invalidateQueries({ queryKey: correspondenceItemKey(tenantId, id) });
    },
  });
}
