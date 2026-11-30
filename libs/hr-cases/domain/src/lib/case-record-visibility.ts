export interface CaseRecordVisibilityInput {
  /** Whether the viewer holds HR_CASE_RECORD_MANAGE (TENANT_ADMIN/HR_MANAGER/PLATFORM_ADMIN). */
  hasManagePermission: boolean;
  /** The viewer's own User id. */
  actorUserId: string;
  /** User ids explicitly granted access to this one case record. */
  grantedUserIds: string[];
}

/**
 * The sensitive-record pattern this module introduces: a record is visible
 * only to HR_CASE_RECORD_MANAGE holders, or to a specific User explicitly
 * named on that one record - nothing else widens access (not UNIT_ADMIN,
 * not the subject employee's manager, not the employee themselves). A
 * later module restricting a different record type (e.g. student records)
 * can copy this same shape rather than share this function directly,
 * since its own grant/permission types will differ - see project memory.
 */
export function canViewCaseRecord(input: CaseRecordVisibilityInput): boolean {
  return input.hasManagePermission || input.grantedUserIds.includes(input.actorUserId);
}
