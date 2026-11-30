'use client';

import { useMyDelegationsOfAuthority } from './queries';
import { DelegationsOfAuthorityTable } from './delegations-of-authority-table';
import { getApiErrorMessage, isNoEmployeeLinkedError } from '@/lib/api-error';
import { EmployeeLinkRequiredState } from '@/components/employee-link-required-state';
import { TableSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';

/**
 * Self-service tier: resolves the viewer's own company server-side (see
 * DelegationOfAuthorityService.listForSelf) instead of a company picker,
 * since a plain EMPLOYEE holds no ORGANIZATION_READ to list companies with.
 * Always read-only - editing is admin-only (see the page).
 */
export function MyDelegationsOfAuthorityList({ tenantId }: { tenantId: string }) {
  const { data: delegations, isLoading, isError, error } = useMyDelegationsOfAuthority(tenantId);

  if (isLoading) {
    return <TableSkeleton />;
  }

  if (isError) {
    if (isNoEmployeeLinkedError(error)) {
      return <EmployeeLinkRequiredState />;
    }
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load delegations of authority')} />;
  }

  return <DelegationsOfAuthorityTable tenantId={tenantId} delegations={delegations ?? []} canManage={false} />;
}
