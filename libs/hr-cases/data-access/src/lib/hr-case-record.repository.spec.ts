import { PrismaService } from '@africahr/platform-database';
import { HrCaseRecordRepository } from './hr-case-record.repository';

describe('HrCaseRecordRepository', () => {
  let repository: HrCaseRecordRepository;
  let caseDelegate: {
    create: jest.Mock;
    findFirst: jest.Mock;
    findMany: jest.Mock;
    update: jest.Mock;
  };
  let grantDelegate: { create: jest.Mock; deleteMany: jest.Mock };
  let employeeDelegate: { findFirst: jest.Mock };
  let userDelegate: { findMany: jest.Mock };
  let withTenantContext: jest.Mock;
  let prisma: {
    hrCaseRecord: typeof caseDelegate;
    hrCaseRecordAccessGrant: typeof grantDelegate;
    employee: typeof employeeDelegate;
    user: typeof userDelegate;
    withTenantContext: jest.Mock;
  };

  beforeEach(() => {
    caseDelegate = { create: jest.fn(), findFirst: jest.fn(), findMany: jest.fn(), update: jest.fn() };
    grantDelegate = { create: jest.fn(), deleteMany: jest.fn() };
    employeeDelegate = { findFirst: jest.fn() };
    userDelegate = { findMany: jest.fn() };
    withTenantContext = jest.fn((_tenantId, fn) =>
      fn({
        hrCaseRecord: caseDelegate,
        hrCaseRecordAccessGrant: grantDelegate,
        employee: employeeDelegate,
        user: userDelegate,
      }),
    );
    prisma = {
      hrCaseRecord: caseDelegate,
      hrCaseRecordAccessGrant: grantDelegate,
      employee: employeeDelegate,
      user: userDelegate,
      withTenantContext,
    };

    repository = new HrCaseRecordRepository(prisma as unknown as PrismaService);
  });

  describe('create', () => {
    it('creates a case record scoped to the tenant and employee', async () => {
      caseDelegate.create.mockResolvedValue({ id: 'case-1' });

      await repository.create('tenant-1', 'employee-1', 'Grievance', 'Summary text', 'Details text', 'actor-1');

      expect(withTenantContext).toHaveBeenCalledWith('tenant-1', expect.any(Function));
      expect(caseDelegate.create).toHaveBeenCalledWith({
        data: {
          tenantId: 'tenant-1',
          employeeId: 'employee-1',
          category: 'Grievance',
          summary: 'Summary text',
          details: 'Details text',
          createdBy: 'actor-1',
          updatedBy: 'actor-1',
        },
      });
    });
  });

  describe('findById', () => {
    it('excludes soft-deleted records and includes employee + grants', async () => {
      caseDelegate.findFirst.mockResolvedValue(null);

      await repository.findById('tenant-1', 'case-1');

      expect(caseDelegate.findFirst).toHaveBeenCalledWith({
        where: { id: 'case-1', tenantId: 'tenant-1', deletedAt: null },
        include: { employee: { select: { id: true, firstName: true, lastName: true } }, accessGrants: true },
      });
    });
  });

  describe('listForGrantee', () => {
    it('filters by a matching access grant for the given user', async () => {
      caseDelegate.findMany.mockResolvedValue([]);

      await repository.listForGrantee('tenant-1', 'user-1');

      expect(caseDelegate.findMany).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-1', deletedAt: null, accessGrants: { some: { granteeUserId: 'user-1' } } },
        include: { employee: { select: { id: true, firstName: true, lastName: true } }, accessGrants: true },
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('employeeExistsInTenant', () => {
    it('returns true when visible under that tenant context', async () => {
      employeeDelegate.findFirst.mockResolvedValue({ id: 'employee-1' });
      expect(await repository.employeeExistsInTenant('tenant-1', 'employee-1')).toBe(true);
    });

    it('returns false when not found', async () => {
      employeeDelegate.findFirst.mockResolvedValue(null);
      expect(await repository.employeeExistsInTenant('tenant-1', 'employee-9')).toBe(false);
    });
  });

  describe('findUsersByIds', () => {
    it('returns an empty array without querying for an empty id list', async () => {
      expect(await repository.findUsersByIds('tenant-1', [])).toEqual([]);
      expect(withTenantContext).not.toHaveBeenCalled();
    });

    it('scopes the lookup by tenant and the given ids', async () => {
      userDelegate.findMany.mockResolvedValue([]);

      await repository.findUsersByIds('tenant-1', ['user-1', 'user-2']);

      expect(userDelegate.findMany).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-1', id: { in: ['user-1', 'user-2'] }, deletedAt: null },
        select: { id: true, firstName: true, lastName: true, email: true },
      });
    });
  });
});
