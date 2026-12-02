import { Badge } from '@/components/ui/badge';
import type { Correspondence } from './types';

export function CorrespondenceDirectionBadge({ correspondence }: { correspondence: Correspondence }) {
  return correspondence.direction === 'INBOUND' ? (
    <Badge variant="secondary">Inbound</Badge>
  ) : (
    <Badge variant="outline">Outbound</Badge>
  );
}
