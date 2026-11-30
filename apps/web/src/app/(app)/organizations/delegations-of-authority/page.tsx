'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Plus } from 'lucide-react';
import { useSession } from '../../session-provider';
import { DelegationsOfAuthorityList } from '@/features/authority/delegations-of-authority-list';
import { MyDelegationsOfAuthorityList } from '@/features/authority/my-delegations-of-authority-list';
import { OrganizationPicker } from '@/features/organizations/organization-picker';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

export default function DelegationsOfAuthorityPage() {
  const session = useSession();
  const tenantId = session.tenantId as string;
  const canManage = session.role === 'TENANT_ADMIN' || session.role === 'HR_MANAGER';
  const router = useRouter();
  const searchParams = useSearchParams();
  const organizationId = searchParams.get('organizationId') ?? '';

  function setOrganizationId(next: string) {
    router.push(next ? `/organizations/delegations-of-authority?organizationId=${next}` : '/organizations/delegations-of-authority');
  }

  return (
    <div>
      <PageHeader
        title="Delegation of Authority"
        description="Document what each role can approve on its own, and up to what limit, for each company."
        action={
          canManage && organizationId ? (
            <Button asChild>
              <Link href={`/organizations/delegations-of-authority/new?organizationId=${organizationId}`}>
                <Plus className="size-4" />
                New delegation
              </Link>
            </Button>
          ) : undefined
        }
      />
      {canManage ? (
        <>
          <div className="mb-6 max-w-xs space-y-1.5">
            <Label>Company</Label>
            <OrganizationPicker tenantId={tenantId} value={organizationId} onChange={setOrganizationId} />
          </div>
          {organizationId ? (
            <DelegationsOfAuthorityList tenantId={tenantId} organizationId={organizationId} canManage={canManage} />
          ) : (
            <p className="text-sm text-muted-foreground">Select a company to view its delegations of authority.</p>
          )}
        </>
      ) : (
        // A plain employee holds no ORGANIZATION_READ to pick a company
        // with - this resolves their own company server-side instead (see
        // MyDelegationsOfAuthorityList).
        <MyDelegationsOfAuthorityList tenantId={tenantId} />
      )}
    </div>
  );
}
