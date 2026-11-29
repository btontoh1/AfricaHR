'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Settings2, Trash2 } from 'lucide-react';
import {
  useKpiScorecardAssignments,
  useKpiScorecardTemplates,
  useSetKpiScorecardAssignments,
} from './queries';
import { getApiErrorMessage } from '@/lib/api-error';
import { cn } from '@/lib/utils';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface AssignmentRow {
  templateId: string;
  weight: string;
}

export function KpiScorecardAssignmentDialog({
  tenantId,
  employeeId,
  organizationId,
}: {
  tenantId: string;
  employeeId: string;
  organizationId: string;
}) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<AssignmentRow[]>([]);
  const { data: assignments } = useKpiScorecardAssignments(tenantId, employeeId);
  const { data: templates } = useKpiScorecardTemplates(tenantId, organizationId);
  const setAssignments = useSetKpiScorecardAssignments(tenantId, employeeId);

  useEffect(() => {
    if (open && assignments) {
      setRows(
        assignments.length > 0
          ? assignments.map((assignment) => ({ templateId: assignment.templateId, weight: String(assignment.weight) }))
          : [{ templateId: '', weight: '100' }],
      );
    }
  }, [open, assignments]);

  const weightTotal = rows.reduce((sum, row) => sum + (Number(row.weight) || 0), 0);
  const isWeightValid = Math.abs(weightTotal - 100) < 0.01;

  function updateRow(index: number, patch: Partial<AssignmentRow>) {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function removeRow(index: number) {
    setRows((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSave() {
    const validRows = rows.filter((row) => row.templateId);
    if (validRows.length === 0) {
      toast.error('Add at least one scorecard');
      return;
    }
    if (!isWeightValid) {
      toast.error('Scorecard weights must sum to exactly 100%');
      return;
    }
    try {
      await setAssignments.mutateAsync({
        assignments: validRows.map((row) => ({ templateId: row.templateId, weight: Number(row.weight) })),
      });
      toast.success('Scorecard assignments updated');
      setOpen(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to update scorecard assignments'));
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Settings2 className="size-4" />
          Edit assignments
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>KPI scorecard assignments</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {rows.map((row, index) => (
            <div key={index} className="flex items-end gap-2">
              <div className="flex-1 space-y-1.5">
                <Select value={row.templateId} onValueChange={(value) => updateRow(index, { templateId: value })}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a scorecard" />
                  </SelectTrigger>
                  <SelectContent>
                    {templates?.map((template) => (
                      <SelectItem key={template.id} value={template.id}>
                        {template.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Input
                type="number"
                min={0}
                max={100}
                step="0.01"
                className="w-24"
                value={row.weight}
                onChange={(e) => updateRow(index, { weight: e.target.value })}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => removeRow(index)}
                disabled={rows.length === 1}
                aria-label="Remove scorecard"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setRows((prev) => [...prev, { templateId: '', weight: '' }])}
          >
            <Plus className="size-4" />
            Add scorecard
          </Button>
          <div className="flex justify-between border-t border-border pt-4 text-sm font-medium">
            <span>Total weight</span>
            <span className={cn(isWeightValid ? 'text-green-600' : 'text-destructive')}>
              {weightTotal.toFixed(2)}%
            </span>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" onClick={handleSave} disabled={setAssignments.isPending}>
            {setAssignments.isPending ? 'Saving…' : 'Save assignments'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
