export interface ScoredLine {
  /** The line's weight within its own scorecard (0-100) times its assignment's weight across the employee's scorecards (0-100), expressed as a 0-100 share of the employee's overall score. */
  effectiveWeight: number;
  achievementPercent?: number | null;
  countsTowardScore: boolean;
}

/**
 * A weighted average of achievement percentages, re-normalized over only
 * the lines that actually count: excludes lines marked
 * countsTowardScore=false (outside the officer's control) and lines with
 * no achievementPercent entered (free-text-only results can't contribute a
 * number). Returns null when nothing is left to average, rather than a
 * misleading 0.
 */
export function computeWeightedScore(lines: ScoredLine[]): number | null {
  const countable = lines.filter((line) => line.countsTowardScore && line.achievementPercent != null);
  const totalWeight = countable.reduce((sum, line) => sum + line.effectiveWeight, 0);
  if (totalWeight <= 0) {
    return null;
  }
  const weightedSum = countable.reduce(
    (sum, line) => sum + line.effectiveWeight * (line.achievementPercent as number),
    0,
  );
  return weightedSum / totalWeight;
}
