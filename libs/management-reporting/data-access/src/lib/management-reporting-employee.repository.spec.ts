import { PrismaService } from '@africahr/platform-database';
import { ManagementReportingEmployeeRepository } from './management-reporting-employee.repository';

describe('ManagementReportingEmployeeRepository', () => {
  let repository: ManagementReportingEmployeeRepository;
  let employeeDelegate: { findFirst: jest.Mock };
  let withTenantContext: jest.Mock;
  let prisma: { employee: typeof employeeDelegate; withTenantContext: jest.Mock };

  beforeEach(() => {
    employeeDelegate = { findFirst: jest.fn() };
    withTenantContext = jest.fn((_tenantId, fn) => fn({ employee: employeeDelegate }));
    prisma = { employee: employeeDelegate, withTenantContext };
    repository = new ManagementReportingEmployeeRepository(prisma as unknown as PrismaService);
  });

  describe('employeeExistsInOrganization', () => {
    it('returns true when the employee belongs to that organization', async () => {
      employeeDelegate.findFirst.mockResolvedValue({ id: 'employee-1' });

      expect(await repository.employeeExistsInOrganization('tenant-1', 'org-1', 'employee-1')).toBe(true);
      expect(withTenantContext).toHaveBeenCalledWith('tenant-1', expect.any(Function));
      expect(employeeDelegate.findFirst).toHaveBeenCalledWith({
        where: { id: 'employee-1', tenantId: 'tenant-1', organizationId: 'org-1', deletedAt: null },
        select: { id: true },
      });
    });

    it('returns false when the employee belongs to a different organization', async () => {
      employeeDelegate.findFirst.mockResolvedValue(null);

      expect(await repository.employeeExistsInOrganization('tenant-1', 'org-1', 'employee-9')).toBe(false);
    });
  });
});
