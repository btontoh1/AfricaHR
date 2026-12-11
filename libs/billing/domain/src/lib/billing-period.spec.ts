import { isDueForInvoicing, isExpiringSoon, nextBillingPeriod } from './billing-period';

describe('nextBillingPeriod', () => {
  it('advances the period by one calendar month by default', () => {
    const { start, end } = nextBillingPeriod(new Date('2026-08-01T00:00:00.000Z'));
    expect(start.toISOString()).toBe('2026-08-01T00:00:00.000Z');
    expect(end.toISOString()).toBe('2026-09-01T00:00:00.000Z');
  });

  it('advances the period by one calendar month for MONTHLY', () => {
    const { end } = nextBillingPeriod(new Date('2026-08-01T00:00:00.000Z'), 'MONTHLY');
    expect(end.toISOString()).toBe('2026-09-01T00:00:00.000Z');
  });

  it('advances the period by twelve calendar months for ANNUAL', () => {
    const { start, end } = nextBillingPeriod(new Date('2026-08-01T00:00:00.000Z'), 'ANNUAL');
    expect(start.toISOString()).toBe('2026-08-01T00:00:00.000Z');
    expect(end.toISOString()).toBe('2027-08-01T00:00:00.000Z');
  });
});

describe('isExpiringSoon', () => {
  const now = new Date('2026-08-01T00:00:00.000Z');

  it('is true when the period ends within the window', () => {
    expect(isExpiringSoon(new Date('2026-08-05T00:00:00.000Z'), now, 7)).toBe(true);
  });

  it('is false when the period ends beyond the window', () => {
    expect(isExpiringSoon(new Date('2026-08-20T00:00:00.000Z'), now, 7)).toBe(false);
  });

  it('is false once the period has already lapsed', () => {
    expect(isExpiringSoon(new Date('2026-07-25T00:00:00.000Z'), now, 7)).toBe(false);
  });
});

describe('isDueForInvoicing', () => {
  const now = new Date('2026-08-01T00:00:00.000Z');

  it('is false while the period is still open', () => {
    expect(isDueForInvoicing(new Date('2026-08-05T00:00:00.000Z'), now)).toBe(false);
  });

  it('is true the moment the period ends', () => {
    expect(isDueForInvoicing(new Date('2026-08-01T00:00:00.000Z'), now)).toBe(true);
  });

  it('is true once the period has already lapsed', () => {
    expect(isDueForInvoicing(new Date('2026-07-25T00:00:00.000Z'), now)).toBe(true);
  });
});
