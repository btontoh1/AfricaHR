import { PrismaService } from '@africahr/platform-database';
import { GlJournalEntryApprovalRepository } from './gl-journal-entry-approval.repository';

describe('GlJournalEntryApprovalRepository', () => {
  let repository: GlJournalEntryApprovalRepository;
  let employeeDelegate: { findFirst: jest.Mock };
  let delegationDelegate: { findFirst: jest.Mock };
  let withTenantContext: jest.Mock;
  let prisma: { employee: typeof employeeDelegate; delegationOfAuthority: typeof delegationDelegate; withTenantContext: jest.Mock };

  beforeEach(() => {
    employeeDelegate = { findFirst: jest.fn() };
    delegationDelegate = { findFirst: jest.fn() };
    withTenantContext = jest.fn((_tenantId, fn) =>
      fn({ employee: employeeDelegate, delegationOfAuthority: delegationDelegate }),
    );
    prisma = { employee: employeeDelegate, delegationOfAuthority: delegationDelegate, withTenantContext };

    repository = new GlJournalEntryApprovalRepository(prisma as unknown as PrismaService);
  });

  describe('findApproverEmployee', () => {
    it('scopes the lookup by tenant and userId, excluding soft-deleted employees', async () => {
      employeeDelegate.findFirst.mockResolvedValue(null);

      await repository.findApproverEmployee('tenant-1', 'user-1');

      expect(employeeDelegate.findFirst).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-1', userId: 'user-1', deletedAt: null },
        select: { id: true, organizationId: true, jobTitle: true },
      });
    });
  });

  describe('findApprovalLimit', () => {
    it('returns null when no delegation exists for that role', async () => {
      delegationDelegate.findFirst.mockResolvedValue(null);

      const result = await repository.findApprovalLimit('tenant-1', 'org-1', 'Director');

      expect(result).toBeNull();
    });

    it('returns null when a delegation exists but names no journal-entry-approval limit', async () => {
      delegationDelegate.findFirst.mockResolvedValue({ id: 'delegation-1', limits: [] });

      const result = await repository.findApprovalLimit('tenant-1', 'org-1', 'Director');

      expect(result).toBeNull();
    });

    it('returns the matching limit, converting the Decimal amount to a number', async () => {
      delegationDelegate.findFirst.mockResolvedValue({
        id: 'delegation-1',
        limits: [
          {
            authorityLevel: 'UP_TO_LIMIT',
            limitAmount: { toNumber: () => 5000 },
            currency: 'GHS',
          },
        ],
      });

      const result = await repository.findApprovalLimit('tenant-1', 'org-1', 'Director');

      expect(delegationDelegate.findFirst).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-1', organizationId: 'org-1', roleName: 'Director', deletedAt: null },
        include: { limits: { where: { decisionType: 'Journal entry approval' } } },
      });
      expect(result).toEqual({ authorityLevel: 'UP_TO_LIMIT', limitAmount: 5000, currency: 'GHS' });
    });
  });
});
