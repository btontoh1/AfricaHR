'use client';

import Link from 'next/link';
import {
  Users,
  Wallet,
  Clock,
  Briefcase,
  CalendarDays,
  Target,
  FileText,
  Bell,
  ArrowRight,
} from 'lucide-react';
import { useSession } from '../session-provider';
import {
  useHeadcountReport,
  usePayrollCostReport,
  useAttendanceReport,
  useRecruitmentPipelineReport,
} from '@/features/reporting/queries';
import { getDefaultDateRange } from '@/features/reporting/date-range';
import { StatCard } from '@/features/reporting/stat-card';
import { PendingLeaveRequestsCard } from '@/features/leave/pending-leave-requests-card';
import { TeamPendingLeaveRequestsCard } from '@/features/leave/team-pending-leave-requests-card';
import { PlatformAdminOverview } from '@/features/platform-tenants/platform-admin-overview';
import { useMyTenant } from '@/features/settings/queries';
import { CardSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { getApiErrorMessage } from '@/lib/api-error';
import { formatCurrency } from '@/lib/format-currency';
import { Card, CardContent } from '@/components/ui/card';

const BASE_QUICK_LINKS = [
  { label: 'Leave', href: '/leave', icon: CalendarDays },
  { label: 'Attendance', href: '/attendance', icon: Clock },
  { label: 'Notifications', href: '/notifications', icon: Bell },
];

// My Goals/My Reviews are performance-feature routes, gated the same as
// nav-config.ts's Performance group - a tenant with the add-on off would
// otherwise get a quick-link straight into a 403.
const PERFORMANCE_QUICK_LINKS = [
  { label: 'My Goals', href: '/performance/goals', icon: Target },
  { label: 'My Reviews', href: '/performance/reviews', icon: FileText },
];

function Greeting({ email }: { email: string }) {
  const name = email.split('@')[0];
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight capitalize">Welcome back, {name}</h1>
      <p className="mt-1 text-sm text-muted-foreground">Here&apos;s what&apos;s happening across your workspace.</p>
    </div>
  );
}

function QuickLinks({ hasPerformanceAddOn }: { hasPerformanceAddOn: boolean }) {
  const quickLinks = hasPerformanceAddOn
    ? [...BASE_QUICK_LINKS, ...PERFORMANCE_QUICK_LINKS]
    : BASE_QUICK_LINKS;

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
      {quickLinks.map(({ label, href, icon: Icon }) => (
        <Link key={href} href={href}>
          <Card className="transition-shadow hover:shadow-soft-lg">
            <CardContent className="flex flex-col items-center gap-2 py-4 text-center">
              <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Icon className="size-5" />
              </span>
              <span className="text-sm font-medium">{label}</span>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}

// Payroll costs are grouped by currency, never blended into one number
// (see summarizePayrollCosts in reporting-domain) - a tenant with a single
// currency shows it directly; one with several shows each rather than a
// financially meaningless sum.
function formatNetPay(byCurrency: { currency: string; totalNetPay: number }[] | undefined): string {
  if (!byCurrency || byCurrency.length === 0) {
    return '—';
  }
  return byCurrency.map((entry) => formatCurrency(entry.totalNetPay, entry.currency)).join(' + ');
}

function AdminOverview({ tenantId }: { tenantId: string }) {
  const { from, to } = getDefaultDateRange();
  const headcount = useHeadcountReport(tenantId);
  const payrollCost = usePayrollCostReport(tenantId, { from, to });
  const attendance = useAttendanceReport(tenantId, { from, to });
  const recruitment = useRecruitmentPipelineReport(tenantId);

  const queries = [headcount, payrollCost, attendance, recruitment];
  const isLoading = queries.some((q) => q.isLoading);
  const firstError = queries.find((q) => q.isError);

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (firstError) {
    return <ErrorState message={getApiErrorMessage(firstError.error, 'Failed to load dashboard data')} />;
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active employees" value={headcount.data?.activeCount ?? '—'} icon={Users} />
        <StatCard label="Net pay (30d)" value={formatNetPay(payrollCost.data)} icon={Wallet} />
        <StatCard
          label="Hours worked (30d)"
          value={attendance.data ? attendance.data.totalHoursWorked.toLocaleString() : '—'}
          icon={Clock}
        />
        <StatCard label="Open requisitions" value={recruitment.data?.openRequisitions ?? '—'} icon={Briefcase} />
      </div>
      <div className="flex flex-wrap gap-4 text-sm">
        <Link href="/reports/headcount" className="inline-flex items-center gap-1 text-primary hover:underline">
          View all reports <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const session = useSession();
  const isTenantMember = Boolean(session.tenantId);
  const { data: tenant } = useMyTenant({ enabled: isTenantMember });
  const hasPerformanceAddOn = Boolean(tenant?.enabledAddOns.includes('PERFORMANCE'));
  // Excludes ORG_ADMIN - AdminOverview shows tenant-wide numbers, which
  // would be misleading for a role scoped to a single organization (see
  // nav-config.ts's hasAdminAccess for the same exclusion). Excludes
  // ACCOUNTANT and FINANCE_MANAGER too - neither holds REPORTING_READ (see
  // system-role.ts), so these report queries would just 403.
  const hasAdminAccess =
    isTenantMember &&
    session.role !== 'EMPLOYEE' &&
    session.role !== 'ORG_ADMIN' &&
    session.role !== 'ACCOUNTANT' &&
    session.role !== 'FINANCE_MANAGER';
  // Same gate as the leave-approval queue itself (nav-config.ts's
  // hasLeaveAdminAccess) — PAYROLL_MANAGER has hasAdminAccess but can't act
  // on leave requests, so it shouldn't see a card pointing at a page it
  // can't use.
  const hasLeaveAdminAccess =
    isTenantMember && (session.role === 'TENANT_ADMIN' || session.role === 'HR_MANAGER');

  return (
    <div className="space-y-8">
      <Greeting email={session.email} />
      {session.role === 'PLATFORM_ADMIN' && <PlatformAdminOverview />}
      {hasLeaveAdminAccess && session.tenantId && (
        <PendingLeaveRequestsCard tenantId={session.tenantId} />
      )}
      {/* Direct-manager tier — visible to anyone with direct reports,
          regardless of role; renders nothing if there are none. */}
      {isTenantMember && session.tenantId && (
        <TeamPendingLeaveRequestsCard tenantId={session.tenantId} />
      )}
      {hasAdminAccess && session.tenantId && <AdminOverview tenantId={session.tenantId} />}
      {/* Every quick link below is a self-service page gated on tenant
          membership - a PLATFORM_ADMIN (no tenant) has nothing to self-serve
          here, same as it had nothing on the pre-redesign placeholder.
          ACCOUNTANT and FINANCE_MANAGER are excluded too - neither typically
          has an Employee record (see nav-config.ts's isEmployeeSelfService),
          so none of these apply. */}
      {isTenantMember && session.role !== 'ACCOUNTANT' && session.role !== 'FINANCE_MANAGER' && (
        <div>
          <h2 className="mb-3 text-sm font-semibold text-muted-foreground">Quick links</h2>
          <QuickLinks hasPerformanceAddOn={hasPerformanceAddOn} />
        </div>
      )}
    </div>
  );
}
