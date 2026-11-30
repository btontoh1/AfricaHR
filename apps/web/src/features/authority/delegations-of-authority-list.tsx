'use client';

import { useDelegationsOfAuthority } from './queries';
import { DelegationsOfAuthorityTable } from './delegations-of-authority-table';
import { getApiErrorMessage } from '@/lib/api-error';
import { TableSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';

/** Admin tier: a company is picked explicitly (see the page) rather than resolved from the viewer's own employee record. */
export function DelegationsOfAuthorityList({
  tenantId,
  organizationId,
  canManage,
}: {
  tenantId: string;
  organizationId: string;
  canManage: boolean;
}) {
  const { data: delegations, isLoading, isError, error } = useDelegationsOfAuthority(tenantId, organizationId);

  if (isLoading) {
    return <TableSkeleton />;
  }

  if (isError) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load delegations of authority')} />;
  }

  return <DelegationsOfAuthorityTable tenantId={tenantId} delegations={delegations ?? []} canManage={canManage} />;
}
