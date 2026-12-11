export interface PayslipRemittanceEntry {
  employeeId: string;
  employeeName: string;
  countryCode: string;
  currency: string;
  ssnitEmployee: number;
  ssnitEmployer: number;
  payeTax: number;
  /** Ghana only, else 0 - a separate institution (private pension trustee), not SSNIT itself. See StatutoryRate's own doc comment for why this is a v1 scope cut (no per-trustee routing). */
  ghanaTier2PensionEmployer: number;
}

export interface StatutoryRemittanceLine {
  employeeId: string;
  employeeName: string;
  ssnitEmployee: number;
  ssnitEmployer: number;
  ssnitTotal: number;
  payeTax: number;
  ghanaTier2PensionEmployer: number;
}

export interface StatutoryRemittanceByCountry {
  countryCode: string;
  currency: string;
  payslipCount: number;
  /** What's due to SSNIT (or that country's equivalent pension/social-security body) - the employee and employer shares combined, since both are remitted together as one payment. */
  totalSsnitEmployee: number;
  totalSsnitEmployer: number;
  totalSsnit: number;
  /** What's due to the tax authority (Ghana Revenue Authority, etc.) for this period. */
  totalPayeTax: number;
  /** Ghana only, else 0 - due to the Tier 2 pension trustee, a separate institution from SSNIT. Zero (and safe to ignore) for every other country. */
  totalGhanaTier2PensionEmployer: number;
  /** One row per employee, for an auditable breakdown under the totals above. */
  lines: StatutoryRemittanceLine[];
}

/**
 * Grouped by country (and its currency) rather than blended into one total -
 * each country's institutions and currency are distinct, so summing e.g.
 * Ghana and Kenya figures together would be financially meaningless as
 * well as pointing at the wrong recipient. Countries present are returned
 * in alphabetical order by country code; a period with no payslips
 * returns an empty array rather than a zeroed single summary, since
 * there's no country/currency to attach zero totals to. Same convention
 * as summarizePayrollCosts.
 */
export function summarizeStatutoryRemittance(
  entries: PayslipRemittanceEntry[],
): StatutoryRemittanceByCountry[] {
  const byCountry = new Map<string, StatutoryRemittanceByCountry>();

  for (const entry of entries) {
    const key = `${entry.countryCode}:${entry.currency}`;
    const summary = byCountry.get(key) ?? {
      countryCode: entry.countryCode,
      currency: entry.currency,
      payslipCount: 0,
      totalSsnitEmployee: 0,
      totalSsnitEmployer: 0,
      totalSsnit: 0,
      totalPayeTax: 0,
      totalGhanaTier2PensionEmployer: 0,
      lines: [],
    };

    summary.payslipCount += 1;
    summary.totalSsnitEmployee += entry.ssnitEmployee;
    summary.totalSsnitEmployer += entry.ssnitEmployer;
    summary.totalSsnit += entry.ssnitEmployee + entry.ssnitEmployer;
    summary.totalPayeTax += entry.payeTax;
    summary.totalGhanaTier2PensionEmployer += entry.ghanaTier2PensionEmployer;
    summary.lines.push({
      employeeId: entry.employeeId,
      employeeName: entry.employeeName,
      ssnitEmployee: entry.ssnitEmployee,
      ssnitEmployer: entry.ssnitEmployer,
      ssnitTotal: entry.ssnitEmployee + entry.ssnitEmployer,
      payeTax: entry.payeTax,
      ghanaTier2PensionEmployer: entry.ghanaTier2PensionEmployer,
    });

    byCountry.set(key, summary);
  }

  return Array.from(byCountry.values()).sort((a, b) => a.countryCode.localeCompare(b.countryCode));
}
