import { Badge } from '@/components/ui/badge';
import type { ActionItem } from './types';

export function ActionItemStatusBadge({ item }: { item: ActionItem }) {
  if (item.status === 'DONE') {
    return <Badge variant="success">Done</Badge>;
  }
  if (item.status === 'CANCELLED') {
    return <Badge variant="outline">Cancelled</Badge>;
  }
  return item.isOverdue ? <Badge variant="destructive">Overdue</Badge> : <Badge variant="secondary">Open</Badge>;
}
