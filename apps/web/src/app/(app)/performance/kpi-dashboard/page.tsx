'use client';

import { useSession } from '../../session-provider';
import { KpiDashboard } from '@/features/kpi-results/kpi-dashboard';
import { PageHeader } from '@/components/page-header';

export default function KpiDashboardPage() {
  const session = useSession();
  const tenantId = session.tenantId as string;

  return (
    <div>
      <PageHeader title="KPI Dashboard" description="Each employee's weighted KPI score and recent trend." />
      <KpiDashboard tenantId={tenantId} />
    </div>
  );
}
