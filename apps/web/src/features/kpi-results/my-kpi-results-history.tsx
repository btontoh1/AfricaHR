'use client';

import { Gauge } from 'lucide-react';
import { useMyKpiResults } from './queries';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/empty-state';
import { CardSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { getApiErrorMessage } from '@/lib/api-error';

export function MyKpiResultsHistory({ tenantId }: { tenantId: string }) {
  const { data: submissions, isLoading, isError, error } = useMyKpiResults(tenantId);

  if (isLoading) {
    return <CardSkeleton />;
  }

  if (isError) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load your KPI results')} />;
  }

  if (!submissions || submissions.length === 0) {
    return <EmptyState icon={Gauge} title="No results yet" description="Your submitted weekly KPI results will show up here." />;
  }

  return (
    <div className="space-y-2">
      {submissions.map((submission) => (
        <div key={submission.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
          <div>
            <p className="font-medium">Week of {new Date(submission.weekStart).toLocaleDateString()}</p>
            <p className="text-sm text-muted-foreground">
              {submission.results.length} KPI{submission.results.length === 1 ? '' : 's'} reported - submitted{' '}
              {submission.submittedAt ? new Date(submission.submittedAt).toLocaleString() : 'not yet'}
            </p>
          </div>
          {submission.isLate && <Badge variant="destructive">Late</Badge>}
        </div>
      ))}
    </div>
  );
}
