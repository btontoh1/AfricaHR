'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Plus } from 'lucide-react';
import { useSession } from '../../session-provider';
import { CorrespondenceList } from '@/features/management-reporting/correspondence-list';
import { OrganizationPicker } from '@/features/organizations/organization-picker';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

export default function CorrespondencePage() {
  const session = useSession();
  const tenantId = session.tenantId as string;
  // Matches Permission.MANAGEMENT_REPORTING_MANAGE in system-role.ts
  // (company-level only, same as Action Register/Meeting Minutes).
  const isOrgAdmin = session.role === 'ORG_ADMIN';
  const canManage = session.role === 'TENANT_ADMIN' || isOrgAdmin;
  const router = useRouter();
  const searchParams = useSearchParams();
  const organizationId = isOrgAdmin ? (session.organizationId as string) : searchParams.get('organizationId') ?? '';

  function setOrganizationId(next: string) {
    router.push(next ? `/management-reporting/correspondence?organizationId=${next}` : '/management-reporting/correspondence');
  }

  if (!canManage) {
    return null;
  }

  return (
    <div>
      <PageHeader
        title="Correspondence"
        description="Track notable inbound and outbound correspondence for this company."
        action={
          organizationId ? (
            <Button asChild>
              <Link href={`/management-reporting/correspondence/new?organizationId=${organizationId}`}>
                <Plus className="size-4" />
                New correspondence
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
        <CorrespondenceList tenantId={tenantId} organizationId={organizationId} />
      ) : (
        <p className="text-sm text-muted-foreground">Select a company to view its correspondence log.</p>
      )}
    </div>
  );
}
