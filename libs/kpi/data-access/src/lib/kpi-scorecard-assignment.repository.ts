import { Injectable } from '@nestjs/common';
import { KpiScorecardAssignment, KpiScorecardTemplate, Prisma } from '@prisma/client';
import { PrismaService } from '@africahr/platform-database';
import { KpiScorecardTemplateWithLines } from './kpi-scorecard-template.repository';

export interface KpiScorecardAssignmentInput {
  templateId: string;
  weight: number;
}

export interface KpiScorecardAssignmentWithTemplate extends KpiScorecardAssignment {
  template: KpiScorecardTemplate;
}

export interface KpiScorecardAssignmentWithTemplateLines extends KpiScorecardAssignment {
  template: KpiScorecardTemplateWithLines;
}

@Injectable()
export class KpiScorecardAssignmentRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Weights by assignment id, for combining a result line's own weight
   * (within its scorecard) with its assignment's weight (across the
   * employee's scorecards) into one effective weight when computing a
   * weighted score (see kpi-domain's computeWeightedScore). Safe to look up
   * live rather than snapshotting at result-submission time: an
   * assignment's weight is never edited in place once created -
   * setForEmployee only ever ends old rows and inserts new ones.
   */
  async findWeightsByIds(tenantId: string, ids: string[]): Promise<Map<string, number>> {
    if (ids.length === 0) {
      return new Map();
    }
    const assignments = await this.prisma.withTenantContext(tenantId, (tx) =>
      tx.kpiScorecardAssignment.findMany({
        where: { tenantId, id: { in: ids } },
        select: { id: true, weight: true },
      }),
    );
    return new Map(assignments.map((assignment) => [assignment.id, assignment.weight.toNumber()]));
  }

  /**
   * Template name and authority notes by assignment id, for context on a
   * stored result (Phase D) - looked up live for the same reason as
   * findWeightsByIds, plus a template's authorityNotes is meant to reflect
   * the officer's *current* delegated authority, not a historical snapshot.
   */
  async findTemplateContextByIds(
    tenantId: string,
    ids: string[],
  ): Promise<Map<string, { templateName: string; authorityNotes: string | null }>> {
    if (ids.length === 0) {
      return new Map();
    }
    const assignments = await this.prisma.withTenantContext(tenantId, (tx) =>
      tx.kpiScorecardAssignment.findMany({
        where: { tenantId, id: { in: ids } },
        select: { id: true, template: { select: { name: true, authorityNotes: true } } },
      }),
    );
    return new Map(
      assignments.map((assignment) => [
        assignment.id,
        { templateName: assignment.template.name, authorityNotes: assignment.template.authorityNotes },
      ]),
    );
  }

  listActiveForEmployee(tenantId: string, employeeId: string): Promise<KpiScorecardAssignmentWithTemplate[]> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.kpiScorecardAssignment.findMany({
        where: {
          tenantId,
          employeeId,
          deletedAt: null,
          OR: [{ effectiveTo: null }, { effectiveTo: { gt: new Date() } }],
        },
        include: { template: true },
      }),
    );
  }

  /** Same as listActiveForEmployee, but also loads each template's lines - for assembling a KPI result submission form. */
  listActiveForEmployeeWithLines(
    tenantId: string,
    employeeId: string,
  ): Promise<KpiScorecardAssignmentWithTemplateLines[]> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.kpiScorecardAssignment.findMany({
        where: {
          tenantId,
          employeeId,
          deletedAt: null,
          OR: [{ effectiveTo: null }, { effectiveTo: { gt: new Date() } }],
        },
        include: { template: { include: { lines: { orderBy: { sortOrder: 'asc' } } } } },
      }),
    );
  }

  /**
   * Replaces an employee's whole set of active assignments in one
   * transaction: the currently-active rows are ended (effectiveTo = now,
   * soft-deleted) rather than hard-deleted, and a fresh row is inserted per
   * incoming assignment - unlike KpiScorecardLine's lines, assignment
   * history (who held which scorecard, and when) is worth keeping, since it
   * is what an appraisal looks back on.
   */
  async setForEmployee(
    tenantId: string,
    employeeId: string,
    assignments: KpiScorecardAssignmentInput[],
    actorId?: string,
  ): Promise<KpiScorecardAssignmentWithTemplate[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const now = new Date();
      await tx.kpiScorecardAssignment.updateMany({
        where: {
          tenantId,
          employeeId,
          deletedAt: null,
          OR: [{ effectiveTo: null }, { effectiveTo: { gt: now } }],
        },
        data: { effectiveTo: now, deletedAt: now, updatedBy: actorId },
      });

      await tx.kpiScorecardAssignment.createMany({
        data: assignments.map((assignment) => ({
          tenantId,
          employeeId,
          templateId: assignment.templateId,
          weight: new Prisma.Decimal(assignment.weight),
          effectiveFrom: now,
          createdBy: actorId,
          updatedBy: actorId,
        })),
      });

      return tx.kpiScorecardAssignment.findMany({
        where: { tenantId, employeeId, effectiveFrom: now, deletedAt: null },
        include: { template: true },
      });
    });
  }
}
