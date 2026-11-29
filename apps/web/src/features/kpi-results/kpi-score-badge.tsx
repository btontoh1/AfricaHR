'use client';

import { Badge } from '@/components/ui/badge';

/** >=90 reads as on-track, 70-89 as watch, below as needs attention - a common default absent a client-specified threshold. */
function variantForScore(score: number): 'success' | 'warning' | 'destructive' {
  if (score >= 90) return 'success';
  if (score >= 70) return 'warning';
  return 'destructive';
}

export function KpiScoreBadge({ score }: { score: number | null | undefined }) {
  if (score == null) {
    return <span className="text-sm text-muted-foreground">—</span>;
  }
  return <Badge variant={variantForScore(score)}>{score.toFixed(1)}%</Badge>;
}
