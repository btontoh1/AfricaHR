'use client';

import { useKpiCycleSummary } from './queries';
import { KpiScoreBadge } from './kpi-score-badge';
import { KpiSparkline } from './kpi-sparkline';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

/**
 * Read-only KPI performance context for a performance-review screen -
 * informational only, never feeds into selfRating/managerRating. Renders
 * nothing (not an error state) when the employee has no KPI data for this
 * range or the viewer lacks access to it (see useKpiCycleSummary), so it
 * never blocks viewing or submitting the review itself.
 */
export function KpiCycleSummary({
  tenantId,
  employeeId,
  from,
  to,
}: {
  tenantId: string;
  employeeId: string;
  from: string;
  to: string;
}) {
  const { data: summary, isError } = useKpiCycleSummary(tenantId, employeeId, from, to);

  if (isError || !summary || summary.weeksSubmitted === 0) {
    return null;
  }

  return (
    <Card className="print:hidden">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          KPI performance this cycle
          <KpiScoreBadge score={summary.averageScore} />
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="text-sm text-muted-foreground">
          Average weighted score across {summary.weeksSubmitted} of {summary.weeksInRange} weeks in this review
          period. For reference only - not a computed rating.
        </p>
        <KpiSparkline weeks={summary.weeklyScores} />
      </CardContent>
    </Card>
  );
}
