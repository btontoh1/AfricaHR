import { Injectable } from '@nestjs/common';
import { PrismaService } from '@africahr/platform-database';

export interface IntranetEligibleEmployee {
  id: string;
  userId: string | null;
  organizationId: string;
  organizationUnitId: string | null;
  managerId: string | null;
  firstName: string;
  lastName: string;
}

export interface IntranetEmployeeName {
  id: string;
  firstName: string;
  lastName: string;
}

const SELECT = {
  id: true,
  userId: true,
  organizationId: true,
  organizationUnitId: true,
  managerId: true,
  firstName: true,
  lastName: true,
} as const;

/**
 * Reads only the Employee fields the intranet feature needs. scope:intranet
 * cannot import employee-data-access's repository/service classes (Nx
 * module boundary), so this queries the shared "employees" table directly
 * through PrismaService - same pattern as every other scope's own reader
 * (payroll/leave/attendance/benefits/inventory/...). findByUserId is what
 * makes self-service possible: resolving "the caller's own Employee
 * record" from the JWT's User id, including which Organization/
 * OrganizationUnit they're in, since that's what audience targeting
 * filters on. managerId/listDirectReportIds support the weekly-report
 * "Team" tier (a manager viewing their direct reports' reports) - same
 * reporting-line authorization pattern as performance-data-access's
 * PerformanceEmployeeRepository.
 */
@Injectable()
export class IntranetEmployeeRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUserId(tenantId: string, userId: string): Promise<IntranetEligibleEmployee | null> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.employee.findFirst({
        where: { tenantId, userId, deletedAt: null },
        select: SELECT,
      }),
    );
  }

  findById(tenantId: string, id: string): Promise<IntranetEligibleEmployee | null> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.employee.findFirst({
        where: { id, tenantId, deletedAt: null },
        select: SELECT,
      }),
    );
  }

  async listDirectReportIds(tenantId: string, managerEmployeeId: string): Promise<string[]> {
    const reports = await this.prisma.withTenantContext(tenantId, (tx) =>
      tx.employee.findMany({
        where: { tenantId, managerId: managerEmployeeId, deletedAt: null },
        select: { id: true },
      }),
    );
    return reports.map((report) => report.id);
  }

  findManyByIds(tenantId: string, ids: string[]): Promise<IntranetEmployeeName[]> {
    if (ids.length === 0) {
      return Promise.resolve([]);
    }
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.employee.findMany({
        where: { tenantId, id: { in: ids }, deletedAt: null },
        select: { id: true, firstName: true, lastName: true },
      }),
    );
  }
}
