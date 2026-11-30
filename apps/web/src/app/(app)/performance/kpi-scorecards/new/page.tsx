'use client';

import { useSearchParams } from 'next/navigation';
import { useSession } from '../../../session-provider';
import { KpiScorecardTemplateForm } from '@/features/kpi-scorecards/kpi-scorecard-template-form';
import { PageHeader } from '@/components/page-header';

export default function NewKpiScorecardTemplatePage() {
  const session = useSession();
  const tenantId = session.tenantId as string;
  const searchParams = useSearchParams();
  const defaultOrganizationId = searchParams.get('organizationId') ?? undefined;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="New scorecard template"
        description="Define the KPI lines and weights for this role."
        backHref={
          defaultOrganizationId
            ? `/performance/kpi-scorecards?organizationId=${defaultOrganizationId}`
            : '/performance/kpi-scorecards'
        }
      />
      <KpiScorecardTemplateForm tenantId={tenantId} defaultOrganizationId={defaultOrganizationId} />
    </div>
  );
}
