'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

export function useCeoDashboard(tenantId: string) {
  return useQuery({
    queryKey: ['ceo-dashboard', tenantId] as const,
    queryFn: async () => {
      const { data, error } = await apiClient.GET('/api/tenants/{tenantId}/ceo-dashboard', {
        params: { path: { tenantId } },
      });
      if (error) throw error;
      return data;
    },
  });
}
