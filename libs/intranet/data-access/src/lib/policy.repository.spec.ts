import { PrismaService } from '@africahr/platform-database';
import { PolicyRepository } from './policy.repository';

describe('PolicyRepository', () => {
  let repository: PolicyRepository;
  let policyDelegate: { findFirst: jest.Mock; findMany: jest.Mock; create: jest.Mock; update: jest.Mock };
  let organizationDelegate: { findFirst: jest.Mock };
  let organizationUnitDelegate: { findFirst: jest.Mock };
  let employeeDelegate: { findFirst: jest.Mock };
  let withTenantContext: jest.Mock;
  let prisma: {
    policy: typeof policyDelegate;
    organization: typeof organizationDelegate;
    organizationUnit: typeof organizationUnitDelegate;
    employee: typeof employeeDelegate;
    withTenantContext: jest.Mock;
  };

  const OWNER_INCLUDE = { owner: { select: { id: true, firstName: true, lastName: true } } };

  beforeEach(() => {
    policyDelegate = { findFirst: jest.fn(), findMany: jest.fn(), create: jest.fn(), update: jest.fn() };
    organizationDelegate = { findFirst: jest.fn() };
    organizationUnitDelegate = { findFirst: jest.fn() };
    employeeDelegate = { findFirst: jest.fn() };
    withTenantContext = jest.fn((_tenantId, fn) =>
      fn({
        policy: policyDelegate,
        organization: organizationDelegate,
        organizationUnit: organizationUnitDelegate,
        employee: employeeDelegate,
      }),
    );
    prisma = {
      policy: policyDelegate,
      organization: organizationDelegate,
      organizationUnit: organizationUnitDelegate,
      employee: employeeDelegate,
      withTenantContext,
    };

    repository = new PolicyRepository(prisma as unknown as PrismaService);
  });

  describe('create', () => {
    it('writes every field, including the optional ones', async () => {
      policyDelegate.create.mockResolvedValue({ id: 'policy-1' });

      await repository.create({
        tenantId: 'tenant-1',
        title: 'Leave Policy',
        folder: 'Leave',
        storageKey: 'policies/tenant-1/leave.pdf',
        fileName: 'leave.pdf',
        version: 1,
        audienceScope: 'TENANT',
        ownerEmployeeId: 'employee-1',
        reviewDate: new Date('2027-01-01T00:00:00.000Z'),
        createdBy: 'actor-1',
      });

      expect(withTenantContext).toHaveBeenCalledWith('tenant-1', expect.any(Function));
      expect(policyDelegate.create).toHaveBeenCalledWith({
        data: {
          tenantId: 'tenant-1',
          title: 'Leave Policy',
          folder: 'Leave',
          storageKey: 'policies/tenant-1/leave.pdf',
          fileName: 'leave.pdf',
          version: 1,
          supersedesId: undefined,
          audienceScope: 'TENANT',
          organizationId: undefined,
          organizationUnitId: undefined,
          ownerEmployeeId: 'employee-1',
          reviewDate: new Date('2027-01-01T00:00:00.000Z'),
          createdBy: 'actor-1',
          updatedBy: 'actor-1',
        },
        include: OWNER_INCLUDE,
      });
    });
  });

  describe('update', () => {
    it('writes only ownerEmployeeId/reviewDate/updatedBy, with the owner include', async () => {
      policyDelegate.update.mockResolvedValue({ id: 'policy-1' });

      await repository.update('tenant-1', 'policy-1', { ownerEmployeeId: 'employee-2', reviewDate: null, updatedBy: 'actor-1' });

      expect(policyDelegate.update).toHaveBeenCalledWith({
        where: { id: 'policy-1' },
        data: { ownerEmployeeId: 'employee-2', reviewDate: null, updatedBy: 'actor-1' },
        include: OWNER_INCLUDE,
      });
    });
  });

  describe('softDelete', () => {
    it('sets deletedAt and updatedBy, with the owner include', async () => {
      policyDelegate.update.mockResolvedValue({ id: 'policy-1' });

      await repository.softDelete('tenant-1', 'policy-1', 'actor-1');

      expect(policyDelegate.update).toHaveBeenCalledWith({
        where: { id: 'policy-1' },
        data: { deletedAt: expect.any(Date), updatedBy: 'actor-1' },
        include: OWNER_INCLUDE,
      });
    });
  });

  describe('employeeExistsInTenant', () => {
    it('returns true when found under that tenant context', async () => {
      employeeDelegate.findFirst.mockResolvedValue({ id: 'employee-1' });
      expect(await repository.employeeExistsInTenant('tenant-1', 'employee-1')).toBe(true);
    });

    it('returns false when not found', async () => {
      employeeDelegate.findFirst.mockResolvedValue(null);
      expect(await repository.employeeExistsInTenant('tenant-1', 'employee-9')).toBe(false);
    });
  });

  describe('listVisibleTo', () => {
    it('includes an ORGANIZATION_UNIT clause only when the employee has a unit', async () => {
      policyDelegate.findMany.mockResolvedValue([]);

      await repository.listVisibleTo('tenant-1', { organizationId: 'org-1', organizationUnitId: null });

      const call = policyDelegate.findMany.mock.calls[0][0];
      expect(call.where.OR).toEqual([
        { audienceScope: 'TENANT' },
        { audienceScope: 'ORGANIZATION', organizationId: 'org-1' },
      ]);
    });

    it('adds the ORGANIZATION_UNIT clause when the employee has a unit', async () => {
      policyDelegate.findMany.mockResolvedValue([]);

      await repository.listVisibleTo('tenant-1', { organizationId: 'org-1', organizationUnitId: 'unit-1' });

      const call = policyDelegate.findMany.mock.calls[0][0];
      expect(call.where.OR).toEqual([
        { audienceScope: 'TENANT' },
        { audienceScope: 'ORGANIZATION', organizationId: 'org-1' },
        { audienceScope: 'ORGANIZATION_UNIT', organizationUnitId: 'unit-1' },
      ]);
    });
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

  describe('organizationUnitExistsInTenant', () => {
    it('returns true when visible under that tenant context', async () => {
      organizationUnitDelegate.findFirst.mockResolvedValue({ id: 'unit-1' });
      expect(await repository.organizationUnitExistsInTenant('tenant-1', 'unit-1')).toBe(true);
    });

    it('returns false when not found', async () => {
      organizationUnitDelegate.findFirst.mockResolvedValue(null);
      expect(await repository.organizationUnitExistsInTenant('tenant-1', 'unit-9')).toBe(false);
    });
  });
});
