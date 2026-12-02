'use client';

import { use } from 'react';
import { useSession } from '../../../session-provider';
import { useMeetingMinutesItem } from '@/features/management-reporting/queries';
import { MeetingMinutesDetail } from '@/features/management-reporting/meeting-minutes-detail';
import { PageHeader } from '@/components/page-header';
import { CardSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { getApiErrorMessage } from '@/lib/api-error';

export default function MeetingMinutesDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const session = useSession();
  const tenantId = session.tenantId as string;
  const { data: meeting, isLoading, isError, error } = useMeetingMinutesItem(tenantId, id);

  if (isLoading) {
    return <CardSkeleton />;
  }

  if (isError || !meeting) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load meeting minutes')} />;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={meeting.title}
        description={new Date(meeting.meetingDate).toLocaleDateString()}
        backHref={`/management-reporting/meeting-minutes?organizationId=${meeting.organizationId}`}
      />
      <MeetingMinutesDetail tenantId={tenantId} meetingId={id} />
    </div>
  );
}
