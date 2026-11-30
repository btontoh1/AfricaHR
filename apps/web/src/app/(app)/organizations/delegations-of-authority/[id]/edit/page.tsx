'use client';

import { use } from 'react';
import { useSession } from '../../../../session-provider';
import { useDelegationOfAuthority } from '@/features/authority/queries';
import { DelegationOfAuthorityForm } from '@/features/authority/delegation-of-authority-form';
import { PageHeader } from '@/components/page-header';
import { CardSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { getApiErrorMessage } from '@/lib/api-error';

export default function EditDelegationOfAuthorityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const session = useSession();
  const tenantId = session.tenantId as string;
  const { data: delegation, isLoading, isError, error } = useDelegationOfAuthority(tenantId, id);

  if (isLoading) {
    return <CardSkeleton />;
  }

  if (isError || !delegation) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load delegation of authority')} />;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Edit delegation of authority"
        description={delegation.roleName}
        backHref={`/organizations/delegations-of-authority?organizationId=${delegation.organizationId}`}
      />
      <DelegationOfAuthorityForm tenantId={tenantId} delegation={delegation} />
    </div>
  );
}
