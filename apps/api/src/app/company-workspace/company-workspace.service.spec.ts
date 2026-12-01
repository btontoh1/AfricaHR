import { NotFoundException } from '@nestjs/common';
import { AddOnModule } from '@prisma/client';
import { PrismaService } from '@africahr/platform-database';
import { TenantAddOnRepository } from '@africahr/finance-data-access';
import { AnnouncementRepository, PolicyRepository } from '@africahr/intranet-data-access';
import { RequestUser, SystemRole } from '@africahr/platform-auth';
import { CeoDashboardService } from '../ceo-dashboard/ceo-dashboard.service';
import { CompanyWorkspaceService } from './company-workspace.service';

describe('CompanyWorkspaceService', () => {
  let service: CompanyWorkspaceService;
  let prisma: { withTenantContext: jest.Mock };
  let addOns: jest.Mocked<TenantAddOnRepository>;
  let ceoDashboard: jest.Mocked<
    Pick<
      CeoDashboardService,
      | 'safeFinancialSnapshot'
      | 'safePendingFinanceApprovals'
      | 'safePendingLeaveApprovals'
      | 'safeKpiSnapshot'
      | 'safeOutstanding'
      | 'safeOverdueActionItems'
    >
  >;
  let policies: jest.Mocked<PolicyRepository>;
  let announcements: jest.Mocked<AnnouncementRepository>;

  const actor: RequestUser = {
    sub: 'actor-1',
    email: 'manager@test.com',
    role: SystemRole.ORG_ADMIN,
    tenantId: 'tenant-1',
    organizationId: 'org-1',
    organizationUnitId: null,
    iat: 0,
    exp: 0,
  };

  beforeEach(() => {
    prisma = {
      withTenantContext: jest.fn((_tenantId, fn) =>
        fn({ organization: { findFirst: jest.fn().mockResolvedValue({ id: 'org-1', legalName: 'Josh Travels' }) } }),
      ),
    };
    addOns = { isEnabled: jest.fn().mockResolvedValue(false) } as unknown as jest.Mocked<TenantAddOnRepository>;
    ceoDashboard = {
      safeFinancialSnapshot: jest.fn().mockResolvedValue([]),
      safePendingFinanceApprovals: jest.fn().mockResolvedValue([]),
      safePendingLeaveApprovals: jest.fn().mockResolvedValue([]),
      safeKpiSnapshot: jest.fn().mockResolvedValue([]),
      safeOutstanding: jest.fn().mockResolvedValue([]),
      safeOverdueActionItems: jest.fn().mockResolvedValue([]),
    };
    policies = { listVisibleTo: jest.fn().mockResolvedValue([]) } as unknown as jest.Mocked<PolicyRepository>;
    announcements = { listVisibleTo: jest.fn().mockResolvedValue([]) } as unknown as jest.Mocked<AnnouncementRepository>;

    service = new CompanyWorkspaceService(
      prisma as unknown as PrismaService,
      addOns,
      ceoDashboard as unknown as CeoDashboardService,
      policies,
      announcements,
    );
  });

  it('rejects an organization that does not exist in this tenant', async () => {
    prisma.withTenantContext.mockImplementationOnce((_tenantId, fn) => fn({ organization: { findFirst: jest.fn().mockResolvedValue(null) } }));

    await expect(service.getWorkspace('tenant-1', 'missing-org', actor)).rejects.toThrow(NotFoundException);
  });

  it('skips the finance snapshot/approvals entirely when the Finance add-on is disabled', async () => {
    await service.getWorkspace('tenant-1', 'org-1', actor);

    expect(ceoDashboard.safeFinancialSnapshot).not.toHaveBeenCalled();
    expect(ceoDashboard.safePendingFinanceApprovals).not.toHaveBeenCalled();
  });

  it('calls CeoDashboardService with a single-organization list when Finance is enabled', async () => {
    addOns.isEnabled.mockImplementation(async (_tenantId, addOn) => addOn === AddOnModule.FINANCE);
    ceoDashboard.safeFinancialSnapshot.mockResolvedValue([
      { organizationId: 'org-1', currency: 'GHS', revenue: 1000, expenses: 400, netProfit: 600, cashBalance: 2000 },
    ]);

    const result = await service.getWorkspace('tenant-1', 'org-1', actor);

    expect(ceoDashboard.safeFinancialSnapshot).toHaveBeenCalledWith(
      'tenant-1',
      [{ id: 'org-1' }],
      expect.any(Date),
      expect.any(Date),
    );
    expect(result.financial).toEqual([
      { organizationId: 'org-1', currency: 'GHS', revenue: 1000, expenses: 400, netProfit: 600, cashBalance: 2000 },
    ]);
  });

  it('filters pending leave approvals down to this organization only', async () => {
    ceoDashboard.safePendingLeaveApprovals.mockResolvedValue([
      { source: 'LEAVE_REQUEST', id: 'leave-1', organizationId: 'org-1', description: 'Ama', createdAt: '', linkPath: '/leave/requests' },
      { source: 'LEAVE_REQUEST', id: 'leave-2', organizationId: 'org-2', description: 'Kwame', createdAt: '', linkPath: '/leave/requests' },
    ]);

    const result = await service.getWorkspace('tenant-1', 'org-1', actor);

    expect(result.pendingApprovals).toEqual([
      { source: 'LEAVE_REQUEST', id: 'leave-1', organizationId: 'org-1', description: 'Ama', createdAt: '', linkPath: '/leave/requests' },
    ]);
  });

  it('picks only this organization\'s KPI bucket, or null if it has none', async () => {
    addOns.isEnabled.mockImplementation(async (_tenantId, addOn) => addOn === AddOnModule.PERFORMANCE);
    ceoDashboard.safeKpiSnapshot.mockResolvedValue([
      { organizationId: 'org-1', averageScore: 80, employeeCount: 3 },
      { organizationId: 'org-2', averageScore: 50, employeeCount: 2 },
    ]);

    const result = await service.getWorkspace('tenant-1', 'org-1', actor);

    expect(result.kpi).toEqual({ organizationId: 'org-1', averageScore: 80, employeeCount: 3 });
  });

  it('returns null for kpi when no bucket matches this organization', async () => {
    ceoDashboard.safeKpiSnapshot.mockResolvedValue([{ organizationId: 'org-2', averageScore: 50, employeeCount: 2 }]);

    const result = await service.getWorkspace('tenant-1', 'org-1', actor);

    expect(result.kpi).toBeNull();
  });

  it('filters outstanding AR/AP rows down to this organization only', async () => {
    ceoDashboard.safeOutstanding.mockResolvedValue([
      { organizationId: 'org-1', currency: 'GHS', receivablesTotal: 100, receivablesOverdue: 0, payablesTotal: 50, payablesOverdue: 0 },
      { organizationId: 'org-2', currency: 'GHS', receivablesTotal: 999, receivablesOverdue: 0, payablesTotal: 999, payablesOverdue: 0 },
    ]);

    const result = await service.getWorkspace('tenant-1', 'org-1', actor);

    expect(result.outstanding).toEqual([
      { organizationId: 'org-1', currency: 'GHS', receivablesTotal: 100, receivablesOverdue: 0, payablesTotal: 50, payablesOverdue: 0 },
    ]);
  });

  it('lists recent policies and announcements visible to this organization (no department)', async () => {
    policies.listVisibleTo.mockResolvedValue([
      { id: 'policy-1', title: 'Leave Policy', publishedAt: new Date('2026-01-01T00:00:00.000Z') } as never,
    ]);
    announcements.listVisibleTo.mockResolvedValue([
      { id: 'announcement-1', title: 'Office closed', createdAt: new Date('2026-02-01T00:00:00.000Z') } as never,
    ]);

    const result = await service.getWorkspace('tenant-1', 'org-1', actor);

    expect(policies.listVisibleTo).toHaveBeenCalledWith('tenant-1', { organizationId: 'org-1', organizationUnitId: null });
    expect(announcements.listVisibleTo).toHaveBeenCalledWith('tenant-1', { organizationId: 'org-1', organizationUnitId: null });
    expect(result.policies).toEqual([{ id: 'policy-1', title: 'Leave Policy', createdAt: '2026-01-01T00:00:00.000Z' }]);
    expect(result.announcements).toEqual([{ id: 'announcement-1', title: 'Office closed', createdAt: '2026-02-01T00:00:00.000Z' }]);
  });

  it('degrades documents to an empty list instead of throwing when the repository call fails', async () => {
    policies.listVisibleTo.mockRejectedValue(new Error('boom'));

    const result = await service.getWorkspace('tenant-1', 'org-1', actor);

    expect(result.policies).toEqual([]);
  });

  it('passes a single-organization list to CeoDashboardService.safeOverdueActionItems', async () => {
    ceoDashboard.safeOverdueActionItems.mockResolvedValue([
      { id: 'action-1', organizationId: 'org-1', title: 'Renew lease', assignedToName: 'Ama Owusu', dueDate: '2026-11-01T00:00:00.000Z', linkPath: '/action-items' },
    ]);

    const result = await service.getWorkspace('tenant-1', 'org-1', actor);

    expect(ceoDashboard.safeOverdueActionItems).toHaveBeenCalledWith('tenant-1', ['org-1']);
    expect(result.overdueActionItems).toEqual([
      { id: 'action-1', organizationId: 'org-1', title: 'Renew lease', assignedToName: 'Ama Owusu', dueDate: '2026-11-01T00:00:00.000Z', linkPath: '/action-items' },
    ]);
  });
});
