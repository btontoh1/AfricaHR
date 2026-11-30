import { canApproveJournalEntryAmount } from './journal-entry-approval';

describe('canApproveJournalEntryAmount', () => {
  it('rejects when no delegation exists at all', () => {
    expect(canApproveJournalEntryAmount(null, 100, 'GHS')).toBe(false);
  });

  it('rejects NONE', () => {
    expect(canApproveJournalEntryAmount({ authorityLevel: 'NONE', limitAmount: null, currency: null }, 100, 'GHS')).toBe(
      false,
    );
  });

  it('allows UNLIMITED regardless of amount', () => {
    expect(
      canApproveJournalEntryAmount({ authorityLevel: 'UNLIMITED', limitAmount: null, currency: null }, 1_000_000, 'GHS'),
    ).toBe(true);
  });

  it('allows UP_TO_LIMIT when the amount is within the limit and currency matches', () => {
    expect(
      canApproveJournalEntryAmount({ authorityLevel: 'UP_TO_LIMIT', limitAmount: 5000, currency: 'GHS' }, 5000, 'GHS'),
    ).toBe(true);
  });

  it('rejects UP_TO_LIMIT when the amount exceeds the limit', () => {
    expect(
      canApproveJournalEntryAmount({ authorityLevel: 'UP_TO_LIMIT', limitAmount: 5000, currency: 'GHS' }, 5000.01, 'GHS'),
    ).toBe(false);
  });

  it('rejects UP_TO_LIMIT when the currency does not match, even under the limit', () => {
    expect(
      canApproveJournalEntryAmount({ authorityLevel: 'UP_TO_LIMIT', limitAmount: 5000, currency: 'GHS' }, 100, 'NGN'),
    ).toBe(false);
  });
});
