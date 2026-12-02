'use client';

import { useCorrespondenceList } from './queries';
import { CorrespondenceTable } from './correspondence-table';
import { getApiErrorMessage } from '@/lib/api-error';
import { TableSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';

export function CorrespondenceList({ tenantId, organizationId }: { tenantId: string; organizationId: string }) {
  const { data: records, isLoading, isError, error } = useCorrespondenceList(tenantId, organizationId);

  if (isLoading) {
    return <TableSkeleton />;
  }

  if (isError) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load correspondence')} />;
  }

  return <CorrespondenceTable records={records ?? []} />;
}
