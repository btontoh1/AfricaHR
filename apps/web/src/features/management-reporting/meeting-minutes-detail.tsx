'use client';

import Link from 'next/link';
import { ListChecks, Pencil } from 'lucide-react';
import { useMeetingMinutesItem } from './queries';
import { DecisionForm } from './decision-form';
import { DecisionStatusBadge } from './decision-status-badge';
import { EditDecisionDialog } from './edit-decision-dialog';
import { getApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CardSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { EmptyState } from '@/components/empty-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export function MeetingMinutesDetail({ tenantId, meetingId }: { tenantId: string; meetingId: string }) {
  const { data: meeting, isLoading, isError, error } = useMeetingMinutesItem(tenantId, meetingId);

  if (isLoading) {
    return <CardSkeleton />;
  }

  if (isError || !meeting) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load meeting minutes')} />;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <CardTitle>Meeting details</CardTitle>
          <Button variant="outline" size="icon" asChild aria-label="Edit meeting">
            <Link href={`/management-reporting/meeting-minutes/${meeting.id}/edit`}>
              <Pencil className="size-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="text-xs text-muted-foreground">Meeting date</div>
            <div className="text-sm">{new Date(meeting.meetingDate).toLocaleDateString()}</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Attendees</div>
            <div className="text-sm">{meeting.attendees ?? '—'}</div>
          </div>
          <div className="sm:col-span-2">
            <div className="text-xs text-muted-foreground">Notes</div>
            <div className="text-sm whitespace-pre-wrap">{meeting.notes ?? '—'}</div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Decisions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {meeting.decisions.length === 0 ? (
            <EmptyState icon={ListChecks} title="No decisions recorded yet" description="Add one below." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Decision</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Due date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-0" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {meeting.decisions.map((decision) => (
                  <TableRow key={decision.id}>
                    <TableCell className="align-top">{decision.decisionText}</TableCell>
                    <TableCell className="align-top text-sm text-muted-foreground">
                      {decision.ownerName ?? '—'}
                    </TableCell>
                    <TableCell className="align-top text-sm text-muted-foreground">
                      {decision.dueDate ? new Date(decision.dueDate).toLocaleDateString() : '—'}
                    </TableCell>
                    <TableCell className="align-top">
                      <DecisionStatusBadge decision={decision} />
                    </TableCell>
                    <TableCell className="align-top">
                      <EditDecisionDialog
                        tenantId={tenantId}
                        organizationId={meeting.organizationId}
                        meetingMinutesId={meeting.id}
                        decision={decision}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <DecisionForm tenantId={tenantId} organizationId={meeting.organizationId} meetingMinutesId={meeting.id} />
        </CardContent>
      </Card>
    </div>
  );
}
