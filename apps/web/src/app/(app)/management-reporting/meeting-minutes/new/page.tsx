'use client';

import { useSearchParams } from 'next/navigation';
import { useSession } from '../../../session-provider';
import { MeetingMinutesForm } from '@/features/management-reporting/meeting-minutes-form';
import { PageHeader } from '@/components/page-header';

export default function NewMeetingMinutesPage() {
  const session = useSession();
  const tenantId = session.tenantId as string;
  const searchParams = useSearchParams();
  const organizationId = searchParams.get('organizationId') ?? '';

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="New meeting minutes"
        description="Record a meeting, who attended, and what was discussed."
        backHref={organizationId ? `/management-reporting/meeting-minutes?organizationId=${organizationId}` : '/management-reporting/meeting-minutes'}
      />
      <MeetingMinutesForm tenantId={tenantId} organizationId={organizationId} />
    </div>
  );
}
