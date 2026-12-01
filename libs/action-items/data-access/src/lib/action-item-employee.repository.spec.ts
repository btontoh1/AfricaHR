import { PrismaService } from '@africahr/platform-database';
import { ActionItemEmployeeRepository } from './action-item-employee.repository';

describe('ActionItemEmployeeRepository', () => {
  let repository: ActionItemEmployeeRepository;
  let employeeDelegate: { findFirst: jest.Mock };
  let withTenantContext: jest.Mock;
  let prisma: { employee: typeof employeeDelegate; withTenantContext: jest.Mock };

  beforeEach(() => {
    employeeDelegate = { findFirst: jest.fn() };
    withTenantContext = jest.fn((_tenantId, fn) => fn({ employee: employeeDelegate }));
    prisma = { employee: employeeDelegate, withTenantContext };
    repository = new ActionItemEmployeeRepository(prisma as unknown as PrismaService);
  });

  it('resolves the caller employee by user id, scoped to the tenant', async () => {
    employeeDelegate.findFirst.mockResolvedValue({
      id: 'employee-1',
      organizationId: 'org-1',
      firstName: 'Ama',
      lastName: 'Owusu',
    });

    const result = await repository.findByUserId('tenant-1', 'user-1');

    expect(withTenantContext).toHaveBeenCalledWith('tenant-1', expect.any(Function));
    expect(employeeDelegate.findFirst).toHaveBeenCalledWith({
      where: { tenantId: 'tenant-1', userId: 'user-1', deletedAt: null },
      select: { id: true, organizationId: true, firstName: true, lastName: true },
    });
    expect(result).toEqual({ id: 'employee-1', organizationId: 'org-1', firstName: 'Ama', lastName: 'Owusu' });
  });

  it('returns null when the caller has no linked employee record', async () => {
    employeeDelegate.findFirst.mockResolvedValue(null);

    await expect(repository.findByUserId('tenant-1', 'user-9')).resolves.toBeNull();
  });
});
