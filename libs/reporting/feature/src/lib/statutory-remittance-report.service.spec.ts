import { BadRequestException } from '@nestjs/common';
import { StatutoryRemittanceReportRepository } from '@africahr/reporting-data-access';
import { StatutoryRemittanceReportService } from './statutory-remittance-report.service';

describe('StatutoryRemittanceReportService', () => {
  let service: StatutoryRemittanceReportService;
  let statutoryRemittance: jest.Mocked<StatutoryRemittanceReportRepository>;

  beforeEach(() => {
    statutoryRemittance = {
      listPayslipRemittances: jest.fn().mockResolvedValue([
        {
          employeeId: 'emp-1',
          employeeName: 'Kwabena Konadu',
          countryCode: 'GH',
          currency: 'GHS',
          ssnitEmployee: 150,
          ssnitEmployer: 390,
          payeTax: 200,
          ghanaTier2PensionEmployer: 0,
        },
      ]),
    } as unknown as jest.Mocked<StatutoryRemittanceReportRepository>;

    service = new StatutoryRemittanceReportService(statutoryRemittance);
  });

  it('rejects when from/to are missing', async () => {
    await expect(service.generate('tenant-1', {})).rejects.toThrow(BadRequestException);
    expect(statutoryRemittance.listPayslipRemittances).not.toHaveBeenCalled();
  });

  it('summarizes statutory remittance for the given period', async () => {
    const result = await service.generate('tenant-1', { from: '2026-01-01', to: '2026-01-31' });

    expect(result).toEqual([
      {
        countryCode: 'GH',
        currency: 'GHS',
        payslipCount: 1,
        totalSsnitEmployee: 150,
        totalSsnitEmployer: 390,
        totalSsnit: 540,
        totalPayeTax: 200,
        totalGhanaTier2PensionEmployer: 0,
        lines: [
          {
            employeeId: 'emp-1',
            employeeName: 'Kwabena Konadu',
            ssnitEmployee: 150,
            ssnitEmployer: 390,
            ssnitTotal: 540,
            payeTax: 200,
            ghanaTier2PensionEmployer: 0,
          },
        ],
      },
    ]);
    expect(statutoryRemittance.listPayslipRemittances).toHaveBeenCalledWith('tenant-1', {
      organizationId: undefined,
      from: new Date('2026-01-01'),
      to: new Date('2026-01-31'),
    });
  });
});
