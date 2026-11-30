import { Injectable } from '@nestjs/common';
import { KpiResultLine, KpiWeeklySubmission, Prisma } from '@prisma/client';
import { PrismaService } from '@africahr/platform-database';

export interface KpiResultLineInput {
  scorecardLineId?: string;
  assignmentId: string;
  kpiName: string;
  measurementMethod: string;
  targetDescription: string;
  weight: number;
  evidenceRequired: boolean;
  countsTowardScore: boolean;
  actualResult: string;
  achievementPercent?: number;
  evidence?: string;
  explanation?: string;
  nextAction?: string;
  nextActionDueDate?: Date;
}

export interface SubmitKpiWeeklySubmissionInput {
  tenantId: string;
  employeeId: string;
  weekStart: Date;
  lines: KpiResultLineInput[];
  actorId?: string;
}

export interface KpiWeeklySubmissionEmployee {
  id: string;
  firstName: string;
  lastName: string;
  organizationUnitId: string | null;
}

export interface KpiWeeklySubmissionWithLines extends KpiWeeklySubmission {
  results: KpiResultLine[];
}

export interface KpiWeeklySubmissionWithLinesAndEmployee extends KpiWeeklySubmissionWithLines {
  employee: KpiWeeklySubmissionEmployee;
}

const EMPLOYEE_SELECT = { id: true, firstName: true, lastName: true, organizationUnitId: true } as const;

@Injectable()
export class KpiWeeklySubmissionRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Upsert by (employeeId, weekStart) - resubmitting the same week replaces
   * its whole result-line set wholesale, same convention as
   * KpiScorecardTemplateRepository.setLines, rather than diffing lines.
   */
  async submit(input: SubmitKpiWeeklySubmissionInput): Promise<KpiWeeklySubmissionWithLines> {
    return this.prisma.withTenantContext(input.tenantId, async (tx) => {
      const submission = await tx.kpiWeeklySubmission.upsert({
        where: { employeeId_weekStart: { employeeId: input.employeeId, weekStart: input.weekStart } },
        create: {
          tenantId: input.tenantId,
          employeeId: input.employeeId,
          weekStart: input.weekStart,
          submittedAt: new Date(),
          createdBy: input.actorId,
          updatedBy: input.actorId,
        },
        update: {
          submittedAt: new Date(),
          updatedBy: input.actorId,
        },
      });

      await tx.kpiResultLine.deleteMany({ where: { submissionId: submission.id } });
      await tx.kpiResultLine.createMany({
        data: input.lines.map((line) => ({
          tenantId: input.tenantId,
          submissionId: submission.id,
          assignmentId: line.assignmentId,
          scorecardLineId: line.scorecardLineId,
          kpiName: line.kpiName,
          measurementMethod: line.measurementMethod,
          targetDescription: line.targetDescription,
          weight: new Prisma.Decimal(line.weight),
          evidenceRequired: line.evidenceRequired,
          countsTowardScore: line.countsTowardScore,
          actualResult: line.actualResult,
          achievementPercent:
            line.achievementPercent != null ? new Prisma.Decimal(line.achievementPercent) : undefined,
          evidence: line.evidence,
          explanation: line.explanation,
          nextAction: line.nextAction,
          nextActionDueDate: line.nextActionDueDate,
        })),
      });

      return tx.kpiWeeklySubmission.findFirstOrThrow({
        where: { id: submission.id },
        include: { results: true },
      });
    });
  }

  /** Used to pre-fill a resubmission's form with whatever was already entered this week. */
  findForEmployeeAndWeek(tenantId: string, employeeId: string, weekStart: Date): Promise<KpiWeeklySubmissionWithLines | null> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.kpiWeeklySubmission.findFirst({
        where: { tenantId, employeeId, weekStart, deletedAt: null },
        include: { results: true },
      }),
    );
  }

  findById(tenantId: string, id: string): Promise<KpiWeeklySubmissionWithLinesAndEmployee | null> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.kpiWeeklySubmission.findFirst({
        where: { id, tenantId, deletedAt: null },
        include: { results: true, employee: { select: EMPLOYEE_SELECT } },
      }),
    );
  }

  listForEmployee(tenantId: string, employeeId: string): Promise<KpiWeeklySubmissionWithLines[]> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.kpiWeeklySubmission.findMany({
        where: { tenantId, employeeId, deletedAt: null },
        include: { results: true },
        orderBy: { weekStart: 'desc' },
      }),
    );
  }

  /** Used for the review-cycle KPI summary - every submission whose weekStart falls within [from, to]. */
  listForEmployeeInRange(tenantId: string, employeeId: string, from: Date, to: Date): Promise<KpiWeeklySubmissionWithLines[]> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.kpiWeeklySubmission.findMany({
        where: { tenantId, employeeId, deletedAt: null, weekStart: { gte: from, lte: to } },
        include: { results: true },
        orderBy: { weekStart: 'asc' },
      }),
    );
  }

  listForOrganizationUnit(
    tenantId: string,
    organizationUnitId: string,
    weekStart?: Date,
  ): Promise<KpiWeeklySubmissionWithLinesAndEmployee[]> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.kpiWeeklySubmission.findMany({
        where: {
          tenantId,
          deletedAt: null,
          employee: { organizationUnitId },
          ...(weekStart ? { weekStart } : {}),
        },
        include: { results: true, employee: { select: EMPLOYEE_SELECT } },
        orderBy: [{ weekStart: 'desc' }, { employee: { firstName: 'asc' } }],
      }),
    );
  }

  listForTenant(tenantId: string, weekStart?: Date): Promise<KpiWeeklySubmissionWithLinesAndEmployee[]> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.kpiWeeklySubmission.findMany({
        where: { tenantId, deletedAt: null, ...(weekStart ? { weekStart } : {}) },
        include: { results: true, employee: { select: EMPLOYEE_SELECT } },
        orderBy: [{ weekStart: 'desc' }, { employee: { firstName: 'asc' } }],
      }),
    );
  }
}
