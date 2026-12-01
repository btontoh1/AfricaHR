import { Injectable } from '@nestjs/common';
import { PrismaService } from '@africahr/platform-database';

export interface PolicyDueForReview {
  tenantId: string;
  userId: string;
  employeeId: string;
  firstName: string;
  policyId: string;
  title: string;
  reviewDate: Date;
}

@Injectable()
export class PolicyReviewReminderRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Cross-tenant, across every tenant at once - same reasoning as
   * WeeklyReportReminderRepository.findEmployeesMissingReport: goes
   * through the §5 SECURITY DEFINER escape hatch
   * (find_policies_due_for_review) rather than withTenantContext, since
   * no single tenant context covers every tenant's rows.
   */
  findPoliciesDueForReview(asOf: Date): Promise<PolicyDueForReview[]> {
    return this.prisma.$queryRaw<
      PolicyDueForReview[]
    >`SELECT * FROM find_policies_due_for_review(${asOf}::date)`;
  }
}
