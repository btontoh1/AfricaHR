import { PrismaService } from '@africahr/platform-database';
import { StatutoryRemittanceReportRepository } from './statutory-remittance-report.repository';

function decimal(value: number) {
  return { toNumber: () => value };
}

describe('StatutoryRemittanceReportRepository', () => {
  let repository: StatutoryRemittanceReportRepository;
  let tx: { payslip: { findMany: jest.Mock } };
  let prisma: { withTenantContext: jest.Mock };

  beforeEach(() => {
    tx = { payslip: { findMany: jest.fn() } };
    prisma = { withTenantContext: jest.fn((_tenantId, fn) => fn(tx)) };
    repository = new StatutoryRemittanceReportRepository(prisma as unknown as PrismaService);
  });

  it('converts Decimal payslip fields to plain numbers and combines employee name', async () => {
    tx.payslip.findMany.mockResolvedValue([
      {
        employeeId: 'emp-1',
        countryCode: 'GH',
        currency: 'GHS',
        ssnitEmployee: decimal(150),
        ssnitEmployer: decimal(390),
        payeTax: decimal(200),
        ghanaTier2PensionEmployer: decimal(75),
        employee: { firstName: 'Kwabena', lastName: 'Konadu' },
      },
    ]);

    const result = await repository.listPayslipRemittances('tenant-1', {
      from: new Date('2026-01-01'),
      to: new Date('2026-01-31'),
    });

    expect(result).toEqual([
      {
        employeeId: 'emp-1',
        employeeName: 'Kwabena Konadu',
        countryCode: 'GH',
        currency: 'GHS',
        ssnitEmployee: 150,
        ssnitEmployer: 390,
        payeTax: 200,
        ghanaTier2PensionEmployer: 75,
      },
    ]);
  });

  it('filters by organization and pay-run period', async () => {
    tx.payslip.findMany.mockResolvedValue([]);
    const from = new Date('2026-01-01');
    const to = new Date('2026-01-31');

    await repository.listPayslipRemittances('tenant-1', { organizationId: 'org-1', from, to });

    expect(tx.payslip.findMany).toHaveBeenCalledWith({
      where: {
        tenantId: 'tenant-1',
        deletedAt: null,
        payRun: { organizationId: 'org-1', periodStart: { gte: from }, periodEnd: { lte: to } },
      },
      select: {
        employeeId: true,
        countryCode: true,
        currency: true,
        ssnitEmployee: true,
        ssnitEmployer: true,
        payeTax: true,
        ghanaTier2PensionEmployer: true,
        employee: { select: { firstName: true, lastName: true } },
      },
    });
  });
});
