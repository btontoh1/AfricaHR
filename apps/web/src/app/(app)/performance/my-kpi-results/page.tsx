'use client';

import { useSession } from '../../session-provider';
import { KpiResultForm } from '@/features/kpi-results/kpi-result-form';
import { MyKpiResultsHistory } from '@/features/kpi-results/my-kpi-results-history';
import { PageHeader } from '@/components/page-header';

export default function MyKpiResultsPage() {
  const session = useSession();
  const tenantId = session.tenantId as string;

  return (
    <div className="space-y-8">
      <PageHeader title="My KPI Results" description="Log this week's results against your assigned KPI scorecard(s)." />
      <KpiResultForm tenantId={tenantId} />
      <div>
        <h2 className="mb-3 text-sm font-medium text-muted-foreground">History</h2>
        <MyKpiResultsHistory tenantId={tenantId} />
      </div>
    </div>
  );
}
