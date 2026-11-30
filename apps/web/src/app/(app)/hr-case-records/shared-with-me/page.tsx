'use client';

import { useSession } from '../../session-provider';
import { MyHrCaseRecordsList } from '@/features/hr-cases/my-hr-case-records-list';
import { PageHeader } from '@/components/page-header';

export default function SharedHrCaseRecordsPage() {
  const session = useSession();
  const tenantId = session.tenantId as string;

  return (
    <div>
      <PageHeader
        title="Shared With Me"
        description="Case records you have been specifically granted access to."
        backHref="/dashboard"
      />
      <MyHrCaseRecordsList tenantId={tenantId} />
    </div>
  );
}
