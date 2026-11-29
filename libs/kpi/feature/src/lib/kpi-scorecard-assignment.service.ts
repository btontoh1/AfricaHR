import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { isValidWeightSet } from '@africahr/kpi-domain';
import {
  KpiScorecardAssignmentRepository,
  KpiScorecardAssignmentWithTemplate,
  KpiScorecardTemplateRepository,
  KpiEmployeeRepository,
} from '@africahr/kpi-data-access';
import { AuditService } from '@africahr/platform-audit';
import { RequestUser, SystemRole } from '@africahr/platform-auth';
import { SetKpiScorecardAssignmentsDto } from './dto/set-kpi-scorecard-assignments.dto';
import { KpiScorecardAssignmentResponseDto } from './dto/kpi-scorecard-assignment-response.dto';

/**
 * Assigning scorecards to employees is the same group/HR function as
 * managing the templates themselves (KpiScorecardTemplateService) - see
 * that service's own doc comment on why UNIT_ADMIN is excluded even though
 * it holds KPI_SCORECARD_MANAGE.
 */
@Injectable()
export class KpiScorecardAssignmentService {
  constructor(
    private readonly assignments: KpiScorecardAssignmentRepository,
    private readonly templates: KpiScorecardTemplateRepository,
    private readonly employees: KpiEmployeeRepository,
    private readonly audit: AuditService,
  ) {}

  async listForEmployee(tenantId: string, employeeId: string): Promise<KpiScorecardAssignmentResponseDto[]> {
    const employee = await this.employees.findById(tenantId, employeeId);
    if (!employee) {
      throw new NotFoundException(`Employee "${employeeId}" not found`);
    }

    const assignments = await this.assignments.listActiveForEmployee(tenantId, employeeId);
    return assignments.map((assignment) => this.toDto(assignment));
  }

  async setForEmployee(
    tenantId: string,
    employeeId: string,
    dto: SetKpiScorecardAssignmentsDto,
    actor: RequestUser,
  ): Promise<KpiScorecardAssignmentResponseDto[]> {
    if (actor.role === SystemRole.UNIT_ADMIN) {
      throw new ForbiddenException('Department heads cannot assign KPI scorecards');
    }

    const employee = await this.employees.findById(tenantId, employeeId);
    if (!employee) {
      throw new NotFoundException(`Employee "${employeeId}" not found`);
    }

    if (!isValidWeightSet(dto.assignments.map((assignment) => assignment.weight))) {
      throw new BadRequestException("An employee's scorecard assignment weights must sum to exactly 100");
    }

    for (const assignment of dto.assignments) {
      const template = await this.templates.findById(tenantId, assignment.templateId);
      if (!template) {
        throw new NotFoundException(`KPI scorecard template "${assignment.templateId}" not found`);
      }
      if (template.organizationId !== employee.organizationId) {
        throw new BadRequestException(
          `Scorecard template "${template.name}" belongs to a different organization than this employee`,
        );
      }
    }

    const updated = await this.assignments.setForEmployee(
      tenantId,
      employeeId,
      dto.assignments.map((assignment) => ({ templateId: assignment.templateId, weight: assignment.weight })),
      actor.sub,
    );

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'kpi_scorecard_assignment.set',
      resourceType: 'Employee',
      resourceId: employeeId,
    });

    return updated.map((assignment) => this.toDto(assignment));
  }

  private toDto(assignment: KpiScorecardAssignmentWithTemplate): KpiScorecardAssignmentResponseDto {
    return {
      id: assignment.id,
      templateId: assignment.templateId,
      templateName: assignment.template.name,
      weight: assignment.weight.toNumber(),
      effectiveFrom: assignment.effectiveFrom.toISOString(),
      effectiveTo: assignment.effectiveTo?.toISOString() ?? null,
    };
  }
}
