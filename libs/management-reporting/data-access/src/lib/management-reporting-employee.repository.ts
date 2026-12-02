import { Injectable } from '@nestjs/common';
import { PrismaService } from '@africahr/platform-database';

/**
 * Reads only the Employee fields the management-reporting feature needs.
 * scope:management-reporting cannot import employee-data-access's
 * repository/service classes (Nx module boundary), so this queries the
 * shared "employees" table directly through PrismaService - same pattern as
 * ActionItemEmployeeRepository and every other scope's own reader.
 */
@Injectable()
export class ManagementReportingEmployeeRepository {
  constructor(private readonly prisma: PrismaService) {}

  async employeeExistsInOrganization(tenantId: string, organizationId: string, employeeId: string): Promise<boolean> {
    const employee = await this.prisma.withTenantContext(tenantId, (tx) =>
      tx.employee.findFirst({
        where: { id: employeeId, tenantId, organizationId, deletedAt: null },
        select: { id: true },
      }),
    );
    return employee !== null;
  }
}
