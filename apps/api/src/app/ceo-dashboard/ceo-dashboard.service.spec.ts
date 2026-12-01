import { AddOnModule, LeaveRequestStatus, VendorBillStatus } from '@prisma/client';
import { PrismaService } from '@africahr/platform-database';
import { FinanceReportsService } from '@africahr/finance-feature';
import { GlJournalEntryRepository, TenantAddOnRepository } from '@africahr/finance-data-access';
import { KpiResultService } from '@africahr/kpi-feature';
import { LeaveRequestRepository } from '@africahr/leave-data-access';
import { CustomerInvoiceRepository } from '@africahr/invoicing-data-access';
import { VendorBillRepository } from '@africahr/ap-data-access';
import { ActionItemRepository } from '@africahr/action-items-data-access';
import { RequestUser, SystemRole } from '@africahr/platform-auth';
import { CeoDashboardService } from './ceo-dashboard.service';

describe('CeoDashboardService', () => {
  let service: CeoDashboardService;
  let prisma: { withTenantContext: jest.Mock; employee: { findMany: jest.Mock } };
  let addOns: jest.Mocked<TenantAddOnRepository>;
  let financeReports: jest.Mocked<FinanceReportsService>;
  let journalEntries: jest.Mocked<GlJournalEntryRepository>;
  let kpiResults: jest.Mocked<KpiResultService>;
  let leaveRequests: jest.Mocked<LeaveRequestRepository>;
  let customerInvoices: jest.Mocked<CustomerInvoiceRepository>;
  let vendorBills: jest.Mocked<VendorBillRepository>;
  let actionItems: jest.Mocked<ActionItemRepository>;

  const actor: RequestUser = {
    sub: 'actor-1',
    email: 'ceo@test.com',
    role: SystemRole.TENANT_ADMIN,
    tenantId: 'tenant-1',
    organizationId: null,
    organizationUnitId: null,
    iat: 0,
    exp: 0,
  };

  const organizations = [{ id: 'org-1', legalName: 'Josh Travels' }];

  beforeEach(() => {
    const employeeFindMany = jest.fn();
    prisma = {
      withTenantContext: jest.fn((_tenantId, fn) =>
        fn({
          organization: { findMany: jest.fn().mockResolvedValue(organizations) },
          employee: { findMany: employeeFindMany },
        }),
      ),
      employee: { findMany: employeeFindMany },
    };

    addOns = { isEnabled: jest.fn() } as unknown as jest.Mocked<TenantAddOnRepository>;
    financeReports = {
      profitAndLoss: jest.fn(),
      trialBalance: jest.fn(),
    } as unknown as jest.Mocked<FinanceReportsService>;
    journalEntries = { listPending: jest.fn() } as unknown as jest.Mocked<GlJournalEntryRepository>;
    kpiResults = { getDashboard: jest.fn() } as unknown as jest.Mocked<KpiResultService>;
    leaveRequests = { list: jest.fn() } as unknown as jest.Mocked<LeaveRequestRepository>;
    customerInvoices = { list: jest.fn() } as unknown as jest.Mocked<CustomerInvoiceRepository>;
    vendorBills = { list: jest.fn() } as unknown as jest.Mocked<VendorBillRepository>;
    actionItems = { listOverdueForOrganizations: jest.fn().mockResolvedValue([]) } as unknown as jest.Mocked<ActionItemRepository>;

    service = new CeoDashboardService(
      prisma as unknown as PrismaService,
      addOns,
      financeReports,
      journalEntries,
      kpiResults,
      leaveRequests,
      customerInvoices,
      vendorBills,
      actionItems,
    );
  });

  it('returns empty financial/pendingApprovals(finance)/kpi/outstanding sections when their add-ons are disabled', async () => {
    addOns.isEnabled.mockResolvedValue(false);
    leaveRequests.list.mockResolvedValue([]);
    vendorBills.list.mockResolvedValue([]);

    const result = await service.getSummary('tenant-1', actor);

    expect(result.financeEnabled).toBe(false);
    expect(result.performanceEnabled).toBe(false);
    expect(result.invoicingEnabled).toBe(false);
    expect(result.financial).toEqual([]);
    expect(result.kpiSnapshot).toEqual([]);
    expect(result.pendingApprovals).toEqual([]);
    expect(financeReports.profitAndLoss).not.toHaveBeenCalled();
    expect(kpiResults.getDashboard).not.toHaveBeenCalled();
    expect(customerInvoices.list).not.toHaveBeenCalled();
  });

  it('builds the financial snapshot from profit-and-loss and trial-balance reports, keyed by currency', async () => {
    addOns.isEnabled.mockImplementation(async (_tenantId, addOn) => addOn === AddOnModule.FINANCE);
    financeReports.profitAndLoss.mockResolvedValue({
      organizationId: 'org-1',
      from: '2026-12-01',
      to: '2026-12-15',
      byCurrency: [{ currency: 'GHS', totalRevenue: 1000, totalExpense: 400, netIncome: 600 }],
    });
    financeReports.trialBalance.mockResolvedValue({
      organizationId: 'org-1',
      asOf: '2026-12-15',
      byCurrency: [
        {
          currency: 'GHS',
          accounts: [{ accountCode: '1000', accountName: 'Cash and Bank', debit: 5000, credit: 1200 }],
          totalDebit: 5000,
          totalCredit: 5000,
        },
      ],
    });
    journalEntries.listPending.mockResolvedValue([]);
    leaveRequests.list.mockResolvedValue([]);
    vendorBills.list.mockResolvedValue([]);

    const result = await service.getSummary('tenant-1', actor);

    expect(result.financial).toEqual([
      { organizationId: 'org-1', currency: 'GHS', revenue: 1000, expenses: 400, netProfit: 600, cashBalance: 3800 },
    ]);
  });

  it('combines pending finance journal entries and leave requests, resolving leave requests to their employee and organization', async () => {
    addOns.isEnabled.mockImplementation(async (_tenantId, addOn) => addOn === AddOnModule.FINANCE);
    financeReports.profitAndLoss.mockResolvedValue({ organizationId: 'org-1', from: '', to: '', byCurrency: [] });
    financeReports.trialBalance.mockResolvedValue({ organizationId: 'org-1', asOf: '', byCurrency: [] });
    journalEntries.listPending.mockResolvedValue([
      {
        id: 'je-1',
        organizationId: 'org-1',
        description: 'Office rent',
        createdAt: new Date('2026-12-01T00:00:00.000Z'),
      },
    ] as never);
    leaveRequests.list.mockResolvedValue([
      {
        id: 'leave-1',
        employeeId: 'employee-1',
        startDate: new Date('2026-12-10T00:00:00.000Z'),
        endDate: new Date('2026-12-12T00:00:00.000Z'),
        createdAt: new Date('2026-12-02T00:00:00.000Z'),
      } as never,
    ]);
    prisma.employee.findMany.mockResolvedValue([
      { id: 'employee-1', organizationId: 'org-1', firstName: 'Ama', lastName: 'Owusu' },
    ]);
    vendorBills.list.mockResolvedValue([]);

    const result = await service.getSummary('tenant-1', actor);

    expect(leaveRequests.list).toHaveBeenCalledWith('tenant-1', { status: LeaveRequestStatus.PENDING });
    expect(result.pendingApprovals).toEqual([
      {
        source: 'FINANCE_JOURNAL_ENTRY',
        id: 'je-1',
        organizationId: 'org-1',
        description: 'Office rent',
        createdAt: '2026-12-01T00:00:00.000Z',
        linkPath: '/finance/pending-approvals',
      },
      {
        source: 'LEAVE_REQUEST',
        id: 'leave-1',
        organizationId: 'org-1',
        description: 'Leave request - Ama Owusu (2026-12-10 to 2026-12-12)',
        createdAt: '2026-12-02T00:00:00.000Z',
        linkPath: '/leave/requests',
      },
    ]);
  });

  it('drops a pending leave request whose employee no longer resolves', async () => {
    addOns.isEnabled.mockResolvedValue(false);
    leaveRequests.list.mockResolvedValue([
      { id: 'leave-1', employeeId: 'missing-employee', startDate: new Date(), endDate: new Date(), createdAt: new Date() } as never,
    ]);
    prisma.employee.findMany.mockResolvedValue([]);
    vendorBills.list.mockResolvedValue([]);

    const result = await service.getSummary('tenant-1', actor);

    expect(result.pendingApprovals).toEqual([]);
  });

  it('averages current-week KPI scores per organization, ignoring employees with no score yet', async () => {
    addOns.isEnabled.mockImplementation(async (_tenantId, addOn) => addOn === AddOnModule.PERFORMANCE);
    leaveRequests.list.mockResolvedValue([]);
    vendorBills.list.mockResolvedValue([]);
    kpiResults.getDashboard.mockResolvedValue([
      { employeeId: 'employee-1', employeeName: 'Ama Owusu', currentScore: 80, weeklyScores: [] },
      { employeeId: 'employee-2', employeeName: 'Kwame Asante', currentScore: 60, weeklyScores: [] },
      { employeeId: 'employee-3', employeeName: 'No Score', currentScore: null, weeklyScores: [] },
    ]);
    prisma.employee.findMany.mockResolvedValue([
      { id: 'employee-1', organizationId: 'org-1' },
      { id: 'employee-2', organizationId: 'org-1' },
      { id: 'employee-3', organizationId: 'org-1' },
    ]);

    const result = await service.getSummary('tenant-1', actor);

    expect(kpiResults.getDashboard).toHaveBeenCalledWith('tenant-1', actor, undefined, 1);
    expect(result.kpiSnapshot).toEqual([{ organizationId: 'org-1', averageScore: 70, employeeCount: 3 }]);
  });

  it('sums outstanding receivables (sent/overdue invoices) and payables (approved/partially-paid bills), splitting overdue', async () => {
    addOns.isEnabled.mockImplementation(async (_tenantId, addOn) => addOn === AddOnModule.INVOICING);
    leaveRequests.list.mockResolvedValue([]);
    const now = Date.now();
    const past = new Date(now - 10 * 24 * 60 * 60 * 1000);
    const future = new Date(now + 10 * 24 * 60 * 60 * 1000);
    customerInvoices.list.mockResolvedValue([
      { organizationId: 'org-1', currency: 'GHS', total: 500, status: 'SENT', dueDate: future },
      { organizationId: 'org-1', currency: 'GHS', total: 300, status: 'OVERDUE', dueDate: past },
      { organizationId: 'org-1', currency: 'GHS', total: 999, status: 'PAID', dueDate: past },
      { organizationId: 'org-1', currency: 'GHS', total: 999, status: 'DRAFT', dueDate: past },
    ] as never);
    vendorBills.list.mockResolvedValue([
      { organizationId: 'org-1', currency: 'GHS', total: 200, amountPaid: 0, status: VendorBillStatus.APPROVED, dueDate: future },
      { organizationId: 'org-1', currency: 'GHS', total: 400, amountPaid: 150, status: VendorBillStatus.PARTIALLY_PAID, dueDate: past },
      { organizationId: 'org-1', currency: 'GHS', total: 999, amountPaid: 999, status: VendorBillStatus.PARTIALLY_PAID, dueDate: past },
      { organizationId: 'org-1', currency: 'GHS', total: 999, amountPaid: 0, status: VendorBillStatus.DRAFT, dueDate: past },
    ] as never);

    const result = await service.getSummary('tenant-1', actor);

    expect(result.outstanding).toEqual([
      { organizationId: 'org-1', currency: 'GHS', receivablesTotal: 800, receivablesOverdue: 300, payablesTotal: 450, payablesOverdue: 250 },
    ]);
  });

  it('degrades the financial section to empty instead of throwing when the report call fails', async () => {
    addOns.isEnabled.mockImplementation(async (_tenantId, addOn) => addOn === AddOnModule.FINANCE);
    financeReports.profitAndLoss.mockRejectedValue(new Error('boom'));
    journalEntries.listPending.mockResolvedValue([]);
    leaveRequests.list.mockResolvedValue([]);
    vendorBills.list.mockResolvedValue([]);

    await expect(service.getSummary('tenant-1', actor)).resolves.toMatchObject({ financial: [] });
  });

  it('lists overdue action items across all organizations', async () => {
    addOns.isEnabled.mockResolvedValue(false);
    leaveRequests.list.mockResolvedValue([]);
    vendorBills.list.mockResolvedValue([]);
    actionItems.listOverdueForOrganizations.mockResolvedValue([
      {
        id: 'action-1',
        organizationId: 'org-1',
        title: 'Renew lease',
        dueDate: new Date('2026-11-01T00:00:00.000Z'),
        assignedTo: { id: 'employee-1', firstName: 'Ama', lastName: 'Owusu' },
      } as never,
    ]);

    const result = await service.getSummary('tenant-1', actor);

    expect(actionItems.listOverdueForOrganizations).toHaveBeenCalledWith('tenant-1', ['org-1']);
    expect(result.overdueActionItems).toEqual([
      {
        id: 'action-1',
        organizationId: 'org-1',
        title: 'Renew lease',
        assignedToName: 'Ama Owusu',
        dueDate: '2026-11-01T00:00:00.000Z',
        linkPath: '/action-items?organizationId=org-1',
      },
    ]);
  });

  it('degrades overdueActionItems to empty instead of throwing when the repository call fails', async () => {
    addOns.isEnabled.mockResolvedValue(false);
    leaveRequests.list.mockResolvedValue([]);
    vendorBills.list.mockResolvedValue([]);
    actionItems.listOverdueForOrganizations.mockRejectedValue(new Error('boom'));

    await expect(service.getSummary('tenant-1', actor)).resolves.toMatchObject({ overdueActionItems: [] });
  });
});
