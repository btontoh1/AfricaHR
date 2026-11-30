import { DelegationAuthorityLevel, isValidDelegationLimit } from './authority-level';

describe('isValidDelegationLimit', () => {
  it('accepts UP_TO_LIMIT with a positive amount and currency', () => {
    expect(
      isValidDelegationLimit({ authorityLevel: DelegationAuthorityLevel.UP_TO_LIMIT, limitAmount: 500, currency: 'GHS' }),
    ).toBe(true);
  });

  it('rejects UP_TO_LIMIT missing an amount', () => {
    expect(
      isValidDelegationLimit({ authorityLevel: DelegationAuthorityLevel.UP_TO_LIMIT, limitAmount: null, currency: 'GHS' }),
    ).toBe(false);
  });

  it('rejects UP_TO_LIMIT missing a currency', () => {
    expect(
      isValidDelegationLimit({ authorityLevel: DelegationAuthorityLevel.UP_TO_LIMIT, limitAmount: 500, currency: null }),
    ).toBe(false);
  });

  it('rejects UP_TO_LIMIT with a zero or negative amount', () => {
    expect(
      isValidDelegationLimit({ authorityLevel: DelegationAuthorityLevel.UP_TO_LIMIT, limitAmount: 0, currency: 'GHS' }),
    ).toBe(false);
  });

  it('accepts NONE with no amount or currency', () => {
    expect(isValidDelegationLimit({ authorityLevel: DelegationAuthorityLevel.NONE })).toBe(true);
  });

  it('accepts UNLIMITED with no amount or currency', () => {
    expect(isValidDelegationLimit({ authorityLevel: DelegationAuthorityLevel.UNLIMITED })).toBe(true);
  });

  it('rejects NONE with a stray amount', () => {
    expect(
      isValidDelegationLimit({ authorityLevel: DelegationAuthorityLevel.NONE, limitAmount: 100, currency: 'GHS' }),
    ).toBe(false);
  });

  it('rejects UNLIMITED with a stray amount', () => {
    expect(
      isValidDelegationLimit({ authorityLevel: DelegationAuthorityLevel.UNLIMITED, limitAmount: 100, currency: 'GHS' }),
    ).toBe(false);
  });
});
