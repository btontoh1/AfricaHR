import { Injectable } from '@nestjs/common';
import { DelegationAuthorityLevel, DelegationOfAuthority, DelegationOfAuthorityLimit, Prisma } from '@prisma/client';
import { PrismaService } from '@africahr/platform-database';

export interface DelegationOfAuthorityLimitInput {
  decisionType: string;
  authorityLevel: DelegationAuthorityLevel;
  limitAmount?: number;
  currency?: string;
  notes?: string;
}

export interface DelegationOfAuthorityWithLimits extends DelegationOfAuthority {
  limits: DelegationOfAuthorityLimit[];
}

@Injectable()
export class DelegationOfAuthorityRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(
    tenantId: string,
    organizationId: string,
    roleName: string,
    notes: string | undefined,
    actorId?: string,
  ): Promise<DelegationOfAuthority> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.delegationOfAuthority.create({
        data: { tenantId, organizationId, roleName, notes, createdBy: actorId, updatedBy: actorId },
      }),
    );
  }

  findById(tenantId: string, id: string): Promise<DelegationOfAuthorityWithLimits | null> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.delegationOfAuthority.findFirst({
        where: { id, tenantId, deletedAt: null },
        include: { limits: { orderBy: { sortOrder: 'asc' } } },
      }),
    );
  }

  findByRoleName(tenantId: string, organizationId: string, roleName: string): Promise<DelegationOfAuthority | null> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.delegationOfAuthority.findFirst({ where: { tenantId, organizationId, roleName, deletedAt: null } }),
    );
  }

  listByOrganization(tenantId: string, organizationId: string): Promise<DelegationOfAuthorityWithLimits[]> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.delegationOfAuthority.findMany({
        where: { tenantId, organizationId, deletedAt: null },
        include: { limits: { orderBy: { sortOrder: 'asc' } } },
        orderBy: { roleName: 'asc' },
      }),
    );
  }

  update(
    tenantId: string,
    id: string,
    input: { roleName?: string; notes?: string },
    actorId?: string,
  ): Promise<DelegationOfAuthority> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.delegationOfAuthority.update({
        where: { id },
        data: { roleName: input.roleName, notes: input.notes, updatedBy: actorId },
      }),
    );
  }

  softDelete(tenantId: string, id: string, actorId?: string): Promise<DelegationOfAuthority> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.delegationOfAuthority.update({
        where: { id },
        data: { deletedAt: new Date(), updatedBy: actorId },
      }),
    );
  }

  /** Existence check run under the tenant's RLS context - mirrors KpiScorecardTemplateRepository.organizationExistsInTenant. */
  async organizationExistsInTenant(tenantId: string, organizationId: string): Promise<boolean> {
    const organization = await this.prisma.withTenantContext(tenantId, (tx) =>
      tx.organization.findFirst({ where: { id: organizationId, deletedAt: null }, select: { id: true } }),
    );
    return organization !== null;
  }

  /** Replaces the whole limit set in one transaction - same "replaced wholesale" convention as KpiScorecardTemplateRepository.setLines. */
  async setLimits(
    tenantId: string,
    delegationId: string,
    limits: DelegationOfAuthorityLimitInput[],
  ): Promise<DelegationOfAuthorityLimit[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await tx.delegationOfAuthorityLimit.deleteMany({ where: { delegationId } });
      await tx.delegationOfAuthorityLimit.createMany({
        data: limits.map((limit, index) => ({
          tenantId,
          delegationId,
          sortOrder: index,
          decisionType: limit.decisionType,
          authorityLevel: limit.authorityLevel,
          limitAmount: limit.limitAmount != null ? new Prisma.Decimal(limit.limitAmount) : undefined,
          currency: limit.currency,
          notes: limit.notes,
        })),
      });
      return tx.delegationOfAuthorityLimit.findMany({ where: { delegationId }, orderBy: { sortOrder: 'asc' } });
    });
  }
}
