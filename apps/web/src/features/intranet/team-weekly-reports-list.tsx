'use client';

import { useState } from 'react';
import { Users } from 'lucide-react';
import { useTeamWeeklyReports } from './weekly-report-queries';
import { WeeklyReportDetailDialog } from './weekly-report-detail-dialog';
import { getApiErrorMessage, isNoEmployeeLinkedError } from '@/lib/api-error';
import { Badge } from '@/components/ui/badge';
import { TableCard } from '@/components/table-card';
import { EmptyState } from '@/components/empty-state';
import { EmployeeLinkRequiredState } from '@/components/employee-link-required-state';
import { TableSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { WeeklyReport } from './weekly-report-types';

export function TeamWeeklyReportsList({ tenantId }: { tenantId: string }) {
  const { data: reports, isLoading, isError, error } = useTeamWeeklyReports(tenantId);
  const [selectedReport, setSelectedReport] = useState<WeeklyReport | null>(null);

  if (isLoading) {
    return <TableSkeleton />;
  }

  if (isError) {
    if (isNoEmployeeLinkedError(error)) {
      return <EmployeeLinkRequiredState />;
    }
    return <ErrorState message={getApiErrorMessage(error, "Failed to load your direct reports' weekly reports")} />;
  }

  if (!reports || reports.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="No reports from your team yet"
        description="This is empty unless you have employees reporting to you who have submitted a weekly report."
      />
    );
  }

  return (
    <div className="space-y-4">
      <TableCard>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Week</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {reports.map((report) => (
              <TableRow key={report.id}>
                <TableCell>{report.employeeName}</TableCell>
                <TableCell className="text-muted-foreground">
                  {new Date(report.weekStart).toLocaleDateString()}
                </TableCell>
                <TableCell>
                  {report.isLate ? <Badge variant="destructive">Late</Badge> : <Badge variant="secondary">Submitted</Badge>}
                </TableCell>
                <TableCell>
                  <Button size="sm" variant="outline" onClick={() => setSelectedReport(report)}>
                    View
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableCard>

      <WeeklyReportDetailDialog
        tenantId={tenantId}
        report={selectedReport}
        open={Boolean(selectedReport)}
        onOpenChange={(open) => !open && setSelectedReport(null)}
        tier="team"
      />
    </div>
  );
}
