import { Injectable } from '@nestjs/common';
import { AudienceScope, Policy } from '@prisma/client';
import { PrismaService } from '@africahr/platform-database';

export interface PolicyOwner {
  id: string;
  firstName: string;
  lastName: string;
}

export interface PolicyWithOwner extends Policy {
  owner: PolicyOwner | null;
}

export interface CreatePolicyInput {
  tenantId: string;
  title: string;
  folder: string;
  storageKey: string;
  fileName: string;
  version: number;
  supersedesId?: string | null;
  audienceScope: AudienceScope;
  organizationId?: string | null;
  organizationUnitId?: string | null;
  ownerEmployeeId?: string | null;
  reviewDate?: Date | null;
  createdBy?: string;
}

export interface UpdatePolicyInput {
  ownerEmployeeId?: string | null;
  reviewDate?: Date | null;
  updatedBy?: string;
}

export interface PolicyAudienceEmployee {
  organizationId: string;
  organizationUnitId: string | null;
}

const OWNER_SELECT = { id: true, firstName: true, lastName: true } as const;
const INCLUDE_OWNER = { owner: { select: OWNER_SELECT } } as const;

@Injectable()
export class PolicyRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(input: CreatePolicyInput): Promise<PolicyWithOwner> {
    return this.prisma.withTenantContext(input.tenantId, (tx) =>
      tx.policy.create({
        data: {
          tenantId: input.tenantId,
          title: input.title,
          folder: input.folder,
          storageKey: input.storageKey,
          fileName: input.fileName,
          version: input.version,
          supersedesId: input.supersedesId,
          audienceScope: input.audienceScope,
          organizationId: input.organizationId,
          organizationUnitId: input.organizationUnitId,
          ownerEmployeeId: input.ownerEmployeeId,
          reviewDate: input.reviewDate,
          createdBy: input.createdBy,
          updatedBy: input.createdBy,
        },
        include: INCLUDE_OWNER,
      }),
    );
  }

  update(tenantId: string, id: string, input: UpdatePolicyInput): Promise<PolicyWithOwner> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.policy.update({
        where: { id },
        data: {
          ownerEmployeeId: input.ownerEmployeeId,
          reviewDate: input.reviewDate,
          updatedBy: input.updatedBy,
        },
        include: INCLUDE_OWNER,
      }),
    );
  }

  softDelete(tenantId: string, id: string, actorId?: string): Promise<PolicyWithOwner> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.policy.update({
        where: { id },
        data: { deletedAt: new Date(), updatedBy: actorId },
        include: INCLUDE_OWNER,
      }),
    );
  }

  findById(tenantId: string, id: string): Promise<PolicyWithOwner | null> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.policy.findFirst({ where: { id, tenantId, deletedAt: null }, include: INCLUDE_OWNER }),
    );
  }

  listAll(tenantId: string): Promise<PolicyWithOwner[]> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.policy.findMany({
        where: { tenantId, deletedAt: null },
        include: INCLUDE_OWNER,
        orderBy: { publishedAt: 'desc' },
      }),
    );
  }

  async employeeExistsInTenant(tenantId: string, employeeId: string): Promise<boolean> {
    const employee = await this.prisma.withTenantContext(tenantId, (tx) =>
      tx.employee.findFirst({ where: { id: employeeId, tenantId, deletedAt: null }, select: { id: true } }),
    );
    return employee !== null;
  }

  /**
   * Policies visible to an employee in this org/unit - TENANT-scoped ones
   * always match, ORGANIZATION-scoped ones match their own organization,
   * ORGANIZATION_UNIT-scoped ones match their own unit (never, if the
   * employee has no unit). Mirrors domain's isInAudience as a Prisma
   * where-clause rather than filtering in memory.
   */
  /** Existence check run under the tenant's RLS context - same posture as iam's UserRepository.organizationExistsInTenant. */
  async organizationExistsInTenant(tenantId: string, organizationId: string): Promise<boolean> {
    const org = await this.prisma.withTenantContext(tenantId, (tx) =>
      tx.organization.findFirst({ where: { id: organizationId, deletedAt: null }, select: { id: true } }),
    );
    return org !== null;
  }

  async organizationUnitExistsInTenant(tenantId: string, organizationUnitId: string): Promise<boolean> {
    const unit = await this.prisma.withTenantContext(tenantId, (tx) =>
      tx.organizationUnit.findFirst({ where: { id: organizationUnitId, deletedAt: null }, select: { id: true } }),
    );
    return unit !== null;
  }

  listVisibleTo(tenantId: string, employee: PolicyAudienceEmployee): Promise<Policy[]> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.policy.findMany({
        where: {
          tenantId,
          deletedAt: null,
          OR: [
            { audienceScope: 'TENANT' },
            { audienceScope: 'ORGANIZATION', organizationId: employee.organizationId },
            ...(employee.organizationUnitId
              ? [{ audienceScope: 'ORGANIZATION_UNIT' as const, organizationUnitId: employee.organizationUnitId }]
              : []),
          ],
        },
        orderBy: { publishedAt: 'desc' },
      }),
    );
  }
}
