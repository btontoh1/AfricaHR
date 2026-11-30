import { Injectable } from '@nestjs/common';
import { HrCaseRecord, HrCaseRecordAccessGrant } from '@prisma/client';
import { PrismaService } from '@africahr/platform-database';

export interface HrCaseRecordEmployee {
  id: string;
  firstName: string;
  lastName: string;
}

export interface HrCaseRecordWithRelations extends HrCaseRecord {
  employee: HrCaseRecordEmployee;
  accessGrants: HrCaseRecordAccessGrant[];
}

export interface HrCaseUserName {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

const EMPLOYEE_SELECT = { id: true, firstName: true, lastName: true } as const;
const INCLUDE = { employee: { select: EMPLOYEE_SELECT }, accessGrants: true } as const;

@Injectable()
export class HrCaseRecordRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(
    tenantId: string,
    employeeId: string,
    category: string,
    summary: string,
    details: string | undefined,
    actorId?: string,
  ): Promise<HrCaseRecord> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.hrCaseRecord.create({
        data: { tenantId, employeeId, category, summary, details, createdBy: actorId, updatedBy: actorId },
      }),
    );
  }

  findById(tenantId: string, id: string): Promise<HrCaseRecordWithRelations | null> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.hrCaseRecord.findFirst({ where: { id, tenantId, deletedAt: null }, include: INCLUDE }),
    );
  }

  listForTenant(tenantId: string): Promise<HrCaseRecordWithRelations[]> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.hrCaseRecord.findMany({
        where: { tenantId, deletedAt: null },
        include: INCLUDE,
        orderBy: { createdAt: 'desc' },
      }),
    );
  }

  listForEmployee(tenantId: string, employeeId: string): Promise<HrCaseRecordWithRelations[]> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.hrCaseRecord.findMany({
        where: { tenantId, employeeId, deletedAt: null },
        include: INCLUDE,
        orderBy: { createdAt: 'desc' },
      }),
    );
  }

  /** The "shared with me" self-service tier - every case record naming this user in an access grant. */
  listForGrantee(tenantId: string, userId: string): Promise<HrCaseRecordWithRelations[]> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.hrCaseRecord.findMany({
        where: { tenantId, deletedAt: null, accessGrants: { some: { granteeUserId: userId } } },
        include: INCLUDE,
        orderBy: { createdAt: 'desc' },
      }),
    );
  }

  update(
    tenantId: string,
    id: string,
    input: { category?: string; summary?: string; details?: string },
    actorId?: string,
  ): Promise<HrCaseRecord> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.hrCaseRecord.update({
        where: { id },
        data: { category: input.category, summary: input.summary, details: input.details, updatedBy: actorId },
      }),
    );
  }

  softDelete(tenantId: string, id: string, actorId?: string): Promise<HrCaseRecord> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.hrCaseRecord.update({ where: { id }, data: { deletedAt: new Date(), updatedBy: actorId } }),
    );
  }

  async employeeExistsInTenant(tenantId: string, employeeId: string): Promise<boolean> {
    const employee = await this.prisma.withTenantContext(tenantId, (tx) =>
      tx.employee.findFirst({ where: { id: employeeId, tenantId, deletedAt: null }, select: { id: true } }),
    );
    return employee !== null;
  }

  addGrant(
    tenantId: string,
    caseRecordId: string,
    granteeUserId: string,
    actorId?: string,
  ): Promise<HrCaseRecordAccessGrant> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.hrCaseRecordAccessGrant.create({
        data: { tenantId, caseRecordId, granteeUserId, createdBy: actorId },
      }),
    );
  }

  async removeGrant(tenantId: string, caseRecordId: string, granteeUserId: string): Promise<void> {
    await this.prisma.withTenantContext(tenantId, (tx) =>
      tx.hrCaseRecordAccessGrant.deleteMany({ where: { tenantId, caseRecordId, granteeUserId } }),
    );
  }

  /** Resolves display names for a batch of grantee User ids - reads the shared "users" table directly, same as every other scope's own lightweight reader. */
  findUsersByIds(tenantId: string, ids: string[]): Promise<HrCaseUserName[]> {
    if (ids.length === 0) {
      return Promise.resolve([]);
    }
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.user.findMany({
        where: { tenantId, id: { in: ids }, deletedAt: null },
        select: { id: true, firstName: true, lastName: true, email: true },
      }),
    );
  }
}
