'use client';

import Link from 'next/link';
import { toast } from 'sonner';
import { CheckCircle2, ListChecks } from 'lucide-react';
import { useCompleteActionItem } from './queries';
import { ActionItemStatusBadge } from './action-item-status-badge';
import { CancelActionItemDialog } from './cancel-action-item-dialog';
import type { ActionItem } from './types';
import { getApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/empty-state';
import { TableCard } from '@/components/table-card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

/** Admin tier - every item for the organization picked on the page above, with edit/complete/cancel actions. */
export function ActionItemsTable({ tenantId, items }: { tenantId: string; items: ActionItem[] }) {
  const completeItem = useCompleteActionItem(tenantId);

  async function handleComplete(item: ActionItem) {
    try {
      await completeItem.mutateAsync(item.id);
      toast.success(`"${item.title}" marked complete`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to complete action item'));
    }
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={ListChecks}
        title="No action items yet"
        description="Track requests, responsible officers, and deadlines above."
      />
    );
  }

  return (
    <TableCard>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Title</TableHead>
            <TableHead>Assigned to</TableHead>
            <TableHead>Due date</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-0" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="align-top font-medium">
                <Link href={`/action-items/${item.id}/edit`} className="hover:underline">
                  {item.title}
                </Link>
                {item.description && <p className="mt-1 text-xs font-normal text-muted-foreground">{item.description}</p>}
              </TableCell>
              <TableCell className="align-top">{item.assignedToName}</TableCell>
              <TableCell className="align-top text-sm text-muted-foreground">
                {new Date(item.dueDate).toLocaleDateString()}
              </TableCell>
              <TableCell className="align-top">
                <ActionItemStatusBadge item={item} />
              </TableCell>
              <TableCell className="align-top">
                {item.status === 'OPEN' && (
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label="Mark complete"
                      onClick={() => handleComplete(item)}
                      disabled={completeItem.isPending}
                    >
                      <CheckCircle2 className="size-4" />
                    </Button>
                    <CancelActionItemDialog tenantId={tenantId} item={item} />
                  </div>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableCard>
  );
}
