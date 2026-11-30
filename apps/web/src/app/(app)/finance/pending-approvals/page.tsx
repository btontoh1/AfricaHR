'use client';

import { useSession } from '../../session-provider';
import { PendingJournalEntriesList } from '@/features/finance/pending-journal-entries-list';
import { PageHeader } from '@/components/page-header';

export default function PendingApprovalsPage() {
  const session = useSession();
  const tenantId = session.tenantId as string;

  return (
    <div>
      <PageHeader
        title="Pending Approvals"
        description="Manual journal entries you've been delegated authority to approve."
        backHref="/dashboard"
      />
      <PendingJournalEntriesList tenantId={tenantId} />
    </div>
  );
}
