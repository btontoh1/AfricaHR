import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { KpiScorecardLine, KpiScorecardTemplate } from '@prisma/client';
import { isValidWeightSet } from '@africahr/kpi-domain';
import { KpiScorecardLineInput, KpiScorecardTemplateRepository } from '@africahr/kpi-data-access';
import { AuditService } from '@africahr/platform-audit';
import { RequestUser, SystemRole } from '@africahr/platform-auth';
import { KpiScorecardLineDto } from './dto/kpi-scorecard-line.dto';
import { CreateKpiScorecardTemplateDto } from './dto/create-kpi-scorecard-template.dto';
import { UpdateKpiScorecardTemplateDto } from './dto/update-kpi-scorecard-template.dto';
import { KpiScorecardTemplateResponseDto } from './dto/kpi-scorecard-template-response.dto';

/**
 * Templates are set up once per role within a company and then assigned to
 * every employee in that role (see KpiScorecardAssignmentService) - a
 * group/HR function, same restriction and reasoning as
 * WeeklyReportTemplateService blocking UNIT_ADMIN despite it holding
 * KPI_SCORECARD_MANAGE too (for later phases' result review).
 */
@Injectable()
export class KpiScorecardTemplateService {
  constructor(
    private readonly templates: KpiScorecardTemplateRepository,
    private readonly audit: AuditService,
  ) {}

  async create(
    tenantId: string,
    dto: CreateKpiScorecardTemplateDto,
    actor: RequestUser,
  ): Promise<KpiScorecardTemplateResponseDto> {
    this.assertCanManage(actor);

    const belongsToTenant = await this.templates.organizationExistsInTenant(tenantId, dto.organizationId);
    if (!belongsToTenant) {
      throw new NotFoundException(`Organization "${dto.organizationId}" not found`);
    }

    const existing = await this.templates.findByName(tenantId, dto.organizationId, dto.name);
    if (existing) {
      throw new ConflictException(`A scorecard template named "${dto.name}" already exists for this organization`);
    }

    this.assertValidLineWeights(dto.lines);

    const template = await this.templates.create(
      tenantId,
      dto.organizationId,
      dto.name,
      dto.description,
      dto.authorityNotes,
      actor.sub,
    );
    const lines = await this.templates.setLines(tenantId, template.id, this.toLineInputs(dto.lines));

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'kpi_scorecard_template.created',
      resourceType: 'KpiScorecardTemplate',
      resourceId: template.id,
    });

    return this.toDto(template, lines);
  }

  async findById(tenantId: string, id: string): Promise<KpiScorecardTemplateResponseDto> {
    const template = await this.templates.findById(tenantId, id);
    if (!template) {
      throw new NotFoundException(`KPI scorecard template "${id}" not found`);
    }
    return this.toDto(template, template.lines);
  }

  async listByOrganization(tenantId: string, organizationId: string): Promise<KpiScorecardTemplateResponseDto[]> {
    const templates = await this.templates.listByOrganization(tenantId, organizationId);
    return templates.map((template) => this.toDto(template, template.lines));
  }

  async update(
    tenantId: string,
    id: string,
    dto: UpdateKpiScorecardTemplateDto,
    actor: RequestUser,
  ): Promise<KpiScorecardTemplateResponseDto> {
    this.assertCanManage(actor);

    const existing = await this.templates.findById(tenantId, id);
    if (!existing) {
      throw new NotFoundException(`KPI scorecard template "${id}" not found`);
    }

    if (dto.name && dto.name !== existing.name) {
      const nameTaken = await this.templates.findByName(tenantId, existing.organizationId, dto.name);
      if (nameTaken) {
        throw new ConflictException(`A scorecard template named "${dto.name}" already exists for this organization`);
      }
    }

    const template = await this.templates.update(
      tenantId,
      id,
      { name: dto.name, description: dto.description, authorityNotes: dto.authorityNotes },
      actor.sub,
    );

    let lines = existing.lines;
    if (dto.lines) {
      this.assertValidLineWeights(dto.lines);
      lines = await this.templates.setLines(tenantId, id, this.toLineInputs(dto.lines));
    }

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'kpi_scorecard_template.updated',
      resourceType: 'KpiScorecardTemplate',
      resourceId: id,
    });

    return this.toDto(template, lines);
  }

  async softDelete(tenantId: string, id: string, actor: RequestUser): Promise<void> {
    this.assertCanManage(actor);

    const existing = await this.templates.findById(tenantId, id);
    if (!existing) {
      throw new NotFoundException(`KPI scorecard template "${id}" not found`);
    }

    await this.templates.softDelete(tenantId, id, actor.sub);

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'kpi_scorecard_template.deleted',
      resourceType: 'KpiScorecardTemplate',
      resourceId: id,
    });
  }

  private assertCanManage(actor: RequestUser): void {
    if (actor.role === SystemRole.UNIT_ADMIN) {
      throw new ForbiddenException('Department heads cannot edit KPI scorecard templates');
    }
  }

  private assertValidLineWeights(lines: KpiScorecardLineDto[]): void {
    if (!isValidWeightSet(lines.map((line) => line.weight))) {
      throw new BadRequestException("A scorecard's line weights must sum to exactly 100");
    }
  }

  private toLineInputs(lines: KpiScorecardLineDto[]): KpiScorecardLineInput[] {
    return lines.map((line) => ({
      name: line.name,
      measurementMethod: line.measurementMethod,
      targetDescription: line.targetDescription,
      weight: line.weight,
      evidenceRequired: line.evidenceRequired ?? true,
      attributableToStaffByDefault: line.attributableToStaffByDefault ?? true,
    }));
  }

  private toDto(template: KpiScorecardTemplate, lines: KpiScorecardLine[]): KpiScorecardTemplateResponseDto {
    return {
      id: template.id,
      organizationId: template.organizationId,
      name: template.name,
      description: template.description,
      authorityNotes: template.authorityNotes,
      lines: lines.map((line) => ({
        id: line.id,
        sortOrder: line.sortOrder,
        name: line.name,
        measurementMethod: line.measurementMethod,
        targetDescription: line.targetDescription,
        weight: line.weight.toNumber(),
        evidenceRequired: line.evidenceRequired,
        attributableToStaffByDefault: line.attributableToStaffByDefault,
      })),
      createdAt: template.createdAt.toISOString(),
      updatedAt: template.updatedAt.toISOString(),
    };
  }
}
