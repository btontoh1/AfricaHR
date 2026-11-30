import { PrismaService } from '@africahr/platform-database';
import { DelegationOfAuthorityRepository } from './delegation-of-authority.repository';

describe('DelegationOfAuthorityRepository', () => {
  let repository: DelegationOfAuthorityRepository;
  let delegationDelegate: {
    create: jest.Mock;
    findFirst: jest.Mock;
    findMany: jest.Mock;
    update: jest.Mock;
  };
  let limitDelegate: { deleteMany: jest.Mock; createMany: jest.Mock; findMany: jest.Mock };
  let organizationDelegate: { findFirst: jest.Mock };
  let withTenantContext: jest.Mock;
  let prisma: {
    delegationOfAuthority: typeof delegationDelegate;
    delegationOfAuthorityLimit: typeof limitDelegate;
    organization: typeof organizationDelegate;
    withTenantContext: jest.Mock;
  };

  beforeEach(() => {
    delegationDelegate = { create: jest.fn(), findFirst: jest.fn(), findMany: jest.fn(), update: jest.fn() };
    limitDelegate = { deleteMany: jest.fn(), createMany: jest.fn(), findMany: jest.fn() };
    organizationDelegate = { findFirst: jest.fn() };
    withTenantContext = jest.fn((_tenantId, fn) =>
      fn({
        delegationOfAuthority: delegationDelegate,
        delegationOfAuthorityLimit: limitDelegate,
        organization: organizationDelegate,
      }),
    );
    prisma = {
      delegationOfAuthority: delegationDelegate,
      delegationOfAuthorityLimit: limitDelegate,
      organization: organizationDelegate,
      withTenantContext,
    };

    repository = new DelegationOfAuthorityRepository(prisma as unknown as PrismaService);
  });

  describe('organizationExistsInTenant', () => {
    it('returns true when visible under that tenant context', async () => {
      organizationDelegate.findFirst.mockResolvedValue({ id: 'org-1' });
      expect(await repository.organizationExistsInTenant('tenant-1', 'org-1')).toBe(true);
    });

    it('returns false when not found', async () => {
      organizationDelegate.findFirst.mockResolvedValue(null);
      expect(await repository.organizationExistsInTenant('tenant-1', 'org-9')).toBe(false);
    });
  });

  describe('create', () => {
    it('creates a delegation scoped to the tenant and organization', async () => {
      delegationDelegate.create.mockResolvedValue({ id: 'delegation-1' });

      await repository.create('tenant-1', 'org-1', 'Director', 'Reviewed annually with the board.', 'actor-1');

      expect(withTenantContext).toHaveBeenCalledWith('tenant-1', expect.any(Function));
      expect(delegationDelegate.create).toHaveBeenCalledWith({
        data: {
          tenantId: 'tenant-1',
          organizationId: 'org-1',
          roleName: 'Director',
          notes: 'Reviewed annually with the board.',
          createdBy: 'actor-1',
          updatedBy: 'actor-1',
        },
      });
    });
  });

  describe('findByRoleName', () => {
    it('scopes the uniqueness lookup by tenant and organization', async () => {
      delegationDelegate.findFirst.mockResolvedValue(null);

      await repository.findByRoleName('tenant-1', 'org-1', 'Director');

      expect(delegationDelegate.findFirst).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-1', organizationId: 'org-1', roleName: 'Director', deletedAt: null },
      });
    });
  });

  describe('setLimits', () => {
    it('replaces the whole limit set in order', async () => {
      limitDelegate.findMany.mockResolvedValue([]);

      await repository.setLimits('tenant-1', 'delegation-1', [
        { decisionType: 'Expenditure approval', authorityLevel: 'UP_TO_LIMIT', limitAmount: 5000, currency: 'GHS' },
        { decisionType: 'Discount approval', authorityLevel: 'NONE' },
      ]);

      expect(limitDelegate.deleteMany).toHaveBeenCalledWith({ where: { delegationId: 'delegation-1' } });
      expect(limitDelegate.createMany).toHaveBeenCalledWith({
        data: [
          expect.objectContaining({ sortOrder: 0, decisionType: 'Expenditure approval', authorityLevel: 'UP_TO_LIMIT' }),
          expect.objectContaining({ sortOrder: 1, decisionType: 'Discount approval', authorityLevel: 'NONE' }),
        ],
      });
    });
  });
});
