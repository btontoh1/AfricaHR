'use client';

import { use } from 'react';
import { useSession } from '../../../session-provider';
import { useOrganization } from '@/features/organizations/queries';
import { CompanyWorkspace } from '@/features/company-workspace/company-workspace';
import { PageHeader } from '@/components/page-header';

export default function CompanyWorkspacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const session = useSession();
  const tenantId = session.tenantId as string;
  const { data: organization } = useOrganization(tenantId, id);

  return (
    <div>
      <PageHeader
        title={organization ? `${organization.legalName} — Workspace` : 'Company Workspace'}
        description="Reports, documents, targets, and decisions waiting on you for this company."
        backHref={`/organizations/${id}`}
      />
      <CompanyWorkspace tenantId={tenantId} organizationId={id} />
    </div>
  );
}
