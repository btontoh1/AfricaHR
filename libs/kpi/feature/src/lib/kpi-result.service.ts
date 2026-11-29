import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { KpiScorecardLine } from '@prisma/client';
import { getWeekStart, isSubmissionLate } from '@africahr/kpi-domain';
import {
  KpiEligibleEmployee,
  KpiEmployeeRepository,
  KpiResultCommentRepository,
  KpiScorecardAssignmentRepository,
  KpiScorecardAssignmentWithTemplateLines,
  KpiWeeklySubmissionEmployee,
  KpiWeeklySubmissionRepository,
  KpiWeeklySubmissionWithLines,
  KpiWeeklySubmissionWithLinesAndEmployee,
  KpiResultLineInput,
} from '@africahr/kpi-data-access';
import { assertOrganizationUnitScope, RequestUser, SystemRole } from '@africahr/platform-auth';
import { AuditService } from '@africahr/platform-audit';
import { SubmitKpiResultsDto } from './dto/submit-kpi-results.dto';
import { KpiResultFormResponseDto } from './dto/kpi-result-form-response.dto';
import { KpiResultLineResponseDto } from './dto/kpi-result-line-response.dto';
import { KpiWeeklySubmissionResponseDto } from './dto/kpi-weekly-submission-response.dto';
import { KpiResultCommentResponseDto } from './dto/kpi-result-comment-response.dto';

@Injectable()
export class KpiResultService {
  constructor(
    private readonly submissions: KpiWeeklySubmissionRepository,
    private readonly assignments: KpiScorecardAssignmentRepository,
    private readonly comments: KpiResultCommentRepository,
    private readonly employees: KpiEmployeeRepository,
    private readonly audit: AuditService,
  ) {}

  async getMyCurrentWeekForm(tenantId: string, userId: string): Promise<KpiResultFormResponseDto> {
    const employee = await this.requireEmployee(tenantId, userId);
    const weekStart = getWeekStart(new Date());
    const activeAssignments = await this.assignments.listActiveForEmployeeWithLines(tenantId, employee.id);
    const existing = await this.submissions.findForEmployeeAndWeek(tenantId, employee.id, weekStart);

    const priorByLineId = new Map(
      existing?.results.filter((result) => result.scorecardLineId).map((result) => [result.scorecardLineId as string, result]) ?? [],
    );

    const lines: KpiResultLineResponseDto[] = [];
    for (const assignment of activeAssignments) {
      for (const line of assignment.template.lines) {
        const prior = priorByLineId.get(line.id);
        lines.push({
          templateName: assignment.template.name,
          assignmentId: assignment.id,
          scorecardLineId: line.id,
          kpiName: line.name,
          measurementMethod: line.measurementMethod,
          targetDescription: line.targetDescription,
          weight: line.weight.toNumber(),
          evidenceRequired: line.evidenceRequired,
          countsTowardScore: prior ? prior.countsTowardScore : line.attributableToStaffByDefault,
          actualResult: prior?.actualResult ?? '',
          achievementPercent: prior?.achievementPercent != null ? prior.achievementPercent.toNumber() : undefined,
          evidence: prior?.evidence ?? undefined,
          explanation: prior?.explanation ?? undefined,
          nextAction: prior?.nextAction ?? undefined,
          nextActionDueDate: prior?.nextActionDueDate ? prior.nextActionDueDate.toISOString().slice(0, 10) : undefined,
        });
      }
    }

    return { weekStart: weekStart.toISOString().slice(0, 10), lines };
  }

  async submitForSelf(tenantId: string, userId: string, dto: SubmitKpiResultsDto): Promise<KpiWeeklySubmissionResponseDto> {
    const employee = await this.requireEmployee(tenantId, userId);

    const weekStart = getWeekStart(new Date(dto.weekStart));
    const currentWeekStart = getWeekStart(new Date());
    if (weekStart.getTime() !== currentWeekStart.getTime()) {
      throw new BadRequestException('You can only submit KPI results for the current week');
    }

    const activeAssignments = await this.assignments.listActiveForEmployeeWithLines(tenantId, employee.id);
    const lineById = new Map<string, { assignment: KpiScorecardAssignmentWithTemplateLines; line: KpiScorecardLine }>();
    for (const assignment of activeAssignments) {
      for (const line of assignment.template.lines) {
        lineById.set(line.id, { assignment, line });
      }
    }

    const lines: KpiResultLineInput[] = dto.results.map((input) => {
      const match = lineById.get(input.scorecardLineId);
      if (!match) {
        throw new BadRequestException(`"${input.scorecardLineId}" is not one of your active KPI lines`);
      }
      if (match.line.evidenceRequired && !input.evidence) {
        throw new BadRequestException(`Evidence is required for "${match.line.name}"`);
      }
      return {
        scorecardLineId: match.line.id,
        assignmentId: match.assignment.id,
        kpiName: match.line.name,
        measurementMethod: match.line.measurementMethod,
        targetDescription: match.line.targetDescription,
        weight: match.line.weight.toNumber(),
        evidenceRequired: match.line.evidenceRequired,
        countsTowardScore: input.countsTowardScore ?? match.line.attributableToStaffByDefault,
        actualResult: input.actualResult,
        achievementPercent: input.achievementPercent,
        evidence: input.evidence,
        explanation: input.explanation,
        nextAction: input.nextAction,
        nextActionDueDate: input.nextActionDueDate ? new Date(input.nextActionDueDate) : undefined,
      };
    });

    const submission = await this.submissions.submit({
      tenantId,
      employeeId: employee.id,
      weekStart,
      lines,
      actorId: userId,
    });

    await this.audit.record({
      tenantId,
      actorUserId: userId,
      action: 'kpi_weekly_submission.submitted',
      resourceType: 'KpiWeeklySubmission',
      resourceId: submission.id,
    });

    return this.toDto(submission);
  }

  async listForSelf(tenantId: string, userId: string): Promise<KpiWeeklySubmissionResponseDto[]> {
    const employee = await this.requireEmployee(tenantId, userId);
    const submissions = await this.submissions.listForEmployee(tenantId, employee.id);
    return submissions.map((submission) => this.toDto(submission));
  }

  /**
   * Head/tenant-wide listing - same access split as WeeklyReportService:
   * a UNIT_ADMIN is locked to their own department, any other
   * KPI_SCORECARD_MANAGE holder may drill into one department or omit it
   * for the tenant-wide summary.
   */
  async listForReview(
    tenantId: string,
    actor: RequestUser,
    organizationUnitId: string | undefined,
    weekStartInput: string | undefined,
  ): Promise<KpiWeeklySubmissionResponseDto[]> {
    const weekStart = weekStartInput ? getWeekStart(new Date(weekStartInput)) : undefined;

    if (actor.role === SystemRole.UNIT_ADMIN) {
      const ownUnitId = actor.organizationUnitId ?? '';
      if (organizationUnitId && organizationUnitId !== ownUnitId) {
        throw new ForbiddenException("Cannot view another department's KPI submissions");
      }
      const submissions = await this.submissions.listForOrganizationUnit(tenantId, ownUnitId, weekStart);
      return submissions.map((submission) => this.toDto(submission, submission.employee));
    }

    if (organizationUnitId) {
      const submissions = await this.submissions.listForOrganizationUnit(tenantId, organizationUnitId, weekStart);
      return submissions.map((submission) => this.toDto(submission, submission.employee));
    }

    const submissions = await this.submissions.listForTenant(tenantId, weekStart);
    return submissions.map((submission) => this.toDto(submission, submission.employee));
  }

  async getById(tenantId: string, actor: RequestUser, id: string): Promise<KpiWeeklySubmissionResponseDto> {
    const submission = await this.requireSubmissionWithAccess(tenantId, actor, id);
    return this.toDto(submission, submission.employee);
  }

  async addComment(tenantId: string, actor: RequestUser, id: string, body: string): Promise<KpiResultCommentResponseDto> {
    const submission = await this.requireSubmissionWithAccess(tenantId, actor, id);
    const comment = await this.comments.create(tenantId, submission.id, actor.sub, body);
    const authorName = await this.resolveAuthorName(tenantId, actor.sub);
    return { id: comment.id, authorName, body: comment.body, createdAt: comment.createdAt.toISOString() };
  }

  async listComments(tenantId: string, actor: RequestUser, id: string): Promise<KpiResultCommentResponseDto[]> {
    const submission = await this.requireSubmissionWithAccess(tenantId, actor, id);
    const comments = await this.comments.listForSubmission(tenantId, submission.id);
    return Promise.all(
      comments.map(async (comment) => ({
        id: comment.id,
        authorName: await this.resolveAuthorName(tenantId, comment.authorId),
        body: comment.body,
        createdAt: comment.createdAt.toISOString(),
      })),
    );
  }

  private async requireEmployee(tenantId: string, userId: string): Promise<KpiEligibleEmployee> {
    const employee = await this.employees.findByUserId(tenantId, userId);
    if (!employee) {
      throw new ForbiddenException('No employee record linked to this account');
    }
    return employee;
  }

  private async requireSubmissionWithAccess(
    tenantId: string,
    actor: RequestUser,
    id: string,
  ): Promise<KpiWeeklySubmissionWithLinesAndEmployee> {
    const submission = await this.submissions.findById(tenantId, id);
    if (!submission) {
      throw new NotFoundException(`KPI submission "${id}" not found`);
    }
    if (actor.role === SystemRole.UNIT_ADMIN) {
      assertOrganizationUnitScope(actor, submission.employee.organizationUnitId ?? '');
    }
    return submission;
  }

  /** Falls back to a generic label when the author holds no Employee record (e.g. an external Tenant Admin). */
  private async resolveAuthorName(tenantId: string, userId: string): Promise<string> {
    const employee = await this.employees.findByUserId(tenantId, userId);
    return employee ? `${employee.firstName} ${employee.lastName}` : 'Admin';
  }

  private toDto(
    submission: KpiWeeklySubmissionWithLines,
    employee?: KpiWeeklySubmissionEmployee,
  ): KpiWeeklySubmissionResponseDto {
    return {
      id: submission.id,
      employeeId: submission.employeeId,
      employeeName: employee ? `${employee.firstName} ${employee.lastName}` : undefined,
      organizationUnitId: employee ? employee.organizationUnitId : undefined,
      weekStart: submission.weekStart.toISOString().slice(0, 10),
      submittedAt: submission.submittedAt ? submission.submittedAt.toISOString() : null,
      isLate: isSubmissionLate(submission.weekStart, submission.submittedAt, new Date()),
      createdAt: submission.createdAt.toISOString(),
      results: submission.results.map((line) => ({
        assignmentId: line.assignmentId,
        scorecardLineId: line.scorecardLineId,
        kpiName: line.kpiName,
        measurementMethod: line.measurementMethod,
        targetDescription: line.targetDescription,
        weight: line.weight.toNumber(),
        evidenceRequired: line.evidenceRequired,
        countsTowardScore: line.countsTowardScore,
        actualResult: line.actualResult,
        achievementPercent: line.achievementPercent != null ? line.achievementPercent.toNumber() : undefined,
        evidence: line.evidence ?? undefined,
        explanation: line.explanation ?? undefined,
        nextAction: line.nextAction ?? undefined,
        nextActionDueDate: line.nextActionDueDate ? line.nextActionDueDate.toISOString().slice(0, 10) : undefined,
      })),
    };
  }
}
