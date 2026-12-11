'use client';

import { Printer } from 'lucide-react';
import { useEmployee } from './queries';
import { useOrganization, useOrganizationUnits } from '@/features/organizations/queries';
import { DeleteEmployeeDialog } from './delete-employee-dialog';
import { EmploymentStatusBadge } from './employment-status-badge';
import { StatusChangeControl } from './status-change-control';
import { UpdateEmployeeForm } from './update-employee-form';
import { AdjustLeaveBalanceControl } from '@/features/leave/adjust-leave-balance-control';
import { SetKioskPinControl } from '@/features/attendance/set-kiosk-pin-control';
import { KpiScorecardAssignmentDialog } from '@/features/kpi-scorecards/kpi-scorecard-assignment-dialog';
import { useKpiScorecardAssignments } from '@/features/kpi-scorecards/queries';
import { useSession } from '@/app/(app)/session-provider';
import { useMyTenant } from '@/features/settings/queries';
import { getApiErrorMessage } from '@/lib/api-error';
import { formatCurrency } from '@/lib/format-currency';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CardSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-sm">{value ?? '—'}</div>
    </div>
  );
}

function KpiScorecardAssignmentsSummary({ tenantId, employeeId }: { tenantId: string; employeeId: string }) {
  const { data: assignments, isLoading } = useKpiScorecardAssignments(tenantId, employeeId);

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  }

  if (!assignments || assignments.length === 0) {
    return <p className="text-sm text-muted-foreground">No scorecards assigned yet.</p>;
  }

  return (
    <ul className="space-y-1 text-sm">
      {assignments.map((assignment) => (
        <li key={assignment.id} className="flex justify-between">
          <span>{assignment.templateName}</span>
          <span className="text-muted-foreground">{assignment.weight}%</span>
        </li>
      ))}
    </ul>
  );
}

export function EmployeeDetail({ tenantId, employeeId }: { tenantId: string; employeeId: string }) {
  const session = useSession();
  // Mirrors hasLeaveAdminAccess in nav-config.ts - PAYROLL_MANAGER can
  // reach this page (hasAdminAccess) but doesn't hold LEAVE_MANAGE, so it
  // shouldn't see an action that would just 403 at the API.
  const hasLeaveAdminAccess = session.role === 'TENANT_ADMIN' || session.role === 'HR_MANAGER';
  // Mirrors ATTENDANCE_MANAGE in system-role.ts - same role set as
  // hasLeaveAdminAccess today, kept separate since the two permissions
  // could diverge later.
  const hasAttendanceManageAccess = session.role === 'TENANT_ADMIN' || session.role === 'HR_MANAGER';
  // Mirrors EMPLOYEE_MANAGE in system-role.ts (PLATFORM_ADMIN doesn't reach
  // this tenant-scoped page through normal navigation). ORG_ADMIN also
  // holds EMPLOYEE_MANAGE - the backend additionally scopes it to their own
  // organization, so it's safe to show this to them for any employee they
  // can actually load in the first place.
  const hasEmployeeManageAccess =
    session.role === 'TENANT_ADMIN' || session.role === 'HR_MANAGER' || session.role === 'ORG_ADMIN';
  // Mirrors KPI_SCORECARD_MANAGE in system-role.ts - UNIT_ADMIN holds the
  // permission but is blocked at the service layer, so it's excluded here too.
  // Also requires the PERFORMANCE add-on (the backend already enforces this
  // via @RequireAddOn on KpiScorecardAssignmentController - this just keeps
  // the card from showing, and then 403ing, for a tenant without it), and
  // excludes tenants with LOW_TECH_WORKFORCE enabled, where KPI
  // self-tracking doesn't suit the workforce.
  const { data: tenant } = useMyTenant({ enabled: Boolean(session.tenantId) });
  const hasPerformanceAdminAccess =
    (session.role === 'TENANT_ADMIN' || session.role === 'HR_MANAGER') &&
    Boolean(tenant?.enabledAddOns.includes('PERFORMANCE')) &&
    !tenant?.enabledAddOns.includes('LOW_TECH_WORKFORCE');
  const { data: employee, isLoading, isError, error } = useEmployee(tenantId, employeeId);
  // Employee only carries organizationId/organizationUnitId/managerId -
  // resolve them to display names here rather than showing raw UUIDs in the
  // Details card.
  const { data: organization } = useOrganization(tenantId, employee?.organizationId ?? '');
  const { data: organizationUnits } = useOrganizationUnits(tenantId, employee?.organizationId ?? '');
  const organizationUnit = organizationUnits?.find((unit) => unit.id === employee?.organizationUnitId);
  const { data: manager } = useEmployee(tenantId, employee?.managerId ?? '');

  if (isLoading) {
    return <CardSkeleton />;
  }

  if (isError || !employee) {
    return <ErrorState message={getApiErrorMessage(error, 'Failed to load employee')} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${employee.firstName} ${employee.lastName}`}
        description={`${employee.employeeNumber} · ${employee.jobTitle}`}
        action={
          <div className="flex items-center gap-3">
            <EmploymentStatusBadge status={employee.employmentStatus} />
            <Button variant="outline" onClick={() => window.print()} className="print:hidden">
              <Printer className="size-4" />
              Print / Save as PDF
            </Button>
          </div>
        }
        backHref="/employees"
      />

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <Field label="Organization" value={organization?.legalName} />
          <Field label="Organization unit" value={organizationUnit?.name} />
          <Field
            label="Manager"
            value={manager ? `${manager.firstName} ${manager.lastName}` : undefined}
          />
          <Field label="Employment type" value={employee.employmentType} />
          <Field label="Hire date" value={employee.hireDate?.slice(0, 10)} />
          <Field label="Country" value={employee.countryCode} />
          {employee.compensationType === 'HOURLY' ? (
            <Field
              label="Hourly rate"
              value={employee.hourlyRate ? `${formatCurrency(employee.hourlyRate, employee.currency)}/hr` : undefined}
            />
          ) : (
            <Field label="Base salary" value={formatCurrency(employee.baseSalary, employee.currency)} />
          )}
          <Field label="Pay frequency" value={employee.payFrequency} />
          <Field label="Currency" value={employee.currency} />
          <Field
            label="Annual rent paid"
            value={formatCurrency(employee.annualRentPaid, employee.currency)}
          />
          <Field label="Phone" value={employee.phone} />
          <Field
            label="Payslip delivery"
            value={
              [employee.payslipSmsEnabled && 'SMS', employee.payslipWhatsappEnabled && 'WhatsApp']
                .filter(Boolean)
                .join(', ') || undefined
            }
          />
          <Field label="Personal email" value={employee.personalEmail} />
          <Field label="Nationality" value={employee.nationality} />
          <Field label="Date of birth" value={employee.dateOfBirth?.slice(0, 10)} />
          <Field label="Gender" value={employee.gender} />
        </CardContent>
      </Card>

      <Card className="print:hidden">
        <CardHeader>
          <CardTitle>Change status</CardTitle>
        </CardHeader>
        <CardContent>
          <StatusChangeControl tenantId={tenantId} employee={employee} />
        </CardContent>
      </Card>

      {hasLeaveAdminAccess && (
        <Card className="print:hidden">
          <CardHeader>
            <CardTitle>Leave balance</CardTitle>
          </CardHeader>
          <CardContent>
            <AdjustLeaveBalanceControl tenantId={tenantId} employeeId={employee.id} />
          </CardContent>
        </Card>
      )}

      {hasAttendanceManageAccess && (
        <Card className="print:hidden">
          <CardHeader>
            <CardTitle>Kiosk clock-in PIN</CardTitle>
          </CardHeader>
          <CardContent>
            <SetKioskPinControl tenantId={tenantId} employeeId={employee.id} />
          </CardContent>
        </Card>
      )}

      {hasPerformanceAdminAccess && (
        <Card className="print:hidden">
          <CardHeader>
            <CardTitle>KPI scorecards</CardTitle>
          </CardHeader>
          <CardContent>
            <KpiScorecardAssignmentsSummary tenantId={tenantId} employeeId={employee.id} />
            <div className="mt-3">
              <KpiScorecardAssignmentDialog
                tenantId={tenantId}
                employeeId={employee.id}
                organizationId={employee.organizationId}
              />
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="print:hidden">
        <CardHeader>
          <CardTitle>Edit</CardTitle>
        </CardHeader>
        <CardContent>
          <UpdateEmployeeForm tenantId={tenantId} employee={employee} />
        </CardContent>
      </Card>

      {hasEmployeeManageAccess && (
        <Card className="border-destructive/50 print:hidden">
          <CardHeader>
            <CardTitle>Danger zone</CardTitle>
          </CardHeader>
          <CardContent>
            <DeleteEmployeeDialog tenantId={tenantId} employee={employee} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
