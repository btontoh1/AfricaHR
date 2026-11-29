import { Injectable } from '@nestjs/common';
import { PrismaService } from '@africahr/platform-database';

export interface KpiEligibleEmployee {
  id: string;
  userId: string | null;
  organizationId: string;
  organizationUnitId: string | null;
  managerId: string | null;
  firstName: string;
  lastName: string;
}

/**
 * Reads only the Employee fields the KPI scorecard feature needs.
 * scope:kpi cannot import employee-data-access's repository/service classes
 * (Nx module boundary), so this queries the shared "employees" table
 * directly through PrismaService - same pattern as every other scope's own
 * reader (IntranetEmployeeRepository, payroll/leave/attendance/...).
 * managerId is included because the manager chain (Secretary -> Director ->
 * CEO) drives the reporting rollup in a later phase.
 */
@Injectable()
export class KpiEmployeeRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(tenantId: string, id: string): Promise<KpiEligibleEmployee | null> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.employee.findFirst({
        where: { id, tenantId, deletedAt: null },
        select: {
          id: true,
          userId: true,
          organizationId: true,
          organizationUnitId: true,
          managerId: true,
          firstName: true,
          lastName: true,
        },
      }),
    );
  }

  findByUserId(tenantId: string, userId: string): Promise<KpiEligibleEmployee | null> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.employee.findFirst({
        where: { tenantId, userId, deletedAt: null },
        select: {
          id: true,
          userId: true,
          organizationId: true,
          organizationUnitId: true,
          managerId: true,
          firstName: true,
          lastName: true,
        },
      }),
    );
  }
}
