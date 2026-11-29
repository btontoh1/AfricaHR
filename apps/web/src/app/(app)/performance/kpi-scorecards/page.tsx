'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Plus } from 'lucide-react';
import { useSession } from '../../session-provider';
import { KpiScorecardTemplatesList } from '@/features/kpi-scorecards/kpi-scorecard-templates-list';
import { OrganizationPicker } from '@/features/organizations/organization-picker';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

export default function KpiScorecardTemplatesPage() {
  const session = useSession();
  const tenantId = session.tenantId as string;
  const router = useRouter();
  const searchParams = useSearchParams();
  const organizationId = searchParams.get('organizationId') ?? '';

  function setOrganizationId(next: string) {
    router.push(next ? `/performance/kpi-scorecards?organizationId=${next}` : '/performance/kpi-scorecards');
  }

  return (
    <div>
      <PageHeader
        title="KPI Scorecards"
        description="Manage KPI scorecard templates and weightings for each company."
        action={
          organizationId ? (
            <Button asChild>
              <Link href={`/performance/kpi-scorecards/new?organizationId=${organizationId}`}>
                <Plus className="size-4" />
                New template
              </Link>
            </Button>
          ) : undefined
        }
      />
      <div className="mb-6 max-w-xs space-y-1.5">
        <Label>Company</Label>
        <OrganizationPicker tenantId={tenantId} value={organizationId} onChange={setOrganizationId} />
      </div>
      {organizationId ? (
        <KpiScorecardTemplatesList tenantId={tenantId} organizationId={organizationId} />
      ) : (
        <p className="text-sm text-muted-foreground">Select a company to view its scorecard templates.</p>
      )}
    </div>
  );
}
