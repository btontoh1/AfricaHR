'use client';

import Link from 'next/link';
import { Gauge } from 'lucide-react';
import { useKpiScorecardTemplates } from './queries';
import { DeleteKpiScorecardTemplateDialog } from './delete-kpi-scorecard-template-dialog';
import { getApiErrorMessage } from '@/lib/api-error';
import { TableCard } from '@/components/table-card';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export function KpiScorecardTemplatesList({ tenantId, organizationId }: { tenantId: string; organizationId: string }) {
  const { data: templates, isLoading, isError, error } = useKpiScorecardTemplates(tenantId, organizationId);

  if (isLoading) {
    return <TableSkeleton />;
  }

  if (isError) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load scorecard templates')} />;
  }

  if (!templates || templates.length === 0) {
    return (
      <EmptyState
        icon={Gauge}
        title="No scorecard templates yet"
        description="Create a KPI scorecard template for this company above."
      />
    );
  }

  return (
    <TableCard>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>KPI lines</TableHead>
            <TableHead className="w-0" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {templates.map((template) => (
            <TableRow key={template.id}>
              <TableCell className="font-medium">
                <Link href={`/performance/kpi-scorecards/${template.id}/edit`} className="hover:underline">
                  {template.name}
                </Link>
              </TableCell>
              <TableCell className="text-muted-foreground">{template.description ?? '—'}</TableCell>
              <TableCell className="text-muted-foreground">{template.lines.length}</TableCell>
              <TableCell>
                <DeleteKpiScorecardTemplateDialog tenantId={tenantId} template={template} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableCard>
  );
}
