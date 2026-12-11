'use client';

import { useSession } from '../../session-provider';
import { StatutoryRemittanceReport } from '@/features/reporting/statutory-remittance-report';
import { PageHeader } from '@/components/page-header';

export default function StatutoryRemittanceReportPage() {
  const session = useSession();
  const tenantId = session.tenantId as string;

  return (
    <div>
      <PageHeader
        title="Statutory remittance"
        description="What's owed to SSNIT and the tax authority for a completed pay period."
      />
      <StatutoryRemittanceReport tenantId={tenantId} />
    </div>
  );
}
