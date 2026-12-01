'use client';

import { Printer } from 'lucide-react';
import { toast } from 'sonner';
import { useAllReview, useCancelReview, useMyReview, useReviewCycles, useTeamReview } from './queries';
import { ReviewStatusBadge } from './review-status-badge';
import { ReviewCycleTypeBadge } from './review-cycle-type-badge';
import { SelfAssessmentForm } from './self-assessment-form';
import { ManagerAssessmentForm } from './manager-assessment-form';
import { EmployeeResponseForm } from './employee-response-form';
import { KpiCycleSummary } from '@/features/kpi-results/kpi-cycle-summary';
import { getApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CardSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-sm">{value ?? '—'}</div>
    </div>
  );
}

export function ReviewDetail({
  tenantId,
  reviewId,
  tier,
}: {
  tenantId: string;
  reviewId: string;
  tier: 'self' | 'manager' | 'hr';
}) {
  const selfQuery = useMyReview(tenantId, tier === 'self' ? reviewId : '');
  const managerQuery = useTeamReview(tenantId, tier === 'manager' ? reviewId : '');
  const hrQuery = useAllReview(tenantId, tier === 'hr' ? reviewId : '');
  const { data: review, isLoading, isError, error } =
    tier === 'self' ? selfQuery : tier === 'manager' ? managerQuery : hrQuery;
  const { data: cycles } = useReviewCycles(tenantId);
  const cancelReview = useCancelReview(tenantId, reviewId);

  async function handleCancel() {
    try {
      await cancelReview.mutateAsync();
      toast.success('Review cancelled');
    } catch (cancelError) {
      toast.error(getApiErrorMessage(cancelError, 'Failed to cancel review'));
    }
  }

  const cycle = review ? cycles?.find((candidate) => candidate.id === review.cycleId) : undefined;
  const cycleName = review ? (cycle?.name ?? review.cycleId) : '';

  if (isLoading) {
    return <CardSkeleton />;
  }

  if (isError || !review) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load review')} />;
  }

  const canSubmitSelf = tier === 'self' && review.status === 'DRAFT';
  const canSubmitManager =
    tier === 'manager' && review.status !== 'COMPLETED' && review.status !== 'CANCELLED';
  const canCancel = tier === 'hr' && (review.status === 'DRAFT' || review.status === 'SELF_SUBMITTED');
  const canSubmitResponse = tier === 'self' && review.status === 'COMPLETED' && !review.employeeRespondedAt;
  const backHref =
    tier === 'self'
      ? '/performance/reviews'
      : tier === 'manager'
        ? '/performance/reviews/team'
        : '/performance/reviews/all';

  return (
    <div className="space-y-6">
      <PageHeader
        title={cycleName}
        backHref={backHref}
        action={
          <div className="flex items-center gap-3">
            <ReviewStatusBadge status={review.status} />
            {cycle && <ReviewCycleTypeBadge type={cycle.type} />}
            {canCancel && (
              <Button
                variant="outline"
                onClick={handleCancel}
                disabled={cancelReview.isPending}
                className="print:hidden"
              >
                Cancel review
              </Button>
            )}
            <Button variant="outline" onClick={() => window.print()} className="print:hidden">
              <Printer className="size-4" />
              Print / Save as PDF
            </Button>
          </div>
        }
      />

      {cycle && (
        <KpiCycleSummary tenantId={tenantId} employeeId={review.employeeId} from={cycle.startDate} to={cycle.endDate} />
      )}

      <Card>
        <CardHeader>
          <CardTitle>Self-assessment</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Rating" value={review.selfRating} />
          <Field label="Comments" value={review.selfComments} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Manager assessment</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Rating" value={review.managerRating} />
          <Field label="Comments" value={review.managerComments} />
          <Field label="Training needs" value={review.trainingNeeds} />
          <Field label="Development plan" value={review.developmentPlan} />
        </CardContent>
      </Card>

      {(review.employeeResponse || canSubmitResponse) && (
        <Card>
          <CardHeader>
            <CardTitle>Employee response</CardTitle>
          </CardHeader>
          <CardContent>
            {review.employeeResponse ? (
              <Field label="Response" value={review.employeeResponse} />
            ) : (
              <div className="print:hidden">
                <EmployeeResponseForm tenantId={tenantId} reviewId={reviewId} />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {canSubmitSelf && (
        <div className="print:hidden">
          <SelfAssessmentForm tenantId={tenantId} reviewId={reviewId} />
        </div>
      )}
      {canSubmitManager && (
        <div className="print:hidden">
          <ManagerAssessmentForm tenantId={tenantId} reviewId={reviewId} />
        </div>
      )}
    </div>
  );
}
