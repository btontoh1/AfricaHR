'use client';

import { use } from 'react';
import { useSession } from '../../../session-provider';
import { useHrCaseRecord } from '@/features/hr-cases/queries';
import { HrCaseRecordForm } from '@/features/hr-cases/hr-case-record-form';
import { HrCaseRecordGrantsPanel } from '@/features/hr-cases/hr-case-record-grants-panel';
import { PageHeader } from '@/components/page-header';
import { CardSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { getApiErrorMessage } from '@/lib/api-error';

export default function EditHrCaseRecordPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const session = useSession();
  const tenantId = session.tenantId as string;
  const { data: record, isLoading, isError, error } = useHrCaseRecord(tenantId, id);

  if (isLoading) {
    return <CardSkeleton />;
  }

  if (isError || !record) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load case record')} />;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Case record" description={record.employeeName} backHref="/hr-case-records" />
      <HrCaseRecordForm tenantId={tenantId} record={record} />
      <HrCaseRecordGrantsPanel tenantId={tenantId} record={record} />
    </div>
  );
}
