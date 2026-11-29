'use client';

import type { KpiDashboardWeek } from './types';

const WIDTH = 96;
const HEIGHT = 28;
const PADDING = 3;

/**
 * A minimal single-hue trend line - no axes or gridlines, by sparkline
 * convention. The actual value and its status color live in KpiScoreBadge
 * next to this, so the line never has to carry meaning alone; it only
 * shows shape/direction. Weeks with no score (nothing submitted, or
 * nothing counted that week) are skipped rather than plotted as zero.
 */
export function KpiSparkline({ weeks }: { weeks: KpiDashboardWeek[] }) {
  const points = weeks.filter((week): week is KpiDashboardWeek & { score: number } => week.score != null);

  if (points.length === 0) {
    return <span className="text-xs text-muted-foreground">No data yet</span>;
  }

  if (points.length === 1) {
    return <span className="text-xs text-muted-foreground">Only one week so far</span>;
  }

  const scores = points.map((point) => point.score);
  const min = Math.min(...scores);
  const max = Math.max(...scores);
  const range = max - min || 1;
  const stepX = (WIDTH - PADDING * 2) / (points.length - 1);

  const coords = points.map((point, index) => {
    const x = PADDING + index * stepX;
    const y = HEIGHT - PADDING - ((point.score - min) / range) * (HEIGHT - PADDING * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const summary = points.map((point) => `${point.weekStart}: ${point.score.toFixed(1)}%`).join(', ');

  return (
    <svg
      width={WIDTH}
      height={HEIGHT}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="text-muted-foreground"
      role="img"
      aria-label={summary}
    >
      <title>{summary}</title>
      <polyline
        points={coords.join(' ')}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
