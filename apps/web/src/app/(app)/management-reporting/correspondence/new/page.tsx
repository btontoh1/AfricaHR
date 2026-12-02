'use client';

import { useSearchParams } from 'next/navigation';
import { useSession } from '../../../session-provider';
import { CorrespondenceForm } from '@/features/management-reporting/correspondence-form';
import { PageHeader } from '@/components/page-header';

export default function NewCorrespondencePage() {
  const session = useSession();
  const tenantId = session.tenantId as string;
  const searchParams = useSearchParams();
  const organizationId = searchParams.get('organizationId') ?? '';

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="New correspondence"
        description="Log an inbound or outbound piece of correspondence."
        backHref={organizationId ? `/management-reporting/correspondence?organizationId=${organizationId}` : '/management-reporting/correspondence'}
      />
      <CorrespondenceForm tenantId={tenantId} organizationId={organizationId} />
    </div>
  );
}
