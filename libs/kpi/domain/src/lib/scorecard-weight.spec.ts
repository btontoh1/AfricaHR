import { isValidWeightSet, sumWeights } from './scorecard-weight';

describe('sumWeights', () => {
  it('sums a set of weights', () => {
    expect(sumWeights([25, 25, 15, 10, 10, 15])).toBe(100);
  });

  it('is not thrown off by floating-point-prone fractional weights', () => {
    expect(sumWeights([33.3, 33.3, 33.4])).toBe(100);
  });

  it('returns 0 for an empty set', () => {
    expect(sumWeights([])).toBe(0);
  });
});

describe('isValidWeightSet', () => {
  it('accepts a set that sums to exactly 100', () => {
    expect(isValidWeightSet([25, 25, 15, 10, 10, 15])).toBe(true);
  });

  it('accepts a single 100 weight', () => {
    expect(isValidWeightSet([100])).toBe(true);
  });

  it('accepts a split like the HR/Administration combined-role example', () => {
    expect(isValidWeightSet([60, 40])).toBe(true);
  });

  it('rejects a set that sums to less than 100', () => {
    expect(isValidWeightSet([25, 25, 15, 10, 10, 10])).toBe(false);
  });

  it('rejects a set that sums to more than 100', () => {
    expect(isValidWeightSet([25, 25, 15, 10, 10, 20])).toBe(false);
  });

  it('rejects an empty set', () => {
    expect(isValidWeightSet([])).toBe(false);
  });
});
