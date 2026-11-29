'use client';

import { useSession } from '../../session-provider';
import { KpiResultsReviewList } from '@/features/kpi-results/kpi-results-review-list';
import { PageHeader } from '@/components/page-header';

export default function KpiResultsPage() {
  const session = useSession();
  const tenantId = session.tenantId as string;

  return (
    <div>
      <PageHeader title="KPI Results" description="Review your team's weekly KPI results and leave comments." />
      <KpiResultsReviewList tenantId={tenantId} />
    </div>
  );
}
