'use client';

import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { DeleteHrCaseRecordDialog } from './delete-hr-case-record-dialog';
import type { HrCaseRecord } from './types';
import { EmptyState } from '@/components/empty-state';
import { TableCard } from '@/components/table-card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

/** Presentational - shared by the admin (browse-all) and self-service ("shared with me") list views. */
export function HrCaseRecordsTable({
  tenantId,
  records,
  canManage,
}: {
  tenantId: string;
  records: HrCaseRecord[];
  canManage: boolean;
}) {
  if (records.length === 0) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="No case records"
        description={canManage ? 'Document a grievance, disciplinary matter, or investigation above.' : 'Nothing has been shared with you yet.'}
      />
    );
  }

  return (
    <TableCard>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Employee</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Summary</TableHead>
            <TableHead>Opened</TableHead>
            {canManage && <TableHead className="w-0" />}
          </TableRow>
        </TableHeader>
        <TableBody>
          {records.map((record) => (
            <TableRow key={record.id}>
              <TableCell className="align-top font-medium">
                <Link
                  href={canManage ? `/hr-case-records/${record.id}/edit` : `/hr-case-records/shared-with-me/${record.id}`}
                  className="hover:underline"
                >
                  {record.employeeName}
                </Link>
              </TableCell>
              <TableCell className="align-top">{record.category}</TableCell>
              <TableCell className="align-top text-sm text-muted-foreground">{record.summary}</TableCell>
              <TableCell className="align-top text-sm text-muted-foreground">
                {new Date(record.createdAt).toLocaleDateString()}
              </TableCell>
              {canManage && (
                <TableCell>
                  <DeleteHrCaseRecordDialog tenantId={tenantId} record={record} />
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableCard>
  );
}
