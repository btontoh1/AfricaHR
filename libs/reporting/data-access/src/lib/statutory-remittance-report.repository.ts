import { Injectable } from '@nestjs/common';
import { PrismaService } from '@africahr/platform-database';
import { PayslipRemittanceEntry } from '@africahr/reporting-domain';

export interface StatutoryRemittanceReportParams {
  organizationId?: string;
  from: Date;
  to: Date;
}

/**
 * Reads Payslip/PayRun/Employee fields statutory-remittance reporting
 * needs, via the shared PrismaService directly (same cross-bounded-context
 * read pattern as PayrollCostReportRepository). Prisma's Decimal fields are
 * converted to plain numbers here at the boundary, so the domain layer's
 * summarizeStatutoryRemittance stays free of a Decimal dependency.
 */
@Injectable()
export class StatutoryRemittanceReportRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listPayslipRemittances(
    tenantId: string,
    params: StatutoryRemittanceReportParams,
  ): Promise<PayslipRemittanceEntry[]> {
    const payslips = await this.prisma.withTenantContext(tenantId, (tx) =>
      tx.payslip.findMany({
        where: {
          tenantId,
          deletedAt: null,
          payRun: {
            organizationId: params.organizationId,
            periodStart: { gte: params.from },
            periodEnd: { lte: params.to },
          },
        },
        select: {
          employeeId: true,
          countryCode: true,
          currency: true,
          ssnitEmployee: true,
          ssnitEmployer: true,
          payeTax: true,
          ghanaTier2PensionEmployer: true,
          employee: {
            select: { firstName: true, lastName: true },
          },
        },
      }),
    );

    return payslips.map((payslip) => ({
      employeeId: payslip.employeeId,
      employeeName: `${payslip.employee.firstName} ${payslip.employee.lastName}`,
      countryCode: payslip.countryCode,
      currency: payslip.currency,
      ssnitEmployee: payslip.ssnitEmployee.toNumber(),
      ssnitEmployer: payslip.ssnitEmployer.toNumber(),
      payeTax: payslip.payeTax.toNumber(),
      ghanaTier2PensionEmployer: payslip.ghanaTier2PensionEmployer.toNumber(),
    }));
  }
}
