const WEIGHT_TOTAL = 100;
const EPSILON = 0.01;

/** Rounds to 2dp before summing so repeated 0.1-level inputs don't accumulate floating-point drift. */
export function sumWeights(weights: number[]): number {
  const total = weights.reduce((sum, weight) => sum + Math.round(weight * 100) / 100, 0);
  return Math.round(total * 100) / 100;
}

/**
 * A KpiScorecardTemplate's lines, and an employee's KpiScorecardAssignments,
 * must each sum to exactly 100 - see those models' own doc comments. Empty
 * is never valid: a template with no lines, or an employee with no
 * assignments, hasn't actually been given a scorecard yet.
 */
export function isValidWeightSet(weights: number[]): boolean {
  if (weights.length === 0) {
    return false;
  }
  return Math.abs(sumWeights(weights) - WEIGHT_TOTAL) < EPSILON;
}
