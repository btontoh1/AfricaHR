import { PrismaService } from '@africahr/platform-database';
import { IntranetEmployeeRepository } from './intranet-employee.repository';

describe('IntranetEmployeeRepository', () => {
  let repository: IntranetEmployeeRepository;
  let delegate: { findFirst: jest.Mock; findMany: jest.Mock };
  let withTenantContext: jest.Mock;
  let prisma: { employee: typeof delegate; withTenantContext: jest.Mock };

  beforeEach(() => {
    delegate = { findFirst: jest.fn(), findMany: jest.fn() };
    withTenantContext = jest.fn((_tenantId, fn) => fn({ employee: delegate }));
    prisma = { employee: delegate, withTenantContext };

    repository = new IntranetEmployeeRepository(prisma as unknown as PrismaService);
  });

  it('findByUserId selects the org/unit/manager fields audience targeting and team reports need', async () => {
    delegate.findFirst.mockResolvedValue({ id: 'employee-1' });

    await repository.findByUserId('tenant-1', 'user-1');

    expect(withTenantContext).toHaveBeenCalledWith('tenant-1', expect.any(Function));
    expect(delegate.findFirst).toHaveBeenCalledWith({
      where: { tenantId: 'tenant-1', userId: 'user-1', deletedAt: null },
      select: {
        id: true,
        userId: true,
        organizationId: true,
        organizationUnitId: true,
        managerId: true,
        firstName: true,
        lastName: true,
      },
    });
  });

  it('findById looks up by employee id instead of user id', async () => {
    delegate.findFirst.mockResolvedValue(null);

    const result = await repository.findById('tenant-1', 'employee-1');

    expect(delegate.findFirst).toHaveBeenCalledWith({
      where: { id: 'employee-1', tenantId: 'tenant-1', deletedAt: null },
      select: expect.any(Object),
    });
    expect(result).toBeNull();
  });

  describe('listDirectReportIds', () => {
    it('returns the ids of every employee managed by the given employee', async () => {
      delegate.findMany.mockResolvedValue([{ id: 'employee-2' }, { id: 'employee-3' }]);

      const result = await repository.listDirectReportIds('tenant-1', 'employee-1');

      expect(delegate.findMany).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-1', managerId: 'employee-1', deletedAt: null },
        select: { id: true },
      });
      expect(result).toEqual(['employee-2', 'employee-3']);
    });
  });

  describe('findManyByIds', () => {
    it('returns an empty array without querying when given no ids', async () => {
      const result = await repository.findManyByIds('tenant-1', []);

      expect(result).toEqual([]);
      expect(delegate.findMany).not.toHaveBeenCalled();
    });

    it('looks up names for the given ids', async () => {
      delegate.findMany.mockResolvedValue([{ id: 'employee-2', firstName: 'Kwame', lastName: 'Report' }]);

      const result = await repository.findManyByIds('tenant-1', ['employee-2']);

      expect(delegate.findMany).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-1', id: { in: ['employee-2'] }, deletedAt: null },
        select: { id: true, firstName: true, lastName: true },
      });
      expect(result).toEqual([{ id: 'employee-2', firstName: 'Kwame', lastName: 'Report' }]);
    });
  });
});
