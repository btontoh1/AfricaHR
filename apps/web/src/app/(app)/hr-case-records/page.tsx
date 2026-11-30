'use client';

import Link from 'next/link';
import { Plus } from 'lucide-react';
import { useSession } from '../session-provider';
import { HrCaseRecordsList } from '@/features/hr-cases/hr-case-records-list';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';

export default function HrCaseRecordsPage() {
  const session = useSession();
  const tenantId = session.tenantId as string;

  return (
    <div>
      <PageHeader
        title="HR Case Records"
        description="Confidential grievances, disciplinary matters, and investigations."
        action={
          <Button asChild>
            <Link href="/hr-case-records/new">
              <Plus className="size-4" />
              New case record
            </Link>
          </Button>
        }
      />
      <HrCaseRecordsList tenantId={tenantId} />
    </div>
  );
}
