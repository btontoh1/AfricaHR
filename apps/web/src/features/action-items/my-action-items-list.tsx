'use client';

import { toast } from 'sonner';
import { CheckCircle2, ListChecks } from 'lucide-react';
import { useCompleteMyActionItem, useMyActionItems } from './queries';
import { ActionItemStatusBadge } from './action-item-status-badge';
import type { ActionItem } from './types';
import { getApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/empty-state';
import { TableCard } from '@/components/table-card';
import { TableSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

/**
 * Self-service tier: every action item assigned to the caller's own
 * employee record (see ActionItemService.listForSelf). The only thing to
 * do here is mark complete - editing/cancelling stays admin-only.
 */
export function MyActionItemsList({ tenantId }: { tenantId: string }) {
  const { data: items, isLoading, isError, error } = useMyActionItems(tenantId);
  const completeItem = useCompleteMyActionItem(tenantId);

  async function handleComplete(item: ActionItem) {
    try {
      await completeItem.mutateAsync(item.id);
      toast.success(`"${item.title}" marked complete`);
    } catch (completeError) {
      toast.error(getApiErrorMessage(completeError, 'Failed to complete action item'));
    }
  }

  if (isLoading) {
    return <TableSkeleton />;
  }

  if (isError) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load your action items')} />;
  }

  if (!items || items.length === 0) {
    return (
      <EmptyState icon={ListChecks} title="Nothing assigned to you" description="Action items assigned to you will show up here." />
    );
  }

  return (
    <TableCard>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Title</TableHead>
            <TableHead>Due date</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-0" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="align-top font-medium">
                {item.title}
                {item.description && <p className="mt-1 text-xs font-normal text-muted-foreground">{item.description}</p>}
              </TableCell>
              <TableCell className="align-top text-sm text-muted-foreground">
                {new Date(item.dueDate).toLocaleDateString()}
              </TableCell>
              <TableCell className="align-top">
                <ActionItemStatusBadge item={item} />
              </TableCell>
              <TableCell className="align-top">
                {item.status === 'OPEN' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleComplete(item)}
                    disabled={completeItem.isPending}
                  >
                    <CheckCircle2 className="size-4" />
                    Mark complete
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableCard>
  );
}
