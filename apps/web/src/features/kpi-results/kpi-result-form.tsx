'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useMyKpiCurrentWeekForm, useSubmitMyKpiResults } from './queries';
import type { KpiResultLine } from './types';
import { getApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CardSkeleton } from '@/components/loading-state';
import { EmptyState } from '@/components/empty-state';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Gauge } from 'lucide-react';

interface LineFormState {
  actualResult: string;
  achievementPercent: string;
  evidence: string;
  explanation: string;
  nextAction: string;
  nextActionDueDate: string;
  countsTowardScore: boolean;
}

function toInitialState(line: KpiResultLine): LineFormState {
  return {
    actualResult: line.actualResult ?? '',
    achievementPercent: line.achievementPercent != null ? String(line.achievementPercent) : '',
    evidence: line.evidence ?? '',
    explanation: line.explanation ?? '',
    nextAction: line.nextAction ?? '',
    nextActionDueDate: line.nextActionDueDate ?? '',
    countsTowardScore: line.countsTowardScore,
  };
}

export function KpiResultForm({ tenantId }: { tenantId: string }) {
  const { data: form, isLoading } = useMyKpiCurrentWeekForm(tenantId);
  const submit = useSubmitMyKpiResults(tenantId);
  const [values, setValues] = useState<Record<string, LineFormState>>({});

  useEffect(() => {
    if (!form) return;
    setValues((prev) => {
      const next: Record<string, LineFormState> = {};
      for (const line of form.lines) {
        if (!line.scorecardLineId) continue;
        next[line.scorecardLineId] = prev[line.scorecardLineId] ?? toInitialState(line);
      }
      return next;
    });
    // Only re-run when the week's line set changes, not on every keystroke.
  }, [form?.weekStart, form?.lines.length]);

  function updateLine(scorecardLineId: string, patch: Partial<LineFormState>) {
    setValues((prev) => ({ ...prev, [scorecardLineId]: { ...prev[scorecardLineId], ...patch } }));
  }

  async function handleSubmit() {
    if (!form) return;

    const results = form.lines
      .filter((line) => line.scorecardLineId && values[line.scorecardLineId]?.actualResult.trim())
      .map((line) => {
        const value = values[line.scorecardLineId as string];
        return {
          scorecardLineId: line.scorecardLineId as string,
          actualResult: value.actualResult.trim(),
          achievementPercent: value.achievementPercent ? Number(value.achievementPercent) : undefined,
          evidence: value.evidence.trim() || undefined,
          explanation: value.explanation.trim() || undefined,
          nextAction: value.nextAction.trim() || undefined,
          nextActionDueDate: value.nextActionDueDate || undefined,
          countsTowardScore: value.countsTowardScore,
        };
      });

    if (results.length === 0) {
      toast.error('Enter a result for at least one KPI line');
      return;
    }

    try {
      await submit.mutateAsync({ weekStart: form.weekStart, results });
      toast.success('KPI results submitted');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to submit KPI results'));
    }
  }

  if (isLoading) {
    return <CardSkeleton />;
  }

  if (!form || form.lines.length === 0) {
    return (
      <EmptyState
        icon={Gauge}
        title="No KPI scorecard assigned"
        description="Ask your manager or HR to assign you a KPI scorecard before you can submit weekly results."
      />
    );
  }

  const groups = new Map<string, KpiResultLine[]>();
  for (const line of form.lines) {
    const key = line.templateName ?? 'KPI lines';
    groups.set(key, [...(groups.get(key) ?? []), line]);
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Week of {new Date(form.weekStart).toLocaleDateString()} - you can resubmit any time this week to update your answers.
      </p>
      {Array.from(groups.entries()).map(([templateName, lines]) => (
        <Card key={templateName}>
          <CardHeader>
            <CardTitle>{templateName}</CardTitle>
            {lines[0]?.authorityNotes && (
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">Authority &amp; ownership: </span>
                {lines[0].authorityNotes}
              </p>
            )}
          </CardHeader>
          <CardContent className="space-y-6">
            {lines.map((line) => {
              const lineId = line.scorecardLineId as string;
              const value = values[lineId] ?? toInitialState(line);
              return (
                <div key={lineId} className="space-y-3 rounded-md border border-border p-4">
                  <div>
                    <p className="font-medium">
                      {line.kpiName} <span className="text-sm text-muted-foreground">({line.weight}%)</span>
                    </p>
                    <p className="text-sm text-muted-foreground">{line.measurementMethod}</p>
                    <p className="text-sm text-muted-foreground">Target: {line.targetDescription}</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Actual result</Label>
                      <Input
                        value={value.actualResult}
                        onChange={(e) => updateLine(lineId, { actualResult: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Achievement % (optional)</Label>
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        value={value.achievementPercent}
                        onChange={(e) => updateLine(lineId, { achievementPercent: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>
                      Evidence {line.evidenceRequired && <span className="text-destructive">*</span>}
                    </Label>
                    <Input
                      placeholder="File name, link, or description of supporting evidence"
                      value={value.evidence}
                      onChange={(e) => updateLine(lineId, { evidence: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Explanation (optional)</Label>
                    <Textarea
                      rows={2}
                      value={value.explanation}
                      onChange={(e) => updateLine(lineId, { explanation: e.target.value })}
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Next action (optional)</Label>
                      <Input
                        value={value.nextAction}
                        onChange={(e) => updateLine(lineId, { nextAction: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Next action due (optional)</Label>
                      <Input
                        type="date"
                        value={value.nextActionDueDate}
                        onChange={(e) => updateLine(lineId, { nextActionDueDate: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={value.countsTowardScore}
                      onCheckedChange={(checked) => updateLine(lineId, { countsTowardScore: checked })}
                    />
                    <Label className="font-normal">
                      Counts toward my score this week
                      <span className="block text-xs text-muted-foreground">
                        Turn off if this result was genuinely outside your control (e.g. an embassy decision or
                        airline-controlled delay).
                      </span>
                    </Label>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      ))}
      <Button type="button" onClick={handleSubmit} disabled={submit.isPending}>
        {submit.isPending ? 'Saving…' : 'Submit this week’s results'}
      </Button>
    </div>
  );
}
