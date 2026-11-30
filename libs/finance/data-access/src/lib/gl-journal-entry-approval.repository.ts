import { Injectable } from '@nestjs/common';
import { PrismaService } from '@africahr/platform-database';
import { JOURNAL_ENTRY_APPROVAL_DECISION_TYPE, JournalEntryApprovalLimitInput } from '@africahr/finance-domain';

export interface FinanceApproverEmployee {
  id: string;
  organizationId: string;
  jobTitle: string;
}

/**
 * Reads only what the approval gate needs from two tables scope:finance
 * doesn't own (employees, delegations_of_authority) - Nx module boundaries
 * block importing employee-data-access's or authority-data-access's own
 * repository/service classes from here, so this queries the shared tables
 * directly through PrismaService, same pattern as every other scope's own
 * reader (AuthorityEmployeeRepository, HrCaseRecordRepository.
 * findUsersByIds, ...).
 */
@Injectable()
export class GlJournalEntryApprovalRepository {
  constructor(private readonly prisma: PrismaService) {}

  findApproverEmployee(tenantId: string, userId: string): Promise<FinanceApproverEmployee | null> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.employee.findFirst({
        where: { tenantId, userId, deletedAt: null },
        select: { id: true, organizationId: true, jobTitle: true },
      }),
    );
  }

  /**
   * Matches DelegationOfAuthority.roleName against the approver's own
   * Employee.jobTitle, exactly (case-sensitive, no normalization) - same
   * matching precision DelegationOfAuthorityService.findByRoleName already
   * applies when enforcing the one-row-per-role-per-company uniqueness
   * constraint. A role with no delegation at all, or none naming this
   * decision type, resolves to null (cannot approve - see
   * canApproveJournalEntryAmount's own doc comment on treating that the
   * same as an explicit NONE).
   */
  async findApprovalLimit(
    tenantId: string,
    organizationId: string,
    roleName: string,
  ): Promise<JournalEntryApprovalLimitInput | null> {
    const delegation = await this.prisma.withTenantContext(tenantId, (tx) =>
      tx.delegationOfAuthority.findFirst({
        where: { tenantId, organizationId, roleName, deletedAt: null },
        include: { limits: { where: { decisionType: JOURNAL_ENTRY_APPROVAL_DECISION_TYPE } } },
      }),
    );
    const limit = delegation?.limits[0];
    if (!limit) {
      return null;
    }
    return {
      authorityLevel: limit.authorityLevel,
      limitAmount: limit.limitAmount != null ? limit.limitAmount.toNumber() : null,
      currency: limit.currency,
    };
  }
}
