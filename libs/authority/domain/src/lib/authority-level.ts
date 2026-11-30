// Plain string-union (not a TS `enum`), same reasoning as the other domain
// string-unions in this codebase: stays structurally interchangeable with
// Prisma's generated DelegationAuthorityLevel without casts at the boundary.
export const DelegationAuthorityLevel = {
  // Cannot approve this decision type at all - must escalate to someone who can.
  NONE: 'NONE',
  // Can approve up to (and including) the paired limitAmount/currency.
  UP_TO_LIMIT: 'UP_TO_LIMIT',
  // Can approve with no monetary cap.
  UNLIMITED: 'UNLIMITED',
} as const;

export type DelegationAuthorityLevel =
  (typeof DelegationAuthorityLevel)[keyof typeof DelegationAuthorityLevel];

export interface DelegationLimitInput {
  authorityLevel: DelegationAuthorityLevel;
  limitAmount?: number | null;
  currency?: string | null;
}

/**
 * Keeps limitAmount/currency unambiguous: present only for UP_TO_LIMIT, and
 * required (both, and a positive amount) when it is present - a NONE or
 * UNLIMITED row with a stray amount would otherwise leave a reader guessing
 * whether it was ever meant to apply.
 */
export function isValidDelegationLimit(input: DelegationLimitInput): boolean {
  if (input.authorityLevel === DelegationAuthorityLevel.UP_TO_LIMIT) {
    return input.limitAmount != null && input.limitAmount > 0 && Boolean(input.currency);
  }
  return input.limitAmount == null && !input.currency;
}
