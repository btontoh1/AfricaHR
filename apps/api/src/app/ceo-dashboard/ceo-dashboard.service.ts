import { Injectable, Logger } from '@nestjs/common';
import { AddOnModule, LeaveRequestStatus, VendorBillStatus } from '@prisma/client';
import { PrismaService } from '@africahr/platform-database';
import { FinanceReportsService } from '@africahr/finance-feature';
import { GlJournalEntryRepository, TenantAddOnRepository } from '@africahr/finance-data-access';
import { GlAccountCode } from '@africahr/finance-domain';
import { KpiResultService } from '@africahr/kpi-feature';
import { LeaveRequestRepository } from '@africahr/leave-data-access';
import { CustomerInvoiceRepository } from '@africahr/invoicing-data-access';
import { VendorBillRepository } from '@africahr/ap-data-access';
import { ActionItemRepository } from '@africahr/action-items-data-access';
import { RequestUser } from '@africahr/platform-auth';
import { CeoDashboardResponseDto } from './dto/ceo-dashboard-response.dto';

/**
 * Aggregates read-only data that already exists in separate feature
 * modules (Finance, KPI, Leave, Invoicing, AP) into the one CEO-level
 * screen the Josh Group Connect proposal calls for. Lives at the app
 * level, not in any of those scopes' own feature libs, because their Nx
 * scope tags can't depend on each other directly - same reasoning as
 * PlatformDashboardService/WeeklyReportReminderService.
 *
 * v1 deliberately shows every organization side-by-side rather than one
 * blended group total - combining booking value, agency income, and loan
 * disbursements into a single number needs an intercompany-elimination
 * policy decided first (see docs/josh-group-connect-roadmap.md).
 *
 * Each section degrades independently (try/catch -> empty/null + log),
 * same posture as PlatformDashboardService - one module's failure or
 * disabled add-on should never blank out the rest of the screen.
 *
 * The safeXxx methods are public (not just an internal implementation
 * detail of getSummary) so CompanyWorkspaceService can reuse the exact
 * same per-organization aggregation for its single-company view, filtered
 * down to one organizationId, rather than duplicating this logic.
 */
@Injectable()
export class CeoDashboardService {
  private readonly logger = new Logger(CeoDashboardService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly addOns: TenantAddOnRepository,
    private readonly financeReports: FinanceReportsService,
    private readonly journalEntries: GlJournalEntryRepository,
    private readonly kpiResults: KpiResultService,
    private readonly leaveRequests: LeaveRequestRepository,
    private readonly customerInvoices: CustomerInvoiceRepository,
    private readonly vendorBills: VendorBillRepository,
    private readonly actionItems: ActionItemRepository,
  ) {}

  async getSummary(tenantId: string, actor: RequestUser): Promise<CeoDashboardResponseDto> {
    const now = new Date();
    const periodFrom = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

    const organizations = await this.prisma.withTenantContext(tenantId, (tx) =>
      tx.organization.findMany({
        where: { tenantId, deletedAt: null },
        select: { id: true, legalName: true },
        orderBy: { legalName: 'asc' },
      }),
    );

    const [financeEnabled, performanceEnabled, invoicingEnabled] = await Promise.all([
      this.addOns.isEnabled(tenantId, AddOnModule.FINANCE),
      this.addOns.isEnabled(tenantId, AddOnModule.PERFORMANCE),
      this.addOns.isEnabled(tenantId, AddOnModule.INVOICING),
    ]);

    const [financial, financeApprovals] = financeEnabled
      ? await Promise.all([
          this.safeFinancialSnapshot(tenantId, organizations, periodFrom, now),
          this.safePendingFinanceApprovals(tenantId, organizations),
        ])
      : [[], []];

    const leaveApprovals = await this.safePendingLeaveApprovals(tenantId);

    const kpiSnapshot = performanceEnabled ? await this.safeKpiSnapshot(tenantId, actor) : [];

    const outstanding = await this.safeOutstanding(tenantId, invoicingEnabled);

    const overdueActionItems = await this.safeOverdueActionItems(
      tenantId,
      organizations.map((org) => org.id),
    );

    return {
      generatedAt: now.toISOString(),
      periodFrom: periodFrom.toISOString(),
      periodTo: now.toISOString(),
      organizations: organizations.map((org) => ({ id: org.id, legalName: org.legalName })),
      financeEnabled,
      financial,
      pendingApprovals: [...financeApprovals, ...leaveApprovals],
      performanceEnabled,
      kpiSnapshot,
      invoicingEnabled,
      outstanding,
      overdueActionItems,
    };
  }

  async safeOverdueActionItems(
    tenantId: string,
    organizationIds: string[],
  ): Promise<CeoDashboardResponseDto['overdueActionItems']> {
    try {
      const items = await this.actionItems.listOverdueForOrganizations(tenantId, organizationIds);
      return items.map((item) => ({
        id: item.id,
        organizationId: item.organizationId,
        title: item.title,
        assignedToName: `${item.assignedTo.firstName} ${item.assignedTo.lastName}`,
        dueDate: item.dueDate.toISOString(),
        linkPath: `/action-items?organizationId=${item.organizationId}`,
      }));
    } catch (error) {
      this.logger.warn(`Failed to list overdue action items: ${(error as Error).message}`);
      return [];
    }
  }

  async safeFinancialSnapshot(
    tenantId: string,
    organizations: { id: string }[],
    periodFrom: Date,
    now: Date,
  ): Promise<CeoDashboardResponseDto['financial']> {
    try {
      const rows: CeoDashboardResponseDto['financial'] = [];
      for (const org of organizations) {
        const [profitAndLoss, trialBalance] = await Promise.all([
          this.financeReports.profitAndLoss(tenantId, { organizationId: org.id, from: periodFrom, to: now }),
          this.financeReports.trialBalance(tenantId, { organizationId: org.id, asOf: now }),
        ]);

        for (const currencyLine of profitAndLoss.byCurrency) {
          const cashRow = trialBalance.byCurrency
            .find((line) => line.currency === currencyLine.currency)
            ?.accounts.find((account) => account.accountCode === GlAccountCode.CASH_AND_BANK);
          rows.push({
            organizationId: org.id,
            currency: currencyLine.currency,
            revenue: currencyLine.totalRevenue,
            expenses: currencyLine.totalExpense,
            netProfit: currencyLine.netIncome,
            cashBalance: cashRow ? cashRow.debit - cashRow.credit : null,
          });
        }
      }
      return rows;
    } catch (error) {
      this.logger.warn(`Failed to build financial snapshot: ${(error as Error).message}`);
      return [];
    }
  }

  async safePendingFinanceApprovals(
    tenantId: string,
    organizations: { id: string }[],
  ): Promise<CeoDashboardResponseDto['pendingApprovals']> {
    try {
      const perOrg = await Promise.all(
        organizations.map((org) => this.journalEntries.listPending(tenantId, org.id)),
      );
      return perOrg.flat().map((entry) => ({
        source: 'FINANCE_JOURNAL_ENTRY' as const,
        id: entry.id,
        organizationId: entry.organizationId,
        description: entry.description,
        createdAt: entry.createdAt.toISOString(),
        linkPath: '/finance/pending-approvals',
      }));
    } catch (error) {
      this.logger.warn(`Failed to list pending journal entries: ${(error as Error).message}`);
      return [];
    }
  }

  async safePendingLeaveApprovals(tenantId: string): Promise<CeoDashboardResponseDto['pendingApprovals']> {
    try {
      const pending = await this.leaveRequests.list(tenantId, { status: LeaveRequestStatus.PENDING });
      if (pending.length === 0) {
        return [];
      }
      const employeeIds = [...new Set(pending.map((request) => request.employeeId))];
      const employees = await this.prisma.withTenantContext(tenantId, (tx) =>
        tx.employee.findMany({
          where: { id: { in: employeeIds }, tenantId },
          select: { id: true, organizationId: true, firstName: true, lastName: true },
        }),
      );
      const employeeById = new Map(employees.map((employee) => [employee.id, employee]));

      return pending
        .map((request) => {
          const employee = employeeById.get(request.employeeId);
          if (!employee) {
            return null;
          }
          return {
            source: 'LEAVE_REQUEST' as const,
            id: request.id,
            organizationId: employee.organizationId,
            description: `Leave request - ${employee.firstName} ${employee.lastName} (${request.startDate.toISOString().slice(0, 10)} to ${request.endDate.toISOString().slice(0, 10)})`,
            createdAt: request.createdAt.toISOString(),
            linkPath: '/leave/requests',
          };
        })
        .filter((row): row is NonNullable<typeof row> => row !== null);
    } catch (error) {
      this.logger.warn(`Failed to list pending leave requests: ${(error as Error).message}`);
      return [];
    }
  }

  async safeKpiSnapshot(tenantId: string, actor: RequestUser): Promise<CeoDashboardResponseDto['kpiSnapshot']> {
    try {
      const entries = await this.kpiResults.getDashboard(tenantId, actor, undefined, 1);
      const employeeIds = [...new Set(entries.map((entry) => entry.employeeId))];
      if (employeeIds.length === 0) {
        return [];
      }
      const employees = await this.prisma.withTenantContext(tenantId, (tx) =>
        tx.employee.findMany({
          where: { id: { in: employeeIds }, tenantId },
          select: { id: true, organizationId: true },
        }),
      );
      const organizationIdByEmployee = new Map(employees.map((employee) => [employee.id, employee.organizationId]));

      const byOrg = new Map<string, { total: number; scored: number; count: number }>();
      for (const entry of entries) {
        const organizationId = organizationIdByEmployee.get(entry.employeeId);
        if (!organizationId) {
          continue;
        }
        const bucket = byOrg.get(organizationId) ?? { total: 0, scored: 0, count: 0 };
        bucket.count += 1;
        if (entry.currentScore !== null && entry.currentScore !== undefined) {
          bucket.total += entry.currentScore;
          bucket.scored += 1;
        }
        byOrg.set(organizationId, bucket);
      }

      return [...byOrg.entries()].map(([organizationId, bucket]) => ({
        organizationId,
        averageScore: bucket.scored > 0 ? bucket.total / bucket.scored : null,
        employeeCount: bucket.count,
      }));
    } catch (error) {
      this.logger.warn(`Failed to build KPI snapshot: ${(error as Error).message}`);
      return [];
    }
  }

  async safeOutstanding(
    tenantId: string,
    invoicingEnabled: boolean,
  ): Promise<CeoDashboardResponseDto['outstanding']> {
    try {
      const now = new Date();
      type Bucket = { receivablesTotal: number; receivablesOverdue: number; payablesTotal: number; payablesOverdue: number };
      const byOrgCurrency = new Map<string, Bucket>();
      const key = (organizationId: string, currency: string) => `${organizationId}:${currency}`;
      const bucketFor = (organizationId: string, currency: string): Bucket => {
        const k = key(organizationId, currency);
        const existing = byOrgCurrency.get(k);
        if (existing) {
          return existing;
        }
        const fresh: Bucket = { receivablesTotal: 0, receivablesOverdue: 0, payablesTotal: 0, payablesOverdue: 0 };
        byOrgCurrency.set(k, fresh);
        return fresh;
      };

      if (invoicingEnabled) {
        const invoices = await this.customerInvoices.list(tenantId);
        for (const invoice of invoices) {
          if (invoice.status !== 'SENT' && invoice.status !== 'OVERDUE') {
            continue;
          }
          const bucket = bucketFor(invoice.organizationId, invoice.currency);
          const amount = Number(invoice.total);
          bucket.receivablesTotal += amount;
          if (invoice.dueDate < now) {
            bucket.receivablesOverdue += amount;
          }
        }
      }

      const bills = await this.vendorBills.list(tenantId);
      for (const bill of bills) {
        if (bill.status !== VendorBillStatus.APPROVED && bill.status !== VendorBillStatus.PARTIALLY_PAID) {
          continue;
        }
        const remaining = Number(bill.total) - Number(bill.amountPaid);
        if (remaining <= 0) {
          continue;
        }
        const bucket = bucketFor(bill.organizationId, bill.currency);
        bucket.payablesTotal += remaining;
        if (bill.dueDate < now) {
          bucket.payablesOverdue += remaining;
        }
      }

      return [...byOrgCurrency.entries()].map(([k, bucket]) => {
        const [organizationId, currency] = k.split(':');
        return { organizationId, currency, ...bucket };
      });
    } catch (error) {
      this.logger.warn(`Failed to build AR/AP outstanding snapshot: ${(error as Error).message}`);
      return [];
    }
  }
}
