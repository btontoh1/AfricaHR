import { canViewCaseRecord } from './case-record-visibility';

describe('canViewCaseRecord', () => {
  it('allows an HR_CASE_RECORD_MANAGE holder regardless of grants', () => {
    expect(
      canViewCaseRecord({ hasManagePermission: true, actorUserId: 'user-1', grantedUserIds: [] }),
    ).toBe(true);
  });

  it('allows a user explicitly granted access even without the permission', () => {
    expect(
      canViewCaseRecord({ hasManagePermission: false, actorUserId: 'user-2', grantedUserIds: ['user-2'] }),
    ).toBe(true);
  });

  it('rejects a user with neither the permission nor a grant', () => {
    expect(
      canViewCaseRecord({ hasManagePermission: false, actorUserId: 'user-3', grantedUserIds: ['user-2'] }),
    ).toBe(false);
  });

  it('rejects an empty grant list without the permission', () => {
    expect(
      canViewCaseRecord({ hasManagePermission: false, actorUserId: 'user-1', grantedUserIds: [] }),
    ).toBe(false);
  });
});
