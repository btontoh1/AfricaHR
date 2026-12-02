'use client';

import Link from 'next/link';
import { Mail } from 'lucide-react';
import type { Correspondence } from './types';
import { CorrespondenceDirectionBadge } from './correspondence-direction-badge';
import { CorrespondenceStatusBadge } from './correspondence-status-badge';
import { EmptyState } from '@/components/empty-state';
import { TableCard } from '@/components/table-card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export function CorrespondenceTable({ records }: { records: Correspondence[] }) {
  if (records.length === 0) {
    return (
      <EmptyState
        icon={Mail}
        title="No correspondence logged yet"
        description="Track notable inbound and outbound correspondence above."
      />
    );
  }

  return (
    <TableCard>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Subject</TableHead>
            <TableHead>Counterpart</TableHead>
            <TableHead>Direction</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Owner</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {records.map((record) => (
            <TableRow key={record.id}>
              <TableCell className="align-top font-medium">
                <Link href={`/management-reporting/correspondence/${record.id}/edit`} className="hover:underline">
                  {record.subject}
                </Link>
                {record.summary && <p className="mt-1 text-xs font-normal text-muted-foreground">{record.summary}</p>}
              </TableCell>
              <TableCell className="align-top">{record.counterpart}</TableCell>
              <TableCell className="align-top">
                <CorrespondenceDirectionBadge correspondence={record} />
              </TableCell>
              <TableCell className="align-top text-sm text-muted-foreground">
                {new Date(record.correspondenceDate).toLocaleDateString()}
              </TableCell>
              <TableCell className="align-top text-sm text-muted-foreground">{record.ownerName ?? '—'}</TableCell>
              <TableCell className="align-top">
                <CorrespondenceStatusBadge correspondence={record} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableCard>
  );
}
