'use client';

import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { DeleteDelegationOfAuthorityDialog } from './delete-delegation-of-authority-dialog';
import { EmptyState } from '@/components/empty-state';
import { TableCard } from '@/components/table-card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { DelegationOfAuthority, DelegationOfAuthorityLimit } from './types';

const AUTHORITY_LEVEL_LABELS: Record<string, string> = {
  NONE: 'Cannot approve',
  UP_TO_LIMIT: 'Up to limit',
  UNLIMITED: 'Unlimited',
};

function LimitSummary({ limit }: { limit: DelegationOfAuthorityLimit }) {
  const detail =
    limit.authorityLevel === 'UP_TO_LIMIT'
      ? `${AUTHORITY_LEVEL_LABELS[limit.authorityLevel]} (${limit.currency} ${limit.limitAmount})`
      : AUTHORITY_LEVEL_LABELS[limit.authorityLevel];
  return (
    <div className="text-sm">
      <span className="font-medium">{limit.decisionType}: </span>
      <span className="text-muted-foreground">{detail}</span>
    </div>
  );
}

/** Presentational - shared by the admin (company-picker-driven) and self-service ("my company") list views. */
export function DelegationsOfAuthorityTable({
  tenantId,
  delegations,
  canManage,
}: {
  tenantId: string;
  delegations: DelegationOfAuthority[];
  canManage: boolean;
}) {
  if (delegations.length === 0) {
    return (
      <EmptyState
        icon={ShieldCheck}
        title="No delegations of authority yet"
        description={
          canManage
            ? 'Document what each role can approve on its own, and up to what limit, above.'
            : 'Nothing has been documented for this company yet.'
        }
      />
    );
  }

  return (
    <TableCard>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Role</TableHead>
            <TableHead>What it can approve</TableHead>
            {canManage && <TableHead className="w-0" />}
          </TableRow>
        </TableHeader>
        <TableBody>
          {delegations.map((delegation) => (
            <TableRow key={delegation.id}>
              <TableCell className="align-top font-medium">
                {canManage ? (
                  <Link
                    href={`/organizations/delegations-of-authority/${delegation.id}/edit`}
                    className="hover:underline"
                  >
                    {delegation.roleName}
                  </Link>
                ) : (
                  delegation.roleName
                )}
                {delegation.notes && <p className="mt-1 text-xs font-normal text-muted-foreground">{delegation.notes}</p>}
              </TableCell>
              <TableCell className="space-y-1">
                {delegation.limits.map((limit) => (
                  <LimitSummary key={limit.id} limit={limit} />
                ))}
              </TableCell>
              {canManage && (
                <TableCell>
                  <DeleteDelegationOfAuthorityDialog tenantId={tenantId} delegation={delegation} />
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableCard>
  );
}
