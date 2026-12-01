'use client';

import { useSession } from '../../session-provider';
import { MyActionItemsList } from '@/features/action-items/my-action-items-list';
import { PageHeader } from '@/components/page-header';

export default function MyActionItemsPage() {
  const session = useSession();
  const tenantId = session.tenantId as string;

  return (
    <div>
      <PageHeader title="My Actions" description="Follow-ups assigned to you, and their deadlines." />
      <MyActionItemsList tenantId={tenantId} />
    </div>
  );
}
