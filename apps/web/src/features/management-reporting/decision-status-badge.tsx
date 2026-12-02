import { Badge } from '@/components/ui/badge';
import type { Decision } from './types';

export function DecisionStatusBadge({ decision }: { decision: Decision }) {
  if (decision.status === 'DONE') {
    return <Badge variant="success">Done</Badge>;
  }
  return decision.isOverdue ? <Badge variant="destructive">Overdue</Badge> : <Badge variant="secondary">Open</Badge>;
}
