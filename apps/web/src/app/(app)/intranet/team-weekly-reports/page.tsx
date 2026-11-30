'use client';

import { useSession } from '../../session-provider';
import { TeamWeeklyReportsList } from '@/features/intranet/team-weekly-reports-list';
import { PageHeader } from '@/components/page-header';

export default function TeamWeeklyReportsPage() {
  const session = useSession();
  const tenantId = session.tenantId as string;

  return (
    <div>
      <PageHeader
        title="Team weekly reports"
        description="See and comment on your direct reports' weekly reports."
      />
      <TeamWeeklyReportsList tenantId={tenantId} />
    </div>
  );
}
