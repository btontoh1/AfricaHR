'use client';

import { use } from 'react';
import { useSession } from '../../../../session-provider';
import { useCorrespondenceItem } from '@/features/management-reporting/queries';
import { CorrespondenceForm } from '@/features/management-reporting/correspondence-form';
import { PageHeader } from '@/components/page-header';
import { CardSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { getApiErrorMessage } from '@/lib/api-error';

export default function EditCorrespondencePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const session = useSession();
  const tenantId = session.tenantId as string;
  const { data: record, isLoading, isError, error } = useCorrespondenceItem(tenantId, id);

  if (isLoading) {
    return <CardSkeleton />;
  }

  if (isError || !record) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load correspondence')} />;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Correspondence"
        description={record.subject}
        backHref={`/management-reporting/correspondence?organizationId=${record.organizationId}`}
      />
      <CorrespondenceForm tenantId={tenantId} organizationId={record.organizationId} record={record} />
    </div>
  );
}
