import { PrismaService } from '@africahr/platform-database';
import { KpiScorecardAssignmentRepository } from './kpi-scorecard-assignment.repository';

describe('KpiScorecardAssignmentRepository', () => {
  let repository: KpiScorecardAssignmentRepository;
  let assignmentDelegate: { updateMany: jest.Mock; createMany: jest.Mock; findMany: jest.Mock };
  let withTenantContext: jest.Mock;
  let prisma: { kpiScorecardAssignment: typeof assignmentDelegate; withTenantContext: jest.Mock };

  beforeEach(() => {
    assignmentDelegate = { updateMany: jest.fn(), createMany: jest.fn(), findMany: jest.fn() };
    withTenantContext = jest.fn((_tenantId, fn) => fn({ kpiScorecardAssignment: assignmentDelegate }));
    prisma = { kpiScorecardAssignment: assignmentDelegate, withTenantContext };

    repository = new KpiScorecardAssignmentRepository(prisma as unknown as PrismaService);
  });

  describe('listActiveForEmployee', () => {
    it('scopes to the employee and only currently-active assignments', async () => {
      assignmentDelegate.findMany.mockResolvedValue([]);

      await repository.listActiveForEmployee('tenant-1', 'employee-1');

      expect(assignmentDelegate.findMany).toHaveBeenCalledWith({
        where: {
          tenantId: 'tenant-1',
          employeeId: 'employee-1',
          deletedAt: null,
          OR: [{ effectiveTo: null }, { effectiveTo: { gt: expect.any(Date) } }],
        },
        include: { template: true },
      });
    });
  });

  describe('listActiveForEmployeeWithLines', () => {
    it('includes each template with its ordered lines', async () => {
      assignmentDelegate.findMany.mockResolvedValue([]);

      await repository.listActiveForEmployeeWithLines('tenant-1', 'employee-1');

      expect(assignmentDelegate.findMany).toHaveBeenCalledWith({
        where: {
          tenantId: 'tenant-1',
          employeeId: 'employee-1',
          deletedAt: null,
          OR: [{ effectiveTo: null }, { effectiveTo: { gt: expect.any(Date) } }],
        },
        include: { template: { include: { lines: { orderBy: { sortOrder: 'asc' } } } } },
      });
    });
  });

  describe('setForEmployee', () => {
    it('ends the existing active assignments before inserting the new set', async () => {
      assignmentDelegate.findMany.mockResolvedValue([]);

      await repository.setForEmployee(
        'tenant-1',
        'employee-1',
        [
          { templateId: 'template-hr', weight: 60 },
          { templateId: 'template-admin', weight: 40 },
        ],
        'actor-1',
      );

      expect(assignmentDelegate.updateMany).toHaveBeenCalledWith({
        where: {
          tenantId: 'tenant-1',
          employeeId: 'employee-1',
          deletedAt: null,
          OR: [{ effectiveTo: null }, { effectiveTo: { gt: expect.any(Date) } }],
        },
        data: { effectiveTo: expect.any(Date), deletedAt: expect.any(Date), updatedBy: 'actor-1' },
      });
      expect(assignmentDelegate.createMany).toHaveBeenCalledWith({
        data: [
          expect.objectContaining({ templateId: 'template-hr', employeeId: 'employee-1' }),
          expect.objectContaining({ templateId: 'template-admin', employeeId: 'employee-1' }),
        ],
      });
    });
  });
});
