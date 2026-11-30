'use client';

import { useSession } from '../../session-provider';
import { HrCaseRecordForm } from '@/features/hr-cases/hr-case-record-form';
import { PageHeader } from '@/components/page-header';

export default function NewHrCaseRecordPage() {
  const session = useSession();
  const tenantId = session.tenantId as string;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="New case record"
        description="Document a grievance, disciplinary matter, or investigation."
        backHref="/hr-case-records"
      />
      <HrCaseRecordForm tenantId={tenantId} />
    </div>
  );
}
