import { Badge } from '@/components/ui/badge';
import type { ReviewCycleType } from './types';

/** Omitted entirely for STANDARD - the overwhelming default doesn't need a visual flag, only the exception does. */
export function ReviewCycleTypeBadge({ type }: { type: ReviewCycleType }) {
  if (type !== 'PROBATION') {
    return null;
  }
  return <Badge variant="outline">Probation</Badge>;
}
