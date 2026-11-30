'use client';

import { use } from 'react';
import { useSession } from '../../../../session-provider';
import { useKpiScorecardTemplate } from '@/features/kpi-scorecards/queries';
import { KpiScorecardTemplateForm } from '@/features/kpi-scorecards/kpi-scorecard-template-form';
import { PageHeader } from '@/components/page-header';
import { CardSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { getApiErrorMessage } from '@/lib/api-error';

export default function EditKpiScorecardTemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const session = useSession();
  const tenantId = session.tenantId as string;
  const { data: template, isLoading, isError, error } = useKpiScorecardTemplate(tenantId, id);

  if (isLoading) {
    return <CardSkeleton />;
  }

  if (isError || !template) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load scorecard template')} />;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Edit scorecard template"
        description={template.name}
        backHref={`/performance/kpi-scorecards?organizationId=${template.organizationId}`}
      />
      <KpiScorecardTemplateForm tenantId={tenantId} template={template} />
    </div>
  );
}
