import { summarizeStatutoryRemittance } from './statutory-remittance-summary';

describe('summarizeStatutoryRemittance', () => {
  it('returns an empty array for an empty list', () => {
    expect(summarizeStatutoryRemittance([])).toEqual([]);
  });

  it('sums SSNIT (employee + employer) and PAYE tax within a single country', () => {
    const result = summarizeStatutoryRemittance([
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
      {
        employeeId: 'emp-2',
        employeeName: 'Ama Serwaa',
        countryCode: 'GH',
        currency: 'GHS',
        ssnitEmployee: 250,
        ssnitEmployer: 650,
        payeTax: 400,
        ghanaTier2PensionEmployer: 0,
      },
    ]);

    expect(result).toEqual([
      {
        countryCode: 'GH',
        currency: 'GHS',
        payslipCount: 2,
        totalSsnitEmployee: 400,
        totalSsnitEmployer: 1040,
        totalSsnit: 1440,
        totalPayeTax: 600,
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
          {
            employeeId: 'emp-2',
            employeeName: 'Ama Serwaa',
            ssnitEmployee: 250,
            ssnitEmployer: 650,
            ssnitTotal: 900,
            payeTax: 400,
            ghanaTier2PensionEmployer: 0,
          },
        ],
      },
    ]);
  });

  it('keeps different countries in separate totals instead of blending them together', () => {
    const result = summarizeStatutoryRemittance([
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
      {
        employeeId: 'emp-2',
        employeeName: 'Chidi Okafor',
        countryCode: 'NG',
        currency: 'NGN',
        ssnitEmployee: 1000,
        ssnitEmployer: 1000,
        payeTax: 5000,
        ghanaTier2PensionEmployer: 0,
      },
    ]);

    expect(result.map((r) => r.countryCode)).toEqual(['GH', 'NG']);
  });

  it('orders country groups alphabetically regardless of input order', () => {
    const result = summarizeStatutoryRemittance([
      {
        employeeId: 'emp-1',
        employeeName: 'A',
        countryCode: 'NG',
        currency: 'NGN',
        ssnitEmployee: 1,
        ssnitEmployer: 1,
        payeTax: 1,
        ghanaTier2PensionEmployer: 0,
      },
      {
        employeeId: 'emp-2',
        employeeName: 'B',
        countryCode: 'GH',
        currency: 'GHS',
        ssnitEmployee: 1,
        ssnitEmployer: 1,
        payeTax: 1,
        ghanaTier2PensionEmployer: 0,
      },
    ]);

    expect(result.map((r) => r.countryCode)).toEqual(['GH', 'NG']);
  });

  it("tracks Ghana's Tier 2 pension employer contribution separately from SSNIT", () => {
    const result = summarizeStatutoryRemittance([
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

    expect(result[0].totalGhanaTier2PensionEmployer).toBe(75);
    expect(result[0].totalSsnit).toBe(540);
  });
});
