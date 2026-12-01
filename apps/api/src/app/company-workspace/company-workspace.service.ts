import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { AddOnModule } from '@prisma/client';
import { PrismaService } from '@africahr/platform-database';
import { TenantAddOnRepository } from '@africahr/finance-data-access';
import { AnnouncementRepository, PolicyRepository } from '@africahr/intranet-data-access';
import { RequestUser } from '@africahr/platform-auth';
import { CeoDashboardService } from '../ceo-dashboard/ceo-dashboard.service';
import { CompanyWorkspaceResponseDto } from './dto/company-workspace-response.dto';

const RECENT_DOCUMENTS_LIMIT = 5;

/**
 * The per-organization counterpart to CeoDashboardService - same finance/
 * KPI/approvals/AR-AP data, filtered down to one company, plus that
 * company's own recent policies and announcements ("documents" per the
 * Josh Group Connect proposal). Reuses CeoDashboardService's public
 * safeXxx methods rather than duplicating their aggregation logic -
 * see that service's own doc comment.
 *
 * Lives at the app level for the same reason CeoDashboardService does:
 * Finance/KPI/Leave/Invoicing/AP/Intranet's Nx scope tags can't depend on
 * each other directly.
 */
@Injectable()
export class CompanyWorkspaceService {
  private readonly logger = new Logger(CompanyWorkspaceService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly addOns: TenantAddOnRepository,
    private readonly ceoDashboard: CeoDashboardService,
    private readonly policies: PolicyRepository,
    private readonly announcements: AnnouncementRepository,
  ) {}

  async getWorkspace(tenantId: string, organizationId: string, actor: RequestUser): Promise<CompanyWorkspaceResponseDto> {
    const organization = await this.prisma.withTenantContext(tenantId, (tx) =>
      tx.organization.findFirst({
        where: { id: organizationId, tenantId, deletedAt: null },
        select: { id: true, legalName: true },
      }),
    );
    if (!organization) {
      throw new NotFoundException(`Organization "${organizationId}" not found`);
    }

    const now = new Date();
    const periodFrom = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const orgList = [{ id: organization.id }];

    const [financeEnabled, performanceEnabled, invoicingEnabled] = await Promise.all([
      this.addOns.isEnabled(tenantId, AddOnModule.FINANCE),
      this.addOns.isEnabled(tenantId, AddOnModule.PERFORMANCE),
      this.addOns.isEnabled(tenantId, AddOnModule.INVOICING),
    ]);

    const [financial, financeApprovals] = financeEnabled
      ? await Promise.all([
          this.ceoDashboard.safeFinancialSnapshot(tenantId, orgList, periodFrom, now),
          this.ceoDashboard.safePendingFinanceApprovals(tenantId, orgList),
        ])
      : [[], []];

    const [allLeaveApprovals, allKpiSnapshot, allOutstanding, recentPolicies, recentAnnouncements, overdueActionItems] =
      await Promise.all([
        this.ceoDashboard.safePendingLeaveApprovals(tenantId),
        performanceEnabled ? this.ceoDashboard.safeKpiSnapshot(tenantId, actor) : Promise.resolve([]),
        this.ceoDashboard.safeOutstanding(tenantId, invoicingEnabled),
        this.safeRecentPolicies(tenantId, organizationId),
        this.safeRecentAnnouncements(tenantId, organizationId),
        this.ceoDashboard.safeOverdueActionItems(tenantId, [organizationId]),
      ]);

    const leaveApprovals = allLeaveApprovals.filter((approval) => approval.organizationId === organizationId);
    const kpi = allKpiSnapshot.find((row) => row.organizationId === organizationId) ?? null;
    const outstanding = allOutstanding.filter((row) => row.organizationId === organizationId);

    return {
      organizationId: organization.id,
      legalName: organization.legalName,
      generatedAt: now.toISOString(),
      periodFrom: periodFrom.toISOString(),
      periodTo: now.toISOString(),
      financeEnabled,
      financial,
      pendingApprovals: [...financeApprovals, ...leaveApprovals],
      performanceEnabled,
      kpi,
      invoicingEnabled,
      outstanding,
      policies: recentPolicies,
      announcements: recentAnnouncements,
      overdueActionItems,
    };
  }

  // "Visible to the company" here means the audience an employee of this
  // organization (with no specific department) would see - group-wide
  // and organization-specific documents, same as listVisibleTo's own
  // employee-audience matching, just without a department filter since
  // this is a company-wide view, not one department's.
  private async safeRecentPolicies(tenantId: string, organizationId: string): Promise<CompanyWorkspaceResponseDto['policies']> {
    try {
      const policies = await this.policies.listVisibleTo(tenantId, { organizationId, organizationUnitId: null });
      return policies.slice(0, RECENT_DOCUMENTS_LIMIT).map((policy) => ({
        id: policy.id,
        title: policy.title,
        createdAt: policy.publishedAt.toISOString(),
      }));
    } catch (error) {
      this.logger.warn(`Failed to list recent policies: ${(error as Error).message}`);
      return [];
    }
  }

  private async safeRecentAnnouncements(
    tenantId: string,
    organizationId: string,
  ): Promise<CompanyWorkspaceResponseDto['announcements']> {
    try {
      const announcements = await this.announcements.listVisibleTo(tenantId, { organizationId, organizationUnitId: null });
      return announcements.slice(0, RECENT_DOCUMENTS_LIMIT).map((announcement) => ({
        id: announcement.id,
        title: announcement.title,
        createdAt: announcement.createdAt.toISOString(),
      }));
    } catch (error) {
      this.logger.warn(`Failed to list recent announcements: ${(error as Error).message}`);
      return [];
    }
  }
}
