import { computeWeightedScore } from './weighted-score';

describe('computeWeightedScore', () => {
  it('returns null for an empty set', () => {
    expect(computeWeightedScore([])).toBeNull();
  });

  it('returns null when every line is excluded or unanswered', () => {
    expect(
      computeWeightedScore([
        { effectiveWeight: 25, achievementPercent: 90, countsTowardScore: false },
        { effectiveWeight: 15, achievementPercent: undefined, countsTowardScore: true },
      ]),
    ).toBeNull();
  });

  it('computes a simple weighted average', () => {
    const score = computeWeightedScore([
      { effectiveWeight: 50, achievementPercent: 100, countsTowardScore: true },
      { effectiveWeight: 50, achievementPercent: 80, countsTowardScore: true },
    ]);
    expect(score).toBe(90);
  });

  it('re-normalizes when some lines are excluded, rather than treating them as 0', () => {
    const score = computeWeightedScore([
      { effectiveWeight: 25, achievementPercent: 105, countsTowardScore: true },
      { effectiveWeight: 25, achievementPercent: 102.5, countsTowardScore: true },
      { effectiveWeight: 15, achievementPercent: 20, countsTowardScore: false }, // excluded - outside officer's control
    ]);
    // Only the two counted lines (25/25 effective weight) contribute - a
    // straight average of 105 and 102.5, not diluted by the excluded line.
    expect(score).toBeCloseTo(103.75, 5);
  });

  it('ignores lines with no achievement percentage even when they count toward score', () => {
    const score = computeWeightedScore([
      { effectiveWeight: 25, achievementPercent: 100, countsTowardScore: true },
      { effectiveWeight: 25, countsTowardScore: true }, // no achievementPercent entered
    ]);
    expect(score).toBe(100);
  });
});
