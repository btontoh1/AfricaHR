'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useApproveJournalEntry } from './queries';
import { getApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

/**
 * Shown for any PENDING manual entry - whether it actually succeeds
 * depends on the viewer holding FINANCE_MANAGE or a sufficient Delegation
 * of Authority limit (see FinanceService.approveManualEntry); this button
 * doesn't pre-check that, same posture as every other action in this app
 * that shows optimistically and lets the backend be the real gate.
 */
export function ApproveJournalEntryDialog({ tenantId, entryId }: { tenantId: string; entryId: string }) {
  const [open, setOpen] = useState(false);
  const approveEntry = useApproveJournalEntry(tenantId);

  async function handleApprove() {
    try {
      await approveEntry.mutateAsync(entryId);
      toast.success('Journal entry approved');
      setOpen(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to approve journal entry'));
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">Approve</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Approve this journal entry?</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          It will start counting toward financial reports and bank reconciliation. This cannot be undone
          from here - a mistake is corrected by voiding it afterward.
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={approveEntry.isPending}>
            Cancel
          </Button>
          <Button onClick={handleApprove} disabled={approveEntry.isPending}>
            {approveEntry.isPending ? 'Approving…' : 'Approve'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
