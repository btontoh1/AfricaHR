'use client';

import { useMeetingMinutesList } from './queries';
import { MeetingMinutesTable } from './meeting-minutes-table';
import { getApiErrorMessage } from '@/lib/api-error';
import { TableSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';

export function MeetingMinutesList({ tenantId, organizationId }: { tenantId: string; organizationId: string }) {
  const { data: meetings, isLoading, isError, error } = useMeetingMinutesList(tenantId, organizationId);

  if (isLoading) {
    return <TableSkeleton />;
  }

  if (isError) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load meeting minutes')} />;
  }

  return <MeetingMinutesTable meetings={meetings ?? []} />;
}
