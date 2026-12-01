'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Pencil } from 'lucide-react';
import { useUpdatePolicy } from './queries';
import type { Policy } from './types';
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
import { EmployeePicker } from '@/features/employees/employee-picker';

/**
 * A Policy's content is versioned via supersedesId, not edited in place
 * (see PolicyService.create's own doc comment) - this dialog deliberately
 * only ever touches owner/reviewDate, the two fields that legitimately
 * change without a new version (see UpdatePolicyDto).
 */
export function EditPolicyOwnershipDialog({ tenantId, policy }: { tenantId: string; policy: Policy }) {
  const [open, setOpen] = useState(false);
  const [ownerEmployeeId, setOwnerEmployeeId] = useState(policy.ownerEmployeeId ?? '');
  const [reviewDate, setReviewDate] = useState(policy.reviewDate ? policy.reviewDate.slice(0, 10) : '');
  const updatePolicy = useUpdatePolicy(tenantId);

  function handleOpenChange(next: boolean) {
    if (next) {
      setOwnerEmployeeId(policy.ownerEmployeeId ?? '');
      setReviewDate(policy.reviewDate ? policy.reviewDate.slice(0, 10) : '');
    }
    setOpen(next);
  }

  async function handleSave() {
    try {
      await updatePolicy.mutateAsync({
        id: policy.id,
        input: { ownerEmployeeId: ownerEmployeeId || null, reviewDate: reviewDate || null },
      });
      toast.success('Policy ownership updated');
      setOpen(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to update policy ownership'));
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Edit owner and review date">
          <Pencil className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Owner &amp; review date</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Owner</Label>
            <EmployeePicker
              tenantId={tenantId}
              value={ownerEmployeeId}
              onChange={setOwnerEmployeeId}
              allowClear
              clearLabel="No owner"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Next review date</Label>
            <Input type="date" value={reviewDate} onChange={(e) => setReviewDate(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" onClick={handleSave} disabled={updatePolicy.isPending}>
            {updatePolicy.isPending ? 'Saving…' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
