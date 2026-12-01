'use client';

import { use } from 'react';
import { useSession } from '../../../session-provider';
import { useActionItem } from '@/features/action-items/queries';
import { ActionItemForm } from '@/features/action-items/action-item-form';
import { PageHeader } from '@/components/page-header';
import { CardSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { getApiErrorMessage } from '@/lib/api-error';

export default function EditActionItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const session = useSession();
  const tenantId = session.tenantId as string;
  const { data: item, isLoading, isError, error } = useActionItem(tenantId, id);

  if (isLoading) {
    return <CardSkeleton />;
  }

  if (isError || !item) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load action item')} />;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Action item"
        description={item.title}
        backHref={`/action-items?organizationId=${item.organizationId}`}
      />
      <ActionItemForm tenantId={tenantId} organizationId={item.organizationId} item={item} />
    </div>
  );
}
