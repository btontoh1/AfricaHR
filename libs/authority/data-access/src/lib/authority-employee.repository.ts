import { Injectable } from '@nestjs/common';
import { PrismaService } from '@africahr/platform-database';

export interface AuthorityEligibleEmployee {
  id: string;
  organizationId: string;
}

/**
 * Reads only the Employee field the authority feature needs. scope:authority
 * cannot import employee-data-access's repository/service classes (Nx
 * module boundary), so this queries the shared "employees" table directly
 * through PrismaService - same pattern as every other scope's own reader
 * (KpiEmployeeRepository, IntranetEmployeeRepository, ...). Lets a
 * self-service viewer see their own company's delegations of authority
 * without needing ORGANIZATION_READ to pick a company first (see
 * DelegationOfAuthorityService.listForSelf).
 */
@Injectable()
export class AuthorityEmployeeRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUserId(tenantId: string, userId: string): Promise<AuthorityEligibleEmployee | null> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.employee.findFirst({
        where: { tenantId, userId, deletedAt: null },
        select: { id: true, organizationId: true },
      }),
    );
  }
}
