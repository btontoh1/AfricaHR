'use client';

import { useState } from 'react';
import { Landmark } from 'lucide-react';
import { useStatutoryRemittanceReport } from './queries';
import { getDefaultDateRange } from './date-range';
import { OrganizationFilter, ALL_ORGANIZATIONS } from './organization-filter';
import { StatCard } from './stat-card';
import { ReportViewTabs, type ReportView } from './report-view-tabs';
import { ReportBarChart } from './report-bar-chart';
import { CHART_COLORS } from './chart-colors';
import { getApiErrorMessage } from '@/lib/api-error';
import { formatCurrency } from '@/lib/format-currency';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CardSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { EmptyState } from '@/components/empty-state';
import { TableCard } from '@/components/table-card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export function StatutoryRemittanceReport({ tenantId }: { tenantId: string }) {
  const [organizationId, setOrganizationId] = useState(ALL_ORGANIZATIONS);
  const [{ from, to }, setRange] = useState(getDefaultDateRange());
  const [view, setView] = useState<ReportView>('table');

  const { data: report, isLoading, isError, error } = useStatutoryRemittanceReport(tenantId, {
    organizationId: organizationId === ALL_ORGANIZATIONS ? undefined : organizationId,
    from,
    to,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <OrganizationFilter tenantId={tenantId} value={organizationId} onChange={setOrganizationId} />
        <div>
          <Label htmlFor="statutory-remittance-from">From</Label>
          <Input
            id="statutory-remittance-from"
            type="date"
            value={from}
            onChange={(e) => setRange((prev) => ({ ...prev, from: e.target.value }))}
          />
        </div>
        <div>
          <Label htmlFor="statutory-remittance-to">To</Label>
          <Input
            id="statutory-remittance-to"
            type="date"
            value={to}
            onChange={(e) => setRange((prev) => ({ ...prev, to: e.target.value }))}
          />
        </div>
      </div>

      {isLoading && <CardSkeleton />}

      {isError && (
        <ErrorState message={getApiErrorMessage(error, 'Failed to load the statutory remittance report')} />
      )}

      {report && report.length === 0 && (
        <EmptyState
          icon={Landmark}
          title="No statutory deductions for this filter"
          description="Run a pay run within this date range to see what's owed to SSNIT and the tax authority."
        />
      )}

      {report && report.length > 0 && (
        <div className="space-y-8">
          {/*
            One card group per country, never blended into a single total -
            each country's institutions and currency are distinct (SSNIT is
            Ghana-specific, for instance), so summing figures across
            countries together would be financially meaningless as well as
            pointing at the wrong recipient. See summarizeStatutoryRemittance
            in reporting-domain.
          */}
          {report.map((byCountry) => (
            <div key={`${byCountry.countryCode}-${byCountry.currency}`} className="space-y-3">
              <h3 className="text-sm font-medium text-muted-foreground">
                {byCountry.countryCode} &middot; {byCountry.currency} &middot; {byCountry.payslipCount} payslip
                {byCountry.payslipCount === 1 ? '' : 's'}
              </h3>
              <ReportViewTabs
                view={view}
                onViewChange={setView}
                table={
                  <div className="grid gap-4 sm:grid-cols-3">
                    <StatCard
                      label="Due to SSNIT"
                      value={formatCurrency(byCountry.totalSsnit, byCountry.currency)}
                    />
                    <StatCard
                      label="Due to the tax authority (PAYE)"
                      value={formatCurrency(byCountry.totalPayeTax, byCountry.currency)}
                    />
                    {byCountry.totalGhanaTier2PensionEmployer > 0 && (
                      <StatCard
                        label="Due to Tier 2 pension trustee"
                        value={formatCurrency(byCountry.totalGhanaTier2PensionEmployer, byCountry.currency)}
                      />
                    )}
                  </div>
                }
                chart={
                  <ReportBarChart
                    data={[
                      { name: 'SSNIT', value: Number(byCountry.totalSsnit) },
                      { name: 'PAYE tax', value: Number(byCountry.totalPayeTax) },
                      ...(byCountry.totalGhanaTier2PensionEmployer > 0
                        ? [{ name: 'Tier 2 pension', value: Number(byCountry.totalGhanaTier2PensionEmployer) }]
                        : []),
                    ]}
                    categoryKey="name"
                    series={[{ key: 'value', label: byCountry.currency, color: CHART_COLORS[0] }]}
                    valueFormatter={(value) => formatCurrency(value, byCountry.currency)}
                  />
                }
              />

              <TableCard>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead className="text-right">SSNIT (employee)</TableHead>
                      <TableHead className="text-right">SSNIT (employer)</TableHead>
                      <TableHead className="text-right">SSNIT total</TableHead>
                      <TableHead className="text-right">PAYE tax</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {byCountry.lines.map((line) => (
                      <TableRow key={line.employeeId}>
                        <TableCell>{line.employeeName}</TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(line.ssnitEmployee, byCountry.currency)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(line.ssnitEmployer, byCountry.currency)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(line.ssnitTotal, byCountry.currency)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(line.payeTax, byCountry.currency)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableCard>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
