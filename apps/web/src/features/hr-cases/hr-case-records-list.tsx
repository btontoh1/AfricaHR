'use client';

import { useHrCaseRecords } from './queries';
import { HrCaseRecordsTable } from './hr-case-records-table';
import { getApiErrorMessage } from '@/lib/api-error';
import { TableSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';

/** Admin tier: browses every case record for the tenant, or one employee's when filtered. */
export function HrCaseRecordsList({ tenantId, employeeId }: { tenantId: string; employeeId?: string }) {
  const { data: records, isLoading, isError, error } = useHrCaseRecords(tenantId, employeeId);

  if (isLoading) {
    return <TableSkeleton />;
  }

  if (isError) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load case records')} />;
  }

  return <HrCaseRecordsTable tenantId={tenantId} records={records ?? []} canManage />;
}
