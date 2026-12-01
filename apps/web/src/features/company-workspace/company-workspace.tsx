'use client';

import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { AlertTriangle, ArrowRight, Banknote, CheckCircle2, FileStack, Gauge, ListTodo, Megaphone, Receipt } from 'lucide-react';
import { useCompanyWorkspace } from './queries';
import { getApiErrorMessage } from '@/lib/api-error';
import { formatCurrency } from '@/lib/format-currency';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TableCard } from '@/components/table-card';
import { EmptyState } from '@/components/empty-state';
import { CardSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';

const PENDING_APPROVAL_LABELS: Record<string, string> = {
  FINANCE_JOURNAL_ENTRY: 'Journal entry',
  LEAVE_REQUEST: 'Leave request',
};

function Section({
  title,
  icon: Icon,
  source,
  disabledMessage,
  children,
}: {
  title: string;
  icon: React.ElementType;
  source: string;
  disabledMessage?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Icon className="size-5 text-muted-foreground" />
          {title}
        </h2>
        <span className="text-xs text-muted-foreground">Source: {source}</span>
      </div>
      {disabledMessage ? <p className="text-sm text-muted-foreground">{disabledMessage}</p> : children}
    </section>
  );
}

function DocumentList({
  icon,
  emptyTitle,
  emptyDescription,
  items,
  viewAllHref,
}: {
  icon: LucideIcon;
  emptyTitle: string;
  emptyDescription: string;
  items: { id: string; title: string; createdAt: string }[];
  viewAllHref: string;
}) {
  if (items.length === 0) {
    return <EmptyState icon={icon} title={emptyTitle} description={emptyDescription} />;
  }
  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div key={item.id} className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
          <p className="font-medium">{item.title}</p>
          <p className="text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleDateString()}</p>
        </div>
      ))}
      <Link href={viewAllHref} className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
        View all <ArrowRight className="size-3.5" />
      </Link>
    </div>
  );
}

export function CompanyWorkspace({ tenantId, organizationId }: { tenantId: string; organizationId: string }) {
  const { data, isLoading, isError, error } = useCompanyWorkspace(tenantId, organizationId);

  if (isLoading) {
    return <CardSkeleton />;
  }

  if (isError || !data) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load this company workspace')} />;
  }

  const periodLabel = `${data.periodFrom.slice(0, 10)} to ${data.periodTo.slice(0, 10)}`;

  return (
    <div className="space-y-8">
      <p className="text-xs text-muted-foreground">
        Generated {new Date(data.generatedAt).toLocaleString()} · current period {periodLabel}
      </p>

      <Section
        title="Financial snapshot"
        icon={Banknote}
        source="Finance"
        disabledMessage={data.financeEnabled ? undefined : 'Enable the Finance add-on to see revenue, expenses, and cash position here.'}
      >
        {data.financial.length === 0 ? (
          <EmptyState icon={Banknote} title="No financial activity yet" description="Figures appear once journal entries are posted." />
        ) : (
          <TableCard>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Revenue (this period)</TableHead>
                  <TableHead>Expenses (this period)</TableHead>
                  <TableHead>Net profit (this period)</TableHead>
                  <TableHead>Cash position (now)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.financial.map((row, index) => (
                  <TableRow key={`${row.currency}-${index}`}>
                    <TableCell>{formatCurrency(row.revenue, row.currency)}</TableCell>
                    <TableCell>{formatCurrency(row.expenses, row.currency)}</TableCell>
                    <TableCell className={row.netProfit < 0 ? 'text-destructive' : undefined}>
                      {formatCurrency(row.netProfit, row.currency)}
                    </TableCell>
                    <TableCell>{formatCurrency(row.cashBalance, row.currency)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableCard>
        )}
      </Section>

      <Section
        title="Targets (KPI achievement)"
        icon={Gauge}
        source="Performance"
        disabledMessage={data.performanceEnabled ? undefined : 'Enable the Performance add-on to see KPI achievement here.'}
      >
        {data.kpi === null ? (
          <EmptyState icon={Gauge} title="No KPI results yet" description="Figures appear once employees submit their weekly results." />
        ) : (
          <Card className="max-w-xs">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-normal text-muted-foreground">Average achievement</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold tracking-tight">
                {data.kpi.averageScore == null ? '—' : `${data.kpi.averageScore.toFixed(0)}%`}
              </p>
              <p className="text-xs text-muted-foreground">
                {data.kpi.employeeCount} employee{data.kpi.employeeCount === 1 ? '' : 's'}
              </p>
            </CardContent>
          </Card>
        )}
      </Section>

      <Section title="Decisions awaiting approval" icon={CheckCircle2} source="Finance + Leave">
        {data.pendingApprovals.length === 0 ? (
          <EmptyState icon={CheckCircle2} title="Nothing waiting" description="Pending journal entries and leave requests will show up here." />
        ) : (
          <div className="space-y-2">
            {data.pendingApprovals.map((approval) => (
              <Link
                key={`${approval.source}-${approval.id}`}
                href={approval.linkPath}
                className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm transition-colors hover:bg-muted/50"
              >
                <div className="flex items-center gap-3">
                  <Badge variant="outline">{PENDING_APPROVAL_LABELS[approval.source] ?? approval.source}</Badge>
                  <p className="font-medium">{approval.description}</p>
                </div>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            ))}
          </div>
        )}
      </Section>

      <Section title="Outstanding commitments" icon={Receipt} source="Invoicing + Accounts Payable">
        {data.outstanding.length === 0 ? (
          <EmptyState icon={Receipt} title="Nothing outstanding" description="Unpaid customer invoices and vendor bills will show up here." />
        ) : (
          <TableCard>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Receivables (unpaid)</TableHead>
                  <TableHead>Receivables overdue</TableHead>
                  <TableHead>Payables (unpaid)</TableHead>
                  <TableHead>Payables overdue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.outstanding.map((row, index) => (
                  <TableRow key={`${row.currency}-${index}`}>
                    <TableCell>{data.invoicingEnabled ? formatCurrency(row.receivablesTotal, row.currency) : '—'}</TableCell>
                    <TableCell className={row.receivablesOverdue > 0 ? 'text-destructive' : undefined}>
                      {data.invoicingEnabled ? (
                        <span className="inline-flex items-center gap-1">
                          {row.receivablesOverdue > 0 && <AlertTriangle className="size-3.5" />}
                          {formatCurrency(row.receivablesOverdue, row.currency)}
                        </span>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell>{formatCurrency(row.payablesTotal, row.currency)}</TableCell>
                    <TableCell className={row.payablesOverdue > 0 ? 'text-destructive' : undefined}>
                      <span className="inline-flex items-center gap-1">
                        {row.payablesOverdue > 0 && <AlertTriangle className="size-3.5" />}
                        {formatCurrency(row.payablesOverdue, row.currency)}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableCard>
        )}
        {!data.invoicingEnabled && (
          <p className="text-xs text-muted-foreground">Enable the Invoicing add-on to see receivables here.</p>
        )}
      </Section>

      <Section title="Overdue action items" icon={ListTodo} source="Action Register">
        {data.overdueActionItems.length === 0 ? (
          <EmptyState icon={ListTodo} title="Nothing overdue" description="Open action items past their due date will show up here." />
        ) : (
          <div className="space-y-2">
            {data.overdueActionItems.map((item) => (
              <Link
                key={item.id}
                href={item.linkPath}
                className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm transition-colors hover:bg-muted/50"
              >
                <div>
                  <p className="font-medium">{item.title}</p>
                  <p className="text-xs text-muted-foreground">
                    Assigned to {item.assignedToName} · due {new Date(item.dueDate).toLocaleDateString()}
                  </p>
                </div>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            ))}
          </div>
        )}
      </Section>

      <div className="grid gap-6 sm:grid-cols-2">
        <Section title="Policies" icon={FileStack} source="Intranet">
          <DocumentList
            icon={FileStack}
            emptyTitle="No policies yet"
            emptyDescription="Group-wide and company-specific policies appear here."
            items={data.policies}
            viewAllHref="/intranet/my-policies"
          />
        </Section>

        <Section title="Announcements" icon={Megaphone} source="Intranet">
          <DocumentList
            icon={Megaphone}
            emptyTitle="No announcements yet"
            emptyDescription="Group-wide and company-specific announcements appear here."
            items={data.announcements}
            viewAllHref="/intranet/my-announcements"
          />
        </Section>
      </div>
    </div>
  );
}
