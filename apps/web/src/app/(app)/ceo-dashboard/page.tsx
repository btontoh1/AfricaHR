'use client';

import { useSession } from '../session-provider';
import { CeoDashboard } from '@/features/ceo-dashboard/ceo-dashboard';
import { PageHeader } from '@/components/page-header';

export default function CeoDashboardPage() {
  const session = useSession();
  const tenantId = session.tenantId as string;

  return (
    <div>
      <PageHeader
        title="CEO Dashboard"
        description="Are we meeting targets, generating profit, and collecting cash? Which companies need attention, and what's waiting on you?"
      />
      <CeoDashboard tenantId={tenantId} />
    </div>
  );
}
