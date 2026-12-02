'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Pencil } from 'lucide-react';
import { useUpdateDecision } from './queries';
import { OwnerPicker } from './owner-picker';
import type { Decision } from './types';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export function EditDecisionDialog({
  tenantId,
  organizationId,
  meetingMinutesId,
  decision,
}: {
  tenantId: string;
  organizationId: string;
  meetingMinutesId: string;
  decision: Decision;
}) {
  const [open, setOpen] = useState(false);
  const [ownerEmployeeId, setOwnerEmployeeId] = useState(decision.ownerEmployeeId ?? '');
  const [dueDate, setDueDate] = useState(decision.dueDate ? decision.dueDate.slice(0, 10) : '');
  const [status, setStatus] = useState(decision.status);
  const updateDecision = useUpdateDecision(tenantId, meetingMinutesId);

  function handleOpenChange(next: boolean) {
    if (next) {
      setOwnerEmployeeId(decision.ownerEmployeeId ?? '');
      setDueDate(decision.dueDate ? decision.dueDate.slice(0, 10) : '');
      setStatus(decision.status);
    }
    setOpen(next);
  }

  async function handleSave() {
    try {
      await updateDecision.mutateAsync({
        decisionId: decision.id,
        input: { ownerEmployeeId: ownerEmployeeId || null, dueDate: dueDate || null, status },
      });
      toast.success('Decision updated');
      setOpen(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to update decision'));
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Edit decision">
          <Pencil className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit decision</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Owner</Label>
            <OwnerPicker
              tenantId={tenantId}
              organizationId={organizationId}
              value={ownerEmployeeId}
              onChange={setOwnerEmployeeId}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Due date</Label>
            <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={status} onValueChange={(next) => setStatus(next as Decision['status'])}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="OPEN">Open</SelectItem>
                <SelectItem value="DONE">Done</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" onClick={handleSave} disabled={updateDecision.isPending}>
            {updateDecision.isPending ? 'Saving…' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
