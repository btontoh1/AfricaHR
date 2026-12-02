import { Badge } from '@/components/ui/badge';
import type { Correspondence } from './types';

export function CorrespondenceStatusBadge({ correspondence }: { correspondence: Correspondence }) {
  return correspondence.status === 'CLOSED' ? (
    <Badge variant="success">Closed</Badge>
  ) : (
    <Badge variant="secondary">Open</Badge>
  );
}
