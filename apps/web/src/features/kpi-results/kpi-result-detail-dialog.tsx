'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useKpiResultComments, useAddKpiResultComment } from './queries';
import { KpiScoreBadge } from './kpi-score-badge';
import { getApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import type { KpiWeeklySubmission } from './types';

export function KpiResultDetailDialog({
  tenantId,
  submission,
  open,
  onOpenChange,
}: {
  tenantId: string;
  submission: KpiWeeklySubmission | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: comments } = useKpiResultComments(tenantId, submission?.id ?? null);
  const addComment = useAddKpiResultComment(tenantId, submission?.id ?? '');
  const [body, setBody] = useState('');

  async function handleAddComment() {
    if (!body.trim()) return;
    try {
      await addComment.mutateAsync(body.trim());
      setBody('');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to add comment'));
    }
  }

  if (!submission) {
    return null;
  }

  const authorityNotesByTemplate = new Map<string, string>();
  for (const line of submission.results) {
    if (line.templateName && line.authorityNotes) {
      authorityNotesByTemplate.set(line.templateName, line.authorityNotes);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {submission.employeeName} — week of {new Date(submission.weekStart).toLocaleDateString()}
            {submission.isLate && <Badge variant="destructive">Late</Badge>}
            <KpiScoreBadge score={submission.score} />
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {authorityNotesByTemplate.size > 0 && (
            <div className="space-y-1 rounded-md border border-border bg-muted/30 p-3 text-sm">
              <p className="font-medium">Authority &amp; ownership</p>
              {Array.from(authorityNotesByTemplate.entries()).map(([templateName, notes]) => (
                <p key={templateName} className="text-muted-foreground">
                  <span className="font-medium text-foreground">{templateName}: </span>
                  {notes}
                </p>
              ))}
            </div>
          )}
          {submission.results.map((line, index) => (
            <div key={index} className="space-y-1 rounded-md border border-border p-3">
              <p className="font-medium">
                {line.kpiName} <span className="text-sm text-muted-foreground">({line.weight}%)</span>
                {!line.countsTowardScore && (
                  <Badge variant="secondary" className="ml-2">
                    Excluded from score
                  </Badge>
                )}
              </p>
              <p className="text-sm text-muted-foreground">Target: {line.targetDescription}</p>
              <p className="text-sm">
                <span className="font-medium">Result: </span>
                {line.actualResult}
                {line.achievementPercent != null && ` (${line.achievementPercent}%)`}
              </p>
              {line.evidence && (
                <p className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Evidence: </span>
                  {line.evidence}
                </p>
              )}
              {line.explanation && (
                <p className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Explanation: </span>
                  {line.explanation}
                </p>
              )}
              {line.nextAction && (
                <p className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Next action: </span>
                  {line.nextAction}
                  {line.nextActionDueDate && ` (due ${new Date(line.nextActionDueDate).toLocaleDateString()})`}
                </p>
              )}
            </div>
          ))}
          <div className="space-y-2 border-t pt-4">
            <p className="text-sm font-medium">Comments</p>
            {comments?.length ? (
              <div className="space-y-2">
                {comments.map((comment) => (
                  <div key={comment.id} className="rounded-lg border p-2 text-sm">
                    <p className="font-medium">{comment.authorName}</p>
                    <p>{comment.body}</p>
                    <p className="text-xs text-muted-foreground">{new Date(comment.createdAt).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No comments yet.</p>
            )}
            <div className="flex gap-2">
              <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={2} placeholder="Add a comment…" />
              <Button type="button" onClick={handleAddComment} disabled={addComment.isPending || !body.trim()}>
                Send
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
