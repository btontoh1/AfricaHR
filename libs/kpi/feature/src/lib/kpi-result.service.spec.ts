import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { KpiScorecardLine, KpiScorecardTemplate, Prisma } from '@prisma/client';
import {
  KpiEligibleEmployee,
  KpiEmployeeRepository,
  KpiResultCommentRepository,
  KpiScorecardAssignmentRepository,
  KpiScorecardAssignmentWithTemplateLines,
  KpiWeeklySubmissionRepository,
  KpiWeeklySubmissionWithLines,
  KpiWeeklySubmissionWithLinesAndEmployee,
} from '@africahr/kpi-data-access';
import { AuditService } from '@africahr/platform-audit';
import { RequestUser, SystemRole } from '@africahr/platform-auth';
import { KpiResultService } from './kpi-result.service';

describe('KpiResultService', () => {
  let service: KpiResultService;
  let submissions: jest.Mocked<KpiWeeklySubmissionRepository>;
  let assignments: jest.Mocked<KpiScorecardAssignmentRepository>;
  let comments: jest.Mocked<KpiResultCommentRepository>;
  let employees: jest.Mocked<KpiEmployeeRepository>;
  let audit: jest.Mocked<AuditService>;

  const employee: KpiEligibleEmployee = {
    id: 'employee-1',
    userId: 'user-1',
    organizationId: 'org-1',
    organizationUnitId: 'unit-1',
    managerId: null,
    firstName: 'Ama',
    lastName: 'Owusu',
  };

  function makeActor(overrides: Partial<RequestUser> = {}): RequestUser {
    return {
      sub: 'actor-1',
      email: 'actor@test.com',
      role: SystemRole.TENANT_ADMIN,
      tenantId: 'tenant-1',
      organizationId: null,
      organizationUnitId: null,
      iat: 0,
      exp: 0,
      ...overrides,
    };
  }

  function makeLine(overrides: Partial<KpiScorecardLine> = {}): KpiScorecardLine {
    return {
      id: 'line-1',
      tenantId: 'tenant-1',
      templateId: 'template-1',
      sortOrder: 0,
      name: 'Sales target achievement',
      measurementMethod: 'Actual booking value ÷ assigned target',
      targetDescription: 'At least 100%',
      weight: new Prisma.Decimal(25),
      evidenceRequired: true,
      attributableToStaffByDefault: true,
      createdAt: new Date(),
      ...overrides,
    };
  }

  function makeTemplate(overrides: Partial<KpiScorecardTemplate> = {}): KpiScorecardTemplate {
    return {
      id: 'template-1',
      tenantId: 'tenant-1',
      organizationId: 'org-1',
      name: 'Sales Officer',
      description: null,
      authorityNotes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
      createdBy: null,
      updatedBy: null,
      ...overrides,
    };
  }

  function makeAssignment(lines: KpiScorecardLine[] = [makeLine()]): KpiScorecardAssignmentWithTemplateLines {
    return {
      id: 'assignment-1',
      tenantId: 'tenant-1',
      employeeId: 'employee-1',
      templateId: 'template-1',
      weight: new Prisma.Decimal(100),
      effectiveFrom: new Date('2026-11-01T00:00:00Z'),
      effectiveTo: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
      createdBy: null,
      updatedBy: null,
      template: { ...makeTemplate(), lines },
    };
  }

  beforeEach(() => {
    submissions = {
      submit: jest.fn(),
      findForEmployeeAndWeek: jest.fn(),
      findById: jest.fn(),
      listForEmployee: jest.fn(),
      listForEmployeeInRange: jest.fn(),
      listForOrganizationUnit: jest.fn(),
      listForTenant: jest.fn(),
    } as unknown as jest.Mocked<KpiWeeklySubmissionRepository>;

    assignments = {
      listActiveForEmployeeWithLines: jest.fn(),
      findWeightsByIds: jest.fn().mockResolvedValue(new Map([['assignment-1', 100]])),
      findTemplateContextByIds: jest
        .fn()
        .mockResolvedValue(new Map([['assignment-1', { templateName: 'Sales Officer', authorityNotes: null }]])),
    } as unknown as jest.Mocked<KpiScorecardAssignmentRepository>;

    comments = {
      create: jest.fn(),
      listForSubmission: jest.fn(),
    } as unknown as jest.Mocked<KpiResultCommentRepository>;

    employees = {
      findByUserId: jest.fn(),
      findById: jest.fn(),
    } as unknown as jest.Mocked<KpiEmployeeRepository>;

    audit = { record: jest.fn().mockResolvedValue(undefined) } as unknown as jest.Mocked<AuditService>;

    service = new KpiResultService(submissions, assignments, comments, employees, audit);

    jest.useFakeTimers().setSystemTime(new Date('2026-11-25T12:00:00Z')); // a Wednesday
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('submitForSelf', () => {
    it('rejects a week other than the current one', async () => {
      employees.findByUserId.mockResolvedValue(employee);
      assignments.listActiveForEmployeeWithLines.mockResolvedValue([makeAssignment()]);

      await expect(
        service.submitForSelf('tenant-1', 'user-1', {
          weekStart: '2026-11-02', // a different week
          results: [{ scorecardLineId: 'line-1', actualResult: '92%', evidence: 'report.pdf' }],
        }),
      ).rejects.toThrow(BadRequestException);
      expect(submissions.submit).not.toHaveBeenCalled();
    });

    it('rejects a scorecardLineId that is not one of the employee\'s active lines', async () => {
      employees.findByUserId.mockResolvedValue(employee);
      assignments.listActiveForEmployeeWithLines.mockResolvedValue([makeAssignment()]);

      await expect(
        service.submitForSelf('tenant-1', 'user-1', {
          weekStart: '2026-11-23',
          results: [{ scorecardLineId: 'not-mine', actualResult: '92%' }],
        }),
      ).rejects.toThrow(BadRequestException);
      expect(submissions.submit).not.toHaveBeenCalled();
    });

    it('rejects a missing evidence field when the line requires it', async () => {
      employees.findByUserId.mockResolvedValue(employee);
      assignments.listActiveForEmployeeWithLines.mockResolvedValue([makeAssignment([makeLine({ evidenceRequired: true })])]);

      await expect(
        service.submitForSelf('tenant-1', 'user-1', {
          weekStart: '2026-11-23',
          results: [{ scorecardLineId: 'line-1', actualResult: '92%' }],
        }),
      ).rejects.toThrow(BadRequestException);
      expect(submissions.submit).not.toHaveBeenCalled();
    });

    it('snapshots the live line data and submits', async () => {
      employees.findByUserId.mockResolvedValue(employee);
      assignments.listActiveForEmployeeWithLines.mockResolvedValue([makeAssignment()]);
      submissions.submit.mockResolvedValue({
        id: 'submission-1',
        tenantId: 'tenant-1',
        employeeId: 'employee-1',
        weekStart: new Date('2026-11-23T00:00:00Z'),
        submittedAt: new Date('2026-11-25T12:00:00Z'),
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
        createdBy: 'user-1',
        updatedBy: 'user-1',
        results: [
          {
            id: 'result-1',
            tenantId: 'tenant-1',
            submissionId: 'submission-1',
            assignmentId: 'assignment-1',
            scorecardLineId: 'line-1',
            kpiName: 'Sales target achievement',
            measurementMethod: 'Actual booking value ÷ assigned target',
            targetDescription: 'At least 100%',
            weight: new Prisma.Decimal(25),
            evidenceRequired: true,
            countsTowardScore: true,
            actualResult: '92%',
            achievementPercent: new Prisma.Decimal(92),
            evidence: 'report.pdf',
            explanation: null,
            nextAction: null,
            nextActionDueDate: null,
            createdAt: new Date(),
          },
        ],
      } as unknown as KpiWeeklySubmissionWithLines);

      const result = await service.submitForSelf('tenant-1', 'user-1', {
        weekStart: '2026-11-23',
        results: [{ scorecardLineId: 'line-1', actualResult: '92%', achievementPercent: 92, evidence: 'report.pdf' }],
      });

      expect(submissions.submit).toHaveBeenCalledWith(
        expect.objectContaining({
          tenantId: 'tenant-1',
          employeeId: 'employee-1',
          lines: [
            expect.objectContaining({
              assignmentId: 'assignment-1',
              kpiName: 'Sales target achievement',
              weight: 25,
              countsTowardScore: true,
              actualResult: '92%',
            }),
          ],
        }),
      );
      expect(result.results[0].kpiName).toBe('Sales target achievement');
      expect(result.score).toBe(92);
      expect(audit.record).toHaveBeenCalled();
    });

    it('surfaces the scorecard name and current authority notes on each result line', async () => {
      employees.findByUserId.mockResolvedValue(employee);
      assignments.listActiveForEmployeeWithLines.mockResolvedValue([makeAssignment()]);
      assignments.findTemplateContextByIds.mockResolvedValue(
        new Map([
          [
            'assignment-1',
            { templateName: 'Sales Officer', authorityNotes: 'Can approve expenses up to GHS 500.' },
          ],
        ]),
      );
      submissions.submit.mockResolvedValue({
        id: 'submission-1',
        tenantId: 'tenant-1',
        employeeId: 'employee-1',
        weekStart: new Date('2026-11-23T00:00:00Z'),
        submittedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
        createdBy: 'user-1',
        updatedBy: 'user-1',
        results: [
          {
            id: 'result-1',
            tenantId: 'tenant-1',
            submissionId: 'submission-1',
            assignmentId: 'assignment-1',
            scorecardLineId: 'line-1',
            kpiName: 'Sales target achievement',
            measurementMethod: 'x',
            targetDescription: 'x',
            weight: new Prisma.Decimal(25),
            evidenceRequired: true,
            countsTowardScore: true,
            actualResult: '92%',
            achievementPercent: new Prisma.Decimal(92),
            evidence: 'report.pdf',
            explanation: null,
            nextAction: null,
            nextActionDueDate: null,
            createdAt: new Date(),
          },
        ],
      } as unknown as KpiWeeklySubmissionWithLines);

      const result = await service.submitForSelf('tenant-1', 'user-1', {
        weekStart: '2026-11-23',
        results: [{ scorecardLineId: 'line-1', actualResult: '92%', achievementPercent: 92, evidence: 'report.pdf' }],
      });

      expect(result.results[0].templateName).toBe('Sales Officer');
      expect(result.results[0].authorityNotes).toBe('Can approve expenses up to GHS 500.');
    });
  });

  describe('getDashboard', () => {
    function makeResult(overrides: { achievementPercent?: Prisma.Decimal } = {}) {
      return {
        id: 'result-1',
        tenantId: 'tenant-1',
        submissionId: 'submission-1',
        assignmentId: 'assignment-1',
        scorecardLineId: 'line-1',
        kpiName: 'Sales target achievement',
        measurementMethod: 'x',
        targetDescription: 'x',
        weight: new Prisma.Decimal(100),
        evidenceRequired: true,
        countsTowardScore: true,
        actualResult: '92%',
        achievementPercent: new Prisma.Decimal(92),
        evidence: 'report.pdf',
        explanation: null,
        nextAction: null,
        nextActionDueDate: null,
        createdAt: new Date(),
        ...overrides,
      };
    }

    function makeSubmission(weekStart: string, score: number) {
      return {
        id: `submission-${weekStart}`,
        tenantId: 'tenant-1',
        employeeId: 'employee-1',
        weekStart: new Date(weekStart),
        submittedAt: new Date(weekStart),
        createdAt: new Date(weekStart),
        updatedAt: new Date(weekStart),
        deletedAt: null,
        createdBy: null,
        updatedBy: null,
        employee: { id: 'employee-1', firstName: 'Ama', lastName: 'Owusu', organizationUnitId: 'unit-1' },
        results: [makeResult({ achievementPercent: new Prisma.Decimal(score) })],
      };
    }

    it('returns the employee\'s most recent score and an oldest-to-newest trend', async () => {
      submissions.listForTenant.mockResolvedValue([
        makeSubmission('2026-11-09', 80),
        makeSubmission('2026-11-23', 95),
        makeSubmission('2026-11-16', 88),
      ] as unknown as KpiWeeklySubmissionWithLinesAndEmployee[]);

      const entries = await service.getDashboard('tenant-1', makeActor(), undefined, 8);

      expect(entries).toHaveLength(1);
      expect(entries[0].employeeName).toBe('Ama Owusu');
      expect(entries[0].currentScore).toBe(95);
      expect(entries[0].weeklyScores.map((w) => w.weekStart)).toEqual(['2026-11-09', '2026-11-16', '2026-11-23']);
    });

    it('rejects a UNIT_ADMIN requesting another department', async () => {
      await expect(
        service.getDashboard(
          'tenant-1',
          makeActor({ role: SystemRole.UNIT_ADMIN, organizationUnitId: 'unit-1' }),
          'unit-2',
          8,
        ),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('getSummaryForEmployee', () => {
    function makeResult(achievementPercent: number) {
      return {
        id: 'result-1',
        tenantId: 'tenant-1',
        submissionId: 'submission-1',
        assignmentId: 'assignment-1',
        scorecardLineId: 'line-1',
        kpiName: 'Sales target achievement',
        measurementMethod: 'x',
        targetDescription: 'x',
        weight: new Prisma.Decimal(100),
        evidenceRequired: true,
        countsTowardScore: true,
        actualResult: `${achievementPercent}%`,
        achievementPercent: new Prisma.Decimal(achievementPercent),
        evidence: 'report.pdf',
        explanation: null,
        nextAction: null,
        nextActionDueDate: null,
        createdAt: new Date(),
      };
    }

    function makeSubmission(weekStart: string, score: number) {
      return {
        id: `submission-${weekStart}`,
        tenantId: 'tenant-1',
        employeeId: 'employee-1',
        weekStart: new Date(weekStart),
        submittedAt: new Date(weekStart),
        createdAt: new Date(weekStart),
        updatedAt: new Date(weekStart),
        deletedAt: null,
        createdBy: null,
        updatedBy: null,
        results: [makeResult(score)],
      };
    }

    it('rejects "from" after "to"', async () => {
      await expect(
        service.getSummaryForEmployee('tenant-1', makeActor(), 'employee-1', new Date('2026-12-01'), new Date('2026-11-01')),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws when the employee does not exist', async () => {
      employees.findById.mockResolvedValue(null);

      await expect(
        service.getSummaryForEmployee('tenant-1', makeActor(), 'missing', new Date('2026-11-01'), new Date('2026-11-30')),
      ).rejects.toThrow(NotFoundException);
    });

    it('allows the employee to view their own summary', async () => {
      employees.findById.mockResolvedValue(employee);
      employees.findByUserId.mockResolvedValue(employee);
      submissions.listForEmployeeInRange.mockResolvedValue([makeSubmission('2026-11-09', 80), makeSubmission('2026-11-16', 90)]);

      const result = await service.getSummaryForEmployee(
        'tenant-1',
        makeActor({ sub: 'user-1', role: SystemRole.EMPLOYEE }),
        'employee-1',
        new Date('2026-11-01'),
        new Date('2026-11-30'),
      );

      expect(result.averageScore).toBe(85);
      expect(result.weeksSubmitted).toBe(2);
      expect(result.weeklyScores.map((w) => w.weekStart)).toEqual(['2026-11-09', '2026-11-16']);
    });

    it('allows the employee\'s direct manager to view it', async () => {
      const report = { ...employee, id: 'employee-2', managerId: 'employee-1' };
      employees.findById.mockResolvedValue(report);
      employees.findByUserId.mockResolvedValue(employee); // the manager's own employee record
      submissions.listForEmployeeInRange.mockResolvedValue([]);

      await expect(
        service.getSummaryForEmployee(
          'tenant-1',
          makeActor({ sub: 'user-1', role: SystemRole.EMPLOYEE }),
          'employee-2',
          new Date('2026-11-01'),
          new Date('2026-11-30'),
        ),
      ).resolves.toBeDefined();
    });

    it('rejects a plain employee who is neither the subject nor their manager', async () => {
      const someoneElse = { ...employee, id: 'employee-2', managerId: 'employee-99' };
      employees.findById.mockResolvedValue(someoneElse);
      employees.findByUserId.mockResolvedValue(employee);

      await expect(
        service.getSummaryForEmployee(
          'tenant-1',
          makeActor({ sub: 'user-1', role: SystemRole.EMPLOYEE }),
          'employee-2',
          new Date('2026-11-01'),
          new Date('2026-11-30'),
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('allows a TENANT_ADMIN to view any employee\'s summary', async () => {
      employees.findById.mockResolvedValue(employee);
      employees.findByUserId.mockResolvedValue(null);
      submissions.listForEmployeeInRange.mockResolvedValue([]);

      await expect(
        service.getSummaryForEmployee('tenant-1', makeActor(), 'employee-1', new Date('2026-11-01'), new Date('2026-11-30')),
      ).resolves.toBeDefined();
    });

    it('rejects a UNIT_ADMIN requesting another department\'s employee', async () => {
      employees.findById.mockResolvedValue(employee); // organizationUnitId: 'unit-1'
      employees.findByUserId.mockResolvedValue(null);

      await expect(
        service.getSummaryForEmployee(
          'tenant-1',
          makeActor({ role: SystemRole.UNIT_ADMIN, organizationUnitId: 'unit-2' }),
          'employee-1',
          new Date('2026-11-01'),
          new Date('2026-11-30'),
        ),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('listForReview', () => {
    it('locks a UNIT_ADMIN to their own department', async () => {
      submissions.listForOrganizationUnit.mockResolvedValue([]);

      await service.listForReview('tenant-1', makeActor({ role: SystemRole.UNIT_ADMIN, organizationUnitId: 'unit-1' }), undefined, undefined);

      expect(submissions.listForOrganizationUnit).toHaveBeenCalledWith('tenant-1', 'unit-1', undefined);
    });

    it('rejects a UNIT_ADMIN requesting another department', async () => {
      await expect(
        service.listForReview(
          'tenant-1',
          makeActor({ role: SystemRole.UNIT_ADMIN, organizationUnitId: 'unit-1' }),
          'unit-2',
          undefined,
        ),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('getById', () => {
    it('throws when the submission does not exist', async () => {
      submissions.findById.mockResolvedValue(null);

      await expect(service.getById('tenant-1', makeActor(), 'missing')).rejects.toThrow(NotFoundException);
    });

    it('rejects a UNIT_ADMIN viewing another department\'s submission', async () => {
      submissions.findById.mockResolvedValue({
        id: 'submission-1',
        results: [],
        employee: { id: 'employee-1', firstName: 'Ama', lastName: 'Owusu', organizationUnitId: 'unit-2' },
      } as unknown as KpiWeeklySubmissionWithLinesAndEmployee);

      await expect(
        service.getById('tenant-1', makeActor({ role: SystemRole.UNIT_ADMIN, organizationUnitId: 'unit-1' }), 'submission-1'),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
