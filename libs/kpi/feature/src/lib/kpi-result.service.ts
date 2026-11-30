import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { KpiResultLine, KpiScorecardLine } from '@prisma/client';
import { computeWeightedScore, getWeekStart, isSubmissionLate } from '@africahr/kpi-domain';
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
import {
  assertOrganizationUnitScope,
  hasPermission,
  Permission,
  RequestUser,
  SystemRole,
} from '@africahr/platform-auth';
import { AuditService } from '@africahr/platform-audit';
import { SubmitKpiResultsDto } from './dto/submit-kpi-results.dto';
import { KpiResultFormResponseDto } from './dto/kpi-result-form-response.dto';
import { KpiResultLineResponseDto } from './dto/kpi-result-line-response.dto';
import { KpiWeeklySubmissionResponseDto } from './dto/kpi-weekly-submission-response.dto';
import { KpiResultCommentResponseDto } from './dto/kpi-result-comment-response.dto';
import { KpiDashboardEntryDto } from './dto/kpi-dashboard-response.dto';
import { KpiCycleSummaryResponseDto } from './dto/kpi-cycle-summary-response.dto';

interface AssignmentContext {
  weights: Map<string, number>;
  templates: Map<string, { templateName: string; authorityNotes: string | null }>;
}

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
          authorityNotes: assignment.template.authorityNotes,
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

    const context = await this.assignmentContextForSubmissions(tenantId, [submission]);
    return this.toDto(submission, context);
  }

  async listForSelf(tenantId: string, userId: string): Promise<KpiWeeklySubmissionResponseDto[]> {
    const employee = await this.requireEmployee(tenantId, userId);
    const submissions = await this.submissions.listForEmployee(tenantId, employee.id);
    const context = await this.assignmentContextForSubmissions(tenantId, submissions);
    return submissions.map((submission) => this.toDto(submission, context));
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
      const context = await this.assignmentContextForSubmissions(tenantId, submissions);
      return submissions.map((submission) => this.toDto(submission, context, submission.employee));
    }

    if (organizationUnitId) {
      const submissions = await this.submissions.listForOrganizationUnit(tenantId, organizationUnitId, weekStart);
      const context = await this.assignmentContextForSubmissions(tenantId, submissions);
      return submissions.map((submission) => this.toDto(submission, context, submission.employee));
    }

    const submissions = await this.submissions.listForTenant(tenantId, weekStart);
    const context = await this.assignmentContextForSubmissions(tenantId, submissions);
    return submissions.map((submission) => this.toDto(submission, context, submission.employee));
  }

  async getById(tenantId: string, actor: RequestUser, id: string): Promise<KpiWeeklySubmissionResponseDto> {
    const submission = await this.requireSubmissionWithAccess(tenantId, actor, id);
    const context = await this.assignmentContextForSubmissions(tenantId, [submission]);
    return this.toDto(submission, context, submission.employee);
  }

  /**
   * Per-employee weighted-score trend over the last `weeks` weeks - the
   * data behind the KPI dashboard. Same access split as listForReview.
   */
  async getDashboard(
    tenantId: string,
    actor: RequestUser,
    organizationUnitId: string | undefined,
    weeks: number,
  ): Promise<KpiDashboardEntryDto[]> {
    let submissions: KpiWeeklySubmissionWithLinesAndEmployee[];

    if (actor.role === SystemRole.UNIT_ADMIN) {
      const ownUnitId = actor.organizationUnitId ?? '';
      if (organizationUnitId && organizationUnitId !== ownUnitId) {
        throw new ForbiddenException("Cannot view another department's KPI dashboard");
      }
      submissions = await this.submissions.listForOrganizationUnit(tenantId, ownUnitId);
    } else if (organizationUnitId) {
      submissions = await this.submissions.listForOrganizationUnit(tenantId, organizationUnitId);
    } else {
      submissions = await this.submissions.listForTenant(tenantId);
    }

    const { weights } = await this.assignmentContextForSubmissions(tenantId, submissions);

    const byEmployee = new Map<string, KpiWeeklySubmissionWithLinesAndEmployee[]>();
    for (const submission of submissions) {
      const forEmployee = byEmployee.get(submission.employeeId) ?? [];
      forEmployee.push(submission);
      byEmployee.set(submission.employeeId, forEmployee);
    }

    const entries: KpiDashboardEntryDto[] = [];
    for (const employeeSubmissions of byEmployee.values()) {
      const sorted = [...employeeSubmissions].sort((a, b) => a.weekStart.getTime() - b.weekStart.getTime());
      const recent = sorted.slice(-weeks);
      const weeklyScores = recent.map((submission) => ({
        weekStart: submission.weekStart.toISOString().slice(0, 10),
        score: this.scoreForResults(submission.results, weights),
      }));
      const employee = employeeSubmissions[0].employee;
      entries.push({
        employeeId: employeeSubmissions[0].employeeId,
        employeeName: `${employee.firstName} ${employee.lastName}`,
        organizationUnitId: employee.organizationUnitId,
        currentScore: weeklyScores.length > 0 ? weeklyScores[weeklyScores.length - 1].score : null,
        weeklyScores,
      });
    }

    entries.sort((a, b) => a.employeeName.localeCompare(b.employeeName));
    return entries;
  }

  /**
   * KPI performance for one employee over an arbitrary date range - used to
   * show KPI context on a performance-review screen (quarterly appraisal
   * integration). Deliberately permission-light: a review's self-assessment
   * and manager-assessment tiers are plain EMPLOYEE/manager users who hold
   * no KPI_SCORECARD_MANAGE grant, so access is decided here rather than by
   * a controller-level @RequirePermissions (see assertCanViewSummary).
   */
  async getSummaryForEmployee(
    tenantId: string,
    actor: RequestUser,
    employeeId: string,
    from: Date,
    to: Date,
  ): Promise<KpiCycleSummaryResponseDto> {
    if (from.getTime() > to.getTime()) {
      throw new BadRequestException('"from" must not be after "to"');
    }

    const target = await this.employees.findById(tenantId, employeeId);
    if (!target) {
      throw new NotFoundException(`Employee "${employeeId}" not found`);
    }

    await this.assertCanViewSummary(tenantId, actor, target);

    const fromWeek = getWeekStart(from);
    const toWeek = getWeekStart(to);
    const submissions = await this.submissions.listForEmployeeInRange(tenantId, employeeId, fromWeek, toWeek);
    const { weights } = await this.assignmentContextForSubmissions(tenantId, submissions);

    const weeklyScores = submissions.map((submission) => ({
      weekStart: submission.weekStart.toISOString().slice(0, 10),
      score: this.scoreForResults(submission.results, weights),
    }));
    const scored = weeklyScores.filter((week) => week.score != null).map((week) => week.score as number);
    const weeksInRange = Math.round((toWeek.getTime() - fromWeek.getTime()) / (7 * 24 * 60 * 60 * 1000)) + 1;

    return {
      employeeId,
      averageScore: scored.length > 0 ? scored.reduce((sum, score) => sum + score, 0) / scored.length : null,
      weeksInRange,
      weeksSubmitted: scored.length,
      weeklyScores,
    };
  }

  /**
   * Self, the employee's direct manager (Employee.managerId - mirrors
   * PerformanceReviewService.assertIsDirectManager), or anyone holding
   * KPI_SCORECARD_MANAGE (UNIT_ADMIN scoped to their own department, same
   * as everywhere else in this service).
   */
  private async assertCanViewSummary(
    tenantId: string,
    actor: RequestUser,
    target: KpiEligibleEmployee,
  ): Promise<void> {
    const ownEmployee = await this.employees.findByUserId(tenantId, actor.sub);
    if (ownEmployee && (ownEmployee.id === target.id || target.managerId === ownEmployee.id)) {
      return;
    }

    if (hasPermission(actor.role, Permission.KPI_SCORECARD_MANAGE)) {
      if (actor.role === SystemRole.UNIT_ADMIN) {
        assertOrganizationUnitScope(actor, target.organizationUnitId ?? '');
      }
      return;
    }

    throw new ForbiddenException("Cannot view this employee's KPI summary");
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

  /** Batches the assignment-weight and template-context lookups across every result line in a set of submissions, to avoid one query per submission. */
  private async assignmentContextForSubmissions(
    tenantId: string,
    submissions: KpiWeeklySubmissionWithLines[],
  ): Promise<AssignmentContext> {
    const assignmentIds = Array.from(
      new Set(submissions.flatMap((submission) => submission.results.map((line) => line.assignmentId))),
    );
    const [weights, templates] = await Promise.all([
      this.assignments.findWeightsByIds(tenantId, assignmentIds),
      this.assignments.findTemplateContextByIds(tenantId, assignmentIds),
    ]);
    return { weights, templates };
  }

  /** See kpi-domain's computeWeightedScore - combines each line's own weight with its assignment's weight into one effective weight. */
  private scoreForResults(results: KpiResultLine[], assignmentWeights: Map<string, number>): number | null {
    return computeWeightedScore(
      results.map((line) => ({
        effectiveWeight: (line.weight.toNumber() * (assignmentWeights.get(line.assignmentId) ?? 0)) / 100,
        achievementPercent: line.achievementPercent != null ? line.achievementPercent.toNumber() : undefined,
        countsTowardScore: line.countsTowardScore,
      })),
    );
  }

  private toDto(
    submission: KpiWeeklySubmissionWithLines,
    context: AssignmentContext,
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
      score: this.scoreForResults(submission.results, context.weights),
      results: submission.results.map((line) => {
        const templateContext = context.templates.get(line.assignmentId);
        return {
          templateName: templateContext?.templateName,
          authorityNotes: templateContext?.authorityNotes,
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
        };
      }),
    };
  }
}
