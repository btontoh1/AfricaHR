import { Injectable } from '@nestjs/common';
import { KpiScorecardLine, KpiScorecardTemplate, Prisma } from '@prisma/client';
import { PrismaService } from '@africahr/platform-database';

export interface KpiScorecardLineInput {
  name: string;
  measurementMethod: string;
  targetDescription: string;
  weight: number;
  evidenceRequired: boolean;
  attributableToStaffByDefault: boolean;
}

export interface KpiScorecardTemplateWithLines extends KpiScorecardTemplate {
  lines: KpiScorecardLine[];
}

@Injectable()
export class KpiScorecardTemplateRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(
    tenantId: string,
    organizationId: string,
    name: string,
    description: string | undefined,
    authorityNotes: string | undefined,
    actorId?: string,
  ): Promise<KpiScorecardTemplate> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.kpiScorecardTemplate.create({
        data: { tenantId, organizationId, name, description, authorityNotes, createdBy: actorId, updatedBy: actorId },
      }),
    );
  }

  findById(tenantId: string, id: string): Promise<KpiScorecardTemplateWithLines | null> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.kpiScorecardTemplate.findFirst({
        where: { id, tenantId, deletedAt: null },
        include: { lines: { orderBy: { sortOrder: 'asc' } } },
      }),
    );
  }

  findByName(tenantId: string, organizationId: string, name: string): Promise<KpiScorecardTemplate | null> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.kpiScorecardTemplate.findFirst({ where: { tenantId, organizationId, name, deletedAt: null } }),
    );
  }

  listByOrganization(tenantId: string, organizationId: string): Promise<KpiScorecardTemplateWithLines[]> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.kpiScorecardTemplate.findMany({
        where: { tenantId, organizationId, deletedAt: null },
        include: { lines: { orderBy: { sortOrder: 'asc' } } },
        orderBy: { name: 'asc' },
      }),
    );
  }

  update(
    tenantId: string,
    id: string,
    input: { name?: string; description?: string; authorityNotes?: string },
    actorId?: string,
  ): Promise<KpiScorecardTemplate> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.kpiScorecardTemplate.update({
        where: { id },
        data: {
          name: input.name,
          description: input.description,
          authorityNotes: input.authorityNotes,
          updatedBy: actorId,
        },
      }),
    );
  }

  softDelete(tenantId: string, id: string, actorId?: string): Promise<KpiScorecardTemplate> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.kpiScorecardTemplate.update({
        where: { id },
        data: { deletedAt: new Date(), updatedBy: actorId },
      }),
    );
  }

  /**
   * Replaces the template's whole line set in one transaction - same
   * "replaced wholesale" convention as WeeklyReportTemplate.questions and
   * EmployeeFamilyMember, rather than diffing individual lines, since there
   * is no history requirement for the line *definitions* themselves (unlike
   * KpiScorecardAssignment, which does keep history - see that repository).
   */
  /** Existence check run under the tenant's RLS context - mirrors WeeklyReportTemplateRepository's organizationUnitExistsInTenant. */
  async organizationExistsInTenant(tenantId: string, organizationId: string): Promise<boolean> {
    const organization = await this.prisma.withTenantContext(tenantId, (tx) =>
      tx.organization.findFirst({ where: { id: organizationId, deletedAt: null }, select: { id: true } }),
    );
    return organization !== null;
  }

  async setLines(tenantId: string, templateId: string, lines: KpiScorecardLineInput[]): Promise<KpiScorecardLine[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await tx.kpiScorecardLine.deleteMany({ where: { templateId } });
      await tx.kpiScorecardLine.createMany({
        data: lines.map((line, index) => ({
          tenantId,
          templateId,
          sortOrder: index,
          name: line.name,
          measurementMethod: line.measurementMethod,
          targetDescription: line.targetDescription,
          weight: new Prisma.Decimal(line.weight),
          evidenceRequired: line.evidenceRequired,
          attributableToStaffByDefault: line.attributableToStaffByDefault,
        })),
      });
      return tx.kpiScorecardLine.findMany({ where: { templateId }, orderBy: { sortOrder: 'asc' } });
    });
  }
}
