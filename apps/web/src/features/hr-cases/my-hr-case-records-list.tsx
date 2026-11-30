'use client';

import { useMyHrCaseRecords } from './queries';
import { HrCaseRecordsTable } from './hr-case-records-table';
import { getApiErrorMessage } from '@/lib/api-error';
import { TableSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';

/**
 * Self-service "shared with me" tier: every case record naming this user
 * in an access grant (see HrCaseRecordService.listForSelf). Open to any
 * tenant member - whether anything appears depends entirely on whether
 * they have been granted access to a specific case.
 */
export function MyHrCaseRecordsList({ tenantId }: { tenantId: string }) {
  const { data: records, isLoading, isError, error } = useMyHrCaseRecords(tenantId);

  if (isLoading) {
    return <TableSkeleton />;
  }

  if (isError) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load case records')} />;
  }

  return <HrCaseRecordsTable tenantId={tenantId} records={records ?? []} canManage={false} />;
}
