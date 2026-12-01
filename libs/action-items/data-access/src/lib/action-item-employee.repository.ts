import { Injectable } from '@nestjs/common';
import { PrismaService } from '@africahr/platform-database';

export interface ActionItemEligibleEmployee {
  id: string;
  organizationId: string;
  firstName: string;
  lastName: string;
}

/**
 * Reads only the Employee fields the action-items feature needs.
 * scope:action-items cannot import employee-data-access's repository/
 * service classes (Nx module boundary), so this queries the shared
 * "employees" table directly through PrismaService - same pattern as
 * every other scope's own reader (IntranetEmployeeRepository,
 * KpiEmployeeRepository, LeaveEmployeeRepository, ...). findByUserId is
 * what makes self-service possible: resolving "the caller's own Employee
 * record" from the JWT's User id, so MyActionItemController can list and
 * complete only items actually assigned to that employee.
 */
@Injectable()
export class ActionItemEmployeeRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUserId(tenantId: string, userId: string): Promise<ActionItemEligibleEmployee | null> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.employee.findFirst({
        where: { tenantId, userId, deletedAt: null },
        select: { id: true, organizationId: true, firstName: true, lastName: true },
      }),
    );
  }
}
