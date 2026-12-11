'use client';

import { PageHeader } from '@/components/page-header';
import { useSession } from '../session-provider';

export default function TrainingPage() {
  const session = useSession();

  return (
    <div>
      <PageHeader
        title="Staff Training"
        description="Practice the real tasks your role does in ParotHR, on a safe copy of the app. Nothing here affects real data."
      />
      <iframe
        src={`/training-simulator.html?role=${encodeURIComponent(session.role)}`}
        title="ParotHR staff training simulator"
        className="h-[calc(100vh-220px)] w-full rounded-lg border"
      />
    </div>
  );
}
