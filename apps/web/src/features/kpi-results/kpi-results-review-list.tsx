'use client';

import { useState } from 'react';
import { Gauge } from 'lucide-react';
import { useSession } from '@/app/(app)/session-provider';
import { useKpiResultSubmissions } from './queries';
import { KpiResultDetailDialog } from './kpi-result-detail-dialog';
import { KpiScoreBadge } from './kpi-score-badge';
import { getApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TableCard } from '@/components/table-card';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { OrganizationPicker } from '@/features/organizations/organization-picker';
import { OrganizationUnitPicker } from '@/features/organizations/organization-unit-picker';
import type { KpiWeeklySubmission } from './types';

export function KpiResultsReviewList({ tenantId }: { tenantId: string }) {
  const session = useSession();
  const isUnitAdmin = session.role === 'UNIT_ADMIN';

  const [organizationId, setOrganizationId] = useState('');
  const [organizationUnitId, setOrganizationUnitId] = useState('');
  const [selectedSubmission, setSelectedSubmission] = useState<KpiWeeklySubmission | null>(null);

  const { data: submissions, isLoading, isError, error } = useKpiResultSubmissions(
    tenantId,
    isUnitAdmin ? undefined : organizationUnitId || undefined,
  );

  if (isLoading) {
    return <TableSkeleton />;
  }

  if (isError) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load KPI results')} />;
  }

  return (
    <div className="space-y-4">
      {!isUnitAdmin && (
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-56 space-y-1.5">
            <p className="text-sm font-medium">Company</p>
            <OrganizationPicker
              tenantId={tenantId}
              value={organizationId}
              onChange={(value) => {
                setOrganizationId(value);
                setOrganizationUnitId('');
              }}
            />
          </div>
          <div className="w-56 space-y-1.5">
            <p className="text-sm font-medium">Department</p>
            <OrganizationUnitPicker
              tenantId={tenantId}
              organizationId={organizationId}
              value={organizationUnitId}
              onChange={setOrganizationUnitId}
            />
          </div>
        </div>
      )}

      {!submissions || submissions.length === 0 ? (
        <EmptyState icon={Gauge} title="No KPI results yet" description="Submitted weekly KPI results will show up here." />
      ) : (
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Week</TableHead>
                <TableHead>KPIs reported</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {submissions.map((submission) => (
                <TableRow key={submission.id}>
                  <TableCell>{submission.employeeName}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(submission.weekStart).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{submission.results.length}</TableCell>
                  <TableCell>
                    <KpiScoreBadge score={submission.score} />
                  </TableCell>
                  <TableCell>
                    {submission.isLate ? <Badge variant="destructive">Late</Badge> : <Badge variant="secondary">Submitted</Badge>}
                  </TableCell>
                  <TableCell>
                    <Button size="sm" variant="outline" onClick={() => setSelectedSubmission(submission)}>
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      )}

      <KpiResultDetailDialog
        tenantId={tenantId}
        submission={selectedSubmission}
        open={Boolean(selectedSubmission)}
        onOpenChange={(open) => !open && setSelectedSubmission(null)}
      />
    </div>
  );
}
