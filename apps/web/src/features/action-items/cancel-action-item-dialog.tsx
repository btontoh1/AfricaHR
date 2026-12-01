'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Ban } from 'lucide-react';
import { useCancelActionItem } from './queries';
import type { ActionItem } from './types';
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

export function CancelActionItemDialog({ tenantId, item }: { tenantId: string; item: ActionItem }) {
  const [open, setOpen] = useState(false);
  const cancelItem = useCancelActionItem(tenantId);

  async function handleCancel() {
    try {
      await cancelItem.mutateAsync(item.id);
      toast.success(`"${item.title}" cancelled`);
      setOpen(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to cancel action item'));
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Cancel action item">
          <Ban className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel &quot;{item.title}&quot;?</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">This action cannot be undone.</p>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={cancelItem.isPending}>
            Keep it
          </Button>
          <Button variant="destructive" onClick={handleCancel} disabled={cancelItem.isPending}>
            {cancelItem.isPending ? 'Cancelling…' : 'Cancel item'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
