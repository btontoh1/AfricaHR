'use client';

import { PageHeader } from '@/components/page-header';

export default function TrainingPage() {
  return (
    <div>
      <PageHeader
        title="Staff Training"
        description="Practice the real tasks your role does in ParotHR, on a safe copy of the app. Nothing here affects real data."
      />
      <iframe
        src="/training-simulator.html"
        title="ParotHR staff training simulator"
        className="h-[calc(100vh-220px)] w-full rounded-lg border"
      />
    </div>
  );
}
