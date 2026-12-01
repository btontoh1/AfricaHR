'use client';

import { useActionItems } from './queries';
import { ActionItemsTable } from './action-items-table';
import { getApiErrorMessage } from '@/lib/api-error';
import { TableSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';

/** Admin tier: every action item for one organization, picked on the page above. */
export function ActionItemsList({ tenantId, organizationId }: { tenantId: string; organizationId: string }) {
  const { data: items, isLoading, isError, error } = useActionItems(tenantId, organizationId);

  if (isLoading) {
    return <TableSkeleton />;
  }

  if (isError) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load action items')} />;
  }

  return <ActionItemsTable tenantId={tenantId} items={items ?? []} />;
}
