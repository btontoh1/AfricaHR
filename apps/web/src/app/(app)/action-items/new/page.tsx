'use client';

import { useSearchParams } from 'next/navigation';
import { useSession } from '../../session-provider';
import { ActionItemForm } from '@/features/action-items/action-item-form';
import { PageHeader } from '@/components/page-header';

export default function NewActionItemPage() {
  const session = useSession();
  const tenantId = session.tenantId as string;
  const searchParams = useSearchParams();
  const organizationId = searchParams.get('organizationId') ?? '';

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="New action item"
        description="Document a follow-up, its responsible officer, and its deadline."
        backHref={organizationId ? `/action-items?organizationId=${organizationId}` : '/action-items'}
      />
      <ActionItemForm tenantId={tenantId} organizationId={organizationId} />
    </div>
  );
}
