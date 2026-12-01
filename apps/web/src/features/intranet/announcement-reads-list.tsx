'use client';

import { useAnnouncementReads } from './announcement-queries';

export function AnnouncementReadsList({ tenantId, announcementId }: { tenantId: string; announcementId: string }) {
  const { data: reads, isLoading } = useAnnouncementReads(tenantId, announcementId);

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading read receipts…</p>;
  }

  if (!reads || reads.length === 0) {
    return <p className="text-sm text-muted-foreground">No one has read this announcement yet.</p>;
  }

  return (
    <ul className="space-y-1">
      {reads.map((read) => (
        <li key={read.employeeId} className="text-sm">
          {read.firstName} {read.lastName}{' '}
          <span className="text-muted-foreground">— read {new Date(read.readAt).toLocaleString()}</span>
        </li>
      ))}
    </ul>
  );
}
