import { PrismaService } from '@africahr/platform-database';
import { KpiWeeklySubmissionRepository } from './kpi-weekly-submission.repository';

describe('KpiWeeklySubmissionRepository', () => {
  let repository: KpiWeeklySubmissionRepository;
  let submissionDelegate: { upsert: jest.Mock; findFirst: jest.Mock; findFirstOrThrow: jest.Mock; findMany: jest.Mock };
  let resultLineDelegate: { deleteMany: jest.Mock; createMany: jest.Mock };
  let prisma: {
    kpiWeeklySubmission: typeof submissionDelegate;
    kpiResultLine: typeof resultLineDelegate;
    withTenantContext: jest.Mock;
  };

  beforeEach(() => {
    submissionDelegate = {
      upsert: jest.fn(),
      findFirst: jest.fn(),
      findFirstOrThrow: jest.fn(),
      findMany: jest.fn(),
    };
    resultLineDelegate = { deleteMany: jest.fn(), createMany: jest.fn() };
    const withTenantContext = jest.fn((_tenantId, fn) =>
      fn({ kpiWeeklySubmission: submissionDelegate, kpiResultLine: resultLineDelegate }),
    );
    prisma = { kpiWeeklySubmission: submissionDelegate, kpiResultLine: resultLineDelegate, withTenantContext };

    repository = new KpiWeeklySubmissionRepository(prisma as unknown as PrismaService);
  });

  describe('submit', () => {
    it('upserts the submission header, replaces its lines wholesale, and returns the fresh set', async () => {
      submissionDelegate.upsert.mockResolvedValue({ id: 'submission-1' });
      submissionDelegate.findFirstOrThrow.mockResolvedValue({ id: 'submission-1', results: [] });

      const weekStart = new Date('2026-11-23T00:00:00Z');
      await repository.submit({
        tenantId: 'tenant-1',
        employeeId: 'employee-1',
        weekStart,
        lines: [
          {
            assignmentId: 'assignment-1',
            kpiName: 'Sales target achievement',
            measurementMethod: 'Actual booking value ÷ assigned target',
            targetDescription: 'At least 100%',
            weight: 25,
            evidenceRequired: true,
            countsTowardScore: true,
            actualResult: '92%',
          },
        ],
        actorId: 'actor-1',
      });

      expect(submissionDelegate.upsert).toHaveBeenCalledWith({
        where: { employeeId_weekStart: { employeeId: 'employee-1', weekStart } },
        create: expect.objectContaining({ tenantId: 'tenant-1', employeeId: 'employee-1', weekStart }),
        update: expect.objectContaining({ updatedBy: 'actor-1' }),
      });
      expect(resultLineDelegate.deleteMany).toHaveBeenCalledWith({ where: { submissionId: 'submission-1' } });
      expect(resultLineDelegate.createMany).toHaveBeenCalledWith({
        data: [expect.objectContaining({ submissionId: 'submission-1', kpiName: 'Sales target achievement' })],
      });
    });
  });

  describe('listForEmployeeInRange', () => {
    it('scopes to the employee and the weekStart range, oldest first', async () => {
      submissionDelegate.findMany.mockResolvedValue([]);

      const from = new Date('2026-10-05T00:00:00Z');
      const to = new Date('2026-12-28T00:00:00Z');
      await repository.listForEmployeeInRange('tenant-1', 'employee-1', from, to);

      expect(submissionDelegate.findMany).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-1', employeeId: 'employee-1', deletedAt: null, weekStart: { gte: from, lte: to } },
        include: { results: true },
        orderBy: { weekStart: 'asc' },
      });
    });
  });

  describe('listForOrganizationUnit', () => {
    it('scopes to the organization unit and includes employee + results', async () => {
      submissionDelegate.findMany.mockResolvedValue([]);

      await repository.listForOrganizationUnit('tenant-1', 'unit-1');

      expect(submissionDelegate.findMany).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-1', deletedAt: null, employee: { organizationUnitId: 'unit-1' } },
        include: { results: true, employee: expect.any(Object) },
        orderBy: [{ weekStart: 'desc' }, { employee: { firstName: 'asc' } }],
      });
    });
  });
});
