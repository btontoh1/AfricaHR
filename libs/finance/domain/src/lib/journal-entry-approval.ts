/**
 * The fixed Delegation of Authority decision type this module looks for
 * when deciding whether a non-admin can approve a manual journal entry -
 * an admin sets up a DelegationOfAuthorityLimit row with this exact string
 * to grant a role (matched by Employee.jobTitle - see
 * FinanceApprovalRepository.findApprovalLimit) approval authority, up to
 * whatever amount/currency that row specifies. Decision types are
 * otherwise free text (a tenant's own vocabulary - see
 * DelegationOfAuthorityLimit's own schema comment); this is the one value
 * that has code-level meaning rather than being purely documentary.
 */
export const JOURNAL_ENTRY_APPROVAL_DECISION_TYPE = 'Journal entry approval';

/**
 * Plain string-union, not the authority-domain enum - scope:finance cannot
 * import scope:authority (Nx module boundary), so this is finance's own
 * local copy of the same three values, same reasoning as every other
 * cross-scope domain duplication in this codebase (see hr-cases-domain's
 * canViewCaseRecord doc comment).
 */
export type JournalEntryApprovalAuthorityLevel = 'NONE' | 'UP_TO_LIMIT' | 'UNLIMITED';

export interface JournalEntryApprovalLimitInput {
  authorityLevel: JournalEntryApprovalAuthorityLevel;
  limitAmount: number | null;
  currency: string | null;
}

/**
 * A null limit means no delegation exists for this role/organization/
 * decision type at all - treated the same as an explicit NONE (cannot
 * approve). UP_TO_LIMIT additionally requires the entry's currency to
 * match the limit's exactly; a delegation given in one currency never
 * covers an entry in another.
 */
export function canApproveJournalEntryAmount(
  limit: JournalEntryApprovalLimitInput | null,
  amount: number,
  currency: string,
): boolean {
  if (!limit) {
    return false;
  }
  if (limit.authorityLevel === 'UNLIMITED') {
    return true;
  }
  if (limit.authorityLevel === 'UP_TO_LIMIT') {
    return limit.currency === currency && limit.limitAmount !== null && limit.limitAmount >= amount;
  }
  return false;
}
