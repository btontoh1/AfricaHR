'use client';

import Link from 'next/link';
import { ClipboardCheck } from 'lucide-react';
import { useMyReviews, useReviewCycles } from './queries';
import { ReviewStatusBadge } from './review-status-badge';
import { ReviewCycleTypeBadge } from './review-cycle-type-badge';
import { getApiErrorMessage, isNoEmployeeLinkedError } from '@/lib/api-error';
import { TableCard } from '@/components/table-card';
import { EmptyState } from '@/components/empty-state';
import { EmployeeLinkRequiredState } from '@/components/employee-link-required-state';
import { TableSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export function MyReviewsList({ tenantId }: { tenantId: string }) {
  const { data: reviews, isLoading, isError, error } = useMyReviews(tenantId);
  const { data: cycles } = useReviewCycles(tenantId);

  const cycleFor = (id: string) => cycles?.find((cycle) => cycle.id === id);

  if (isLoading) {
    return <TableSkeleton />;
  }

  if (isError) {
    if (isNoEmployeeLinkedError(error)) {
      return <EmployeeLinkRequiredState />;
    }
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load your reviews')} />;
  }

  if (!reviews || reviews.length === 0) {
    return <EmptyState icon={ClipboardCheck} title="No reviews yet" />;
  }

  return (
    <TableCard>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Cycle</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Self rating</TableHead>
            <TableHead>Manager rating</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {reviews.map((review) => {
            const cycle = cycleFor(review.cycleId);
            return (
              <TableRow key={review.id}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    {cycle?.name ?? review.cycleId}
                    {cycle && <ReviewCycleTypeBadge type={cycle.type} />}
                  </div>
                </TableCell>
                <TableCell>
                  <ReviewStatusBadge status={review.status} />
                </TableCell>
                <TableCell>{review.selfRating ?? '—'}</TableCell>
                <TableCell>{review.managerRating ?? '—'}</TableCell>
                <TableCell>
                  <Link href={`/performance/reviews/${review.id}`} className="text-sm text-primary hover:underline">
                    View
                  </Link>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableCard>
  );
}
