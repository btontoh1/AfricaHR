'use client';

import { useSearchParams } from 'next/navigation';
import { useSession } from '../../../session-provider';
import { DelegationOfAuthorityForm } from '@/features/authority/delegation-of-authority-form';
import { PageHeader } from '@/components/page-header';

export default function NewDelegationOfAuthorityPage() {
  const session = useSession();
  const tenantId = session.tenantId as string;
  const searchParams = useSearchParams();
  const defaultOrganizationId = searchParams.get('organizationId') ?? undefined;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="New delegation of authority"
        description="Define what this role can approve on its own."
        backHref={
          defaultOrganizationId
            ? `/organizations/delegations-of-authority?organizationId=${defaultOrganizationId}`
            : '/organizations/delegations-of-authority'
        }
      />
      <DelegationOfAuthorityForm tenantId={tenantId} defaultOrganizationId={defaultOrganizationId} />
    </div>
  );
}
