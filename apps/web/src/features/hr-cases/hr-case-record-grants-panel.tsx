'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Trash2, UserPlus } from 'lucide-react';
import { useAddHrCaseRecordGrant, useRemoveHrCaseRecordGrant } from './queries';
import type { HrCaseRecord } from './types';
import { UserPicker } from '@/features/iam/user-picker';
import { getApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

/**
 * Names additional Users (beyond HR_CASE_RECORD_MANAGE holders) allowed to
 * view this one case record - e.g. the investigating manager for that case
 * (see canViewCaseRecord). Reuses the existing UserPicker/USER_READ
 * endpoint rather than a new one - every holder of HR_CASE_RECORD_MANAGE
 * already holds USER_READ (see system-role.ts).
 */
export function HrCaseRecordGrantsPanel({ tenantId, record }: { tenantId: string; record: HrCaseRecord }) {
  const [granteeUserId, setGranteeUserId] = useState('');
  const addGrant = useAddHrCaseRecordGrant(tenantId, record.id);
  const removeGrant = useRemoveHrCaseRecordGrant(tenantId, record.id);

  async function handleAdd() {
    if (!granteeUserId) return;
    try {
      await addGrant.mutateAsync(granteeUserId);
      setGranteeUserId('');
      toast.success('Access granted');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to grant access'));
    }
  }

  async function handleRemove(userId: string) {
    try {
      await removeGrant.mutateAsync(userId);
      toast.success('Access removed');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to remove access'));
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Access grants</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Only HR admins and the users named below can view this case record.
        </p>
        {record.accessGrants.length > 0 && (
          <ul className="space-y-2">
            {record.accessGrants.map((grant) => (
              <li key={grant.userId} className="flex items-center justify-between rounded-md border border-border p-3">
                <div className="text-sm">
                  <p className="font-medium">{grant.name}</p>
                  <p className="text-muted-foreground">{grant.email}</p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Remove ${grant.name}'s access`}
                  onClick={() => handleRemove(grant.userId)}
                  disabled={removeGrant.isPending}
                >
                  <Trash2 className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <UserPicker value={granteeUserId} onChange={setGranteeUserId} />
          </div>
          <Button type="button" onClick={handleAdd} disabled={!granteeUserId || addGrant.isPending}>
            <UserPlus className="size-4" />
            Grant access
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
