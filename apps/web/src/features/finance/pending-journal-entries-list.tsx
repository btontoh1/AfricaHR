'use client';

import { usePendingJournalEntriesForSelf } from './queries';
import { ApproveJournalEntryDialog } from './approve-journal-entry-dialog';
import { getApiErrorMessage } from '@/lib/api-error';
import { formatCurrency } from '@/lib/format-currency';
import { TableCard } from '@/components/table-card';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { CheckCircle2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

/**
 * Self-service "pending my approval" queue - see FinanceService.
 * listPendingForSelf. Only ever shows entries the viewer's own delegated
 * authority actually covers; there is nothing to do here but approve, so
 * unlike JournalEntriesList there's no void/expand/filter.
 */
export function PendingJournalEntriesList({ tenantId }: { tenantId: string }) {
  const { data: entries, isLoading, isError, error } = usePendingJournalEntriesForSelf(tenantId);

  if (isLoading) {
    return <TableSkeleton />;
  }

  if (isError) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load pending journal entries')} />;
  }

  if (!entries || entries.length === 0) {
    return (
      <EmptyState
        icon={CheckCircle2}
        title="Nothing pending your approval"
        description="Manual journal entries you've been delegated authority to approve will show up here."
      />
    );
  }

  return (
    <TableCard>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Prepared by</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((entry) => {
            const amount = entry.lines.reduce((sum, line) => sum + Number(line.debit), 0);
            return (
              <TableRow key={entry.id}>
                <TableCell className="text-muted-foreground">{entry.entryDate.slice(0, 10)}</TableCell>
                <TableCell className="font-medium">{entry.description}</TableCell>
                <TableCell className="text-muted-foreground">{entry.preparedByName}</TableCell>
                <TableCell>{formatCurrency(amount, entry.currency)}</TableCell>
                <TableCell className="text-right">
                  <ApproveJournalEntryDialog tenantId={tenantId} entryId={entry.id} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableCard>
  );
}
