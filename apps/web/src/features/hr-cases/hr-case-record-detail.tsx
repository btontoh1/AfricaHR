import type { HrCaseRecord } from './types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

/** Read-only - used by the "shared with me" self-service tier, which has no edit or grant-management access. */
export function HrCaseRecordDetail({ record }: { record: HrCaseRecord }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{record.employeeName}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-sm font-medium">Category</p>
          <p className="text-sm text-muted-foreground">{record.category}</p>
        </div>
        <div>
          <p className="text-sm font-medium">Summary</p>
          <p className="text-sm text-muted-foreground">{record.summary}</p>
        </div>
        {record.details && (
          <div>
            <p className="text-sm font-medium">Details</p>
            <p className="whitespace-pre-wrap text-sm text-muted-foreground">{record.details}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
