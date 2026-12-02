'use client';

import { use } from 'react';
import { useSession } from '../../../../session-provider';
import { useMeetingMinutesItem } from '@/features/management-reporting/queries';
import { MeetingMinutesForm } from '@/features/management-reporting/meeting-minutes-form';
import { PageHeader } from '@/components/page-header';
import { CardSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { getApiErrorMessage } from '@/lib/api-error';

export default function EditMeetingMinutesPage({ params }: { params: Promise<{ id: string }> }) {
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
      <PageHeader title="Edit meeting minutes" description={meeting.title} backHref={`/management-reporting/meeting-minutes/${meeting.id}`} />
      <MeetingMinutesForm tenantId={tenantId} organizationId={meeting.organizationId} meeting={meeting} />
    </div>
  );
}
