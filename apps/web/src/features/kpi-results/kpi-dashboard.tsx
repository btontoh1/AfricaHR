'use client';

import { useState } from 'react';
import { Gauge } from 'lucide-react';
import { useSession } from '@/app/(app)/session-provider';
import { useKpiResultsDashboard } from './queries';
import { KpiScoreBadge } from './kpi-score-badge';
import { KpiSparkline } from './kpi-sparkline';
import { getApiErrorMessage } from '@/lib/api-error';
import { TableCard } from '@/components/table-card';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { OrganizationPicker } from '@/features/organizations/organization-picker';
import { OrganizationUnitPicker } from '@/features/organizations/organization-unit-picker';

const TREND_WEEKS = 8;

export function KpiDashboard({ tenantId }: { tenantId: string }) {
  const session = useSession();
  const isUnitAdmin = session.role === 'UNIT_ADMIN';

  const [organizationId, setOrganizationId] = useState('');
  const [organizationUnitId, setOrganizationUnitId] = useState('');

  const { data: entries, isLoading, isError, error } = useKpiResultsDashboard(
    tenantId,
    isUnitAdmin ? undefined : organizationUnitId || undefined,
    TREND_WEEKS,
  );

  if (isLoading) {
    return <TableSkeleton />;
  }

  if (isError) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load the KPI dashboard')} />;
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

      {!entries || entries.length === 0 ? (
        <EmptyState
          icon={Gauge}
          title="No scores yet"
          description="Scores appear once employees start submitting weekly KPI results."
        />
      ) : (
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Current score</TableHead>
                <TableHead>Last {TREND_WEEKS} weeks</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.employeeId}>
                  <TableCell className="font-medium">{entry.employeeName}</TableCell>
                  <TableCell>
                    <KpiScoreBadge score={entry.currentScore} />
                  </TableCell>
                  <TableCell>
                    <KpiSparkline weeks={entry.weeklyScores} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      )}
    </div>
  );
}
