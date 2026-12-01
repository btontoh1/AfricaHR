'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Plus } from 'lucide-react';
import { useSession } from '../session-provider';
import { ActionItemsList } from '@/features/action-items/action-items-list';
import { OrganizationPicker } from '@/features/organizations/organization-picker';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

export default function ActionItemsPage() {
  const session = useSession();
  const tenantId = session.tenantId as string;
  // Matches Permission.ACTION_ITEM_MANAGE in system-role.ts (company-level
  // only for now - see docs/josh-group-connect-roadmap.md).
  const isOrgAdmin = session.role === 'ORG_ADMIN';
  const canManage = session.role === 'TENANT_ADMIN' || isOrgAdmin;
  const router = useRouter();
  const searchParams = useSearchParams();
  // ORG_ADMIN can only ever manage their own company's action items -
  // assertOrganizationScope enforces this server-side too, so there's
  // nothing to pick here, same as Company Workspace's nav entry.
  const organizationId = isOrgAdmin ? (session.organizationId as string) : searchParams.get('organizationId') ?? '';

  function setOrganizationId(next: string) {
    router.push(next ? `/action-items?organizationId=${next}` : '/action-items');
  }

  if (!canManage) {
    return null;
  }

  return (
    <div>
      <PageHeader
        title="Action Register"
        description="Track requests, responsible officers, and deadlines for this company."
        action={
          organizationId ? (
            <Button asChild>
              <Link href={`/action-items/new?organizationId=${organizationId}`}>
                <Plus className="size-4" />
                New action item
              </Link>
            </Button>
          ) : undefined
        }
      />
      {!isOrgAdmin && (
        <div className="mb-6 max-w-xs space-y-1.5">
          <Label>Company</Label>
          <OrganizationPicker tenantId={tenantId} value={organizationId} onChange={setOrganizationId} />
        </div>
      )}
      {organizationId ? (
        <ActionItemsList tenantId={tenantId} organizationId={organizationId} />
      ) : (
        <p className="text-sm text-muted-foreground">Select a company to view its action register.</p>
      )}
    </div>
  );
}
