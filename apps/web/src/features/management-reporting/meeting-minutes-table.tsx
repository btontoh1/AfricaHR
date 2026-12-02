'use client';

import Link from 'next/link';
import { CalendarClock } from 'lucide-react';
import type { MeetingMinutes } from './types';
import { EmptyState } from '@/components/empty-state';
import { TableCard } from '@/components/table-card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export function MeetingMinutesTable({ meetings }: { meetings: MeetingMinutes[] }) {
  if (meetings.length === 0) {
    return (
      <EmptyState
        icon={CalendarClock}
        title="No meeting minutes yet"
        description="Record meetings and the decisions made in them above."
      />
    );
  }

  return (
    <TableCard>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Title</TableHead>
            <TableHead>Meeting date</TableHead>
            <TableHead>Decisions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {meetings.map((meeting) => (
            <TableRow key={meeting.id}>
              <TableCell className="font-medium">
                <Link href={`/management-reporting/meeting-minutes/${meeting.id}`} className="hover:underline">
                  {meeting.title}
                </Link>
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">
                {new Date(meeting.meetingDate).toLocaleDateString()}
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">{meeting.decisions.length}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableCard>
  );
}
