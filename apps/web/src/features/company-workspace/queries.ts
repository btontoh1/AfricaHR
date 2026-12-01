'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

export function useCompanyWorkspace(tenantId: string, organizationId: string) {
  return useQuery({
    queryKey: ['company-workspace', tenantId, organizationId] as const,
    queryFn: async () => {
      const { data, error } = await apiClient.GET(
        '/api/tenants/{tenantId}/organizations/{organizationId}/workspace',
        { params: { path: { tenantId, organizationId } } },
      );
      if (error) throw error;
      return data;
    },
  });
}
