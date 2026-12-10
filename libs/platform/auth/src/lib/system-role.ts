// Plain string-union (not a TS `enum`), same reasoning as
// @africahr/tenancy-domain's TenantStatus: stays structurally interchangeable
// with Prisma's generated SystemRole type without casts at the boundary.
export const SystemRole = {
  PLATFORM_ADMIN: 'PLATFORM_ADMIN',
  TENANT_ADMIN: 'TENANT_ADMIN',
  HR_MANAGER: 'HR_MANAGER',
  PAYROLL_MANAGER: 'PAYROLL_MANAGER',
  // Narrower than PAYROLL_MANAGER - holds Permission.PAYROLL_PREPARE but not
  // PAYROLL_MANAGE, so it can prepare a pay run but not approve/pay it. See
  // that permission's own comment for the separation-of-duties reasoning.
  PAYROLL_OFFICER: 'PAYROLL_OFFICER',
  // Scoped to exactly one Organization within the tenant (User.organizationId)
  // - see assertOrganizationScope. Every other role here is tenant-wide.
  ORG_ADMIN: 'ORG_ADMIN',
  // Scoped to exactly one OrganizationUnit within the tenant
  // (User.organizationUnitId) - narrower than ORG_ADMIN above. See
  // assertOrganizationUnitScope. Holds no permissions yet (see
  // ROLE_PERMISSIONS below) - added ahead of the feature that will use it.
  UNIT_ADMIN: 'UNIT_ADMIN',
  EMPLOYEE: 'EMPLOYEE',
  // Read-only, Finance-only - an external bookkeeper/accountant a tenant
  // invites without giving them any other tenant-admin capability. No
  // Employee record is expected or required (see UserService.create - a
  // User never needs one). Tenant-wide like TENANT_ADMIN's own finance
  // access (assertOrganizationScope only restricts ORG_ADMIN).
  ACCOUNTANT: 'ACCOUNTANT',
  // Write access to Finance/AP/Invoicing, tenant-wide - for someone who
  // actively manages the books (journal entries, bills, invoices) across
  // every organization in the tenant, not just one (unlike ORG_ADMIN) and
  // not just read-only (unlike ACCOUNTANT above). No Employee record
  // expected or required, same reasoning as ACCOUNTANT.
  FINANCE_MANAGER: 'FINANCE_MANAGER',
  // A shared physical clock-in device (one tablet/PC at a work site), not
  // a person - holds only Permission.ATTENDANCE_KIOSK_CLOCK, nothing else,
  // so a compromised or physically exposed shared device has minimal
  // blast radius. Tenant-wide like ACCOUNTANT; no Employee record expected
  // or required either.
  KIOSK: 'KIOSK',
} as const;

export type SystemRole = (typeof SystemRole)[keyof typeof SystemRole];

// Fixed, code-defined catalog. Tenants pick from the roles above; they
// cannot invent new permissions or roles (see project memory for why this
// was chosen over dynamic per-tenant RBAC — a deliberate v1 scope cut).
export const Permission = {
  PLATFORM_TENANT_MANAGE: 'platform:tenant:manage',
  // Deliberately its own permission, not folded into PLATFORM_TENANT_MANAGE
  // above - "who can edit a tenant's settings" and "who can sign in as one
  // of its users" are different enough questions (for a security review,
  // an auditor, and the service agreement) to want a separately nameable
  // grant, even though today only PLATFORM_ADMIN holds either one.
  PLATFORM_USER_IMPERSONATE: 'platform:user:impersonate',
  // Managing other PLATFORM_ADMIN accounts themselves (tenantId: null) -
  // distinct from USER_MANAGE, which is tenant-scoped and can never reach
  // these rows (see UserService.requireTenantScope). Only PLATFORM_ADMIN
  // ever holds this, same as every other PLATFORM_* permission.
  PLATFORM_ADMIN_MANAGE: 'platform:admin:manage',
  ORGANIZATION_MANAGE: 'organization:manage',
  // Added when Organization got its first read-only consumer (the
  // Employee frontend's organization picker) — Module 1 predates the
  // MANAGE/READ pairing every later module follows, so this was missing
  // until then. See project memory.
  ORGANIZATION_READ: 'organization:read',
  USER_MANAGE: 'user:manage',
  USER_READ: 'user:read',
  EMPLOYEE_MANAGE: 'employee:manage',
  EMPLOYEE_READ: 'employee:read',
  // Covers the whole pay-run lifecycle: create, process, approve, pay,
  // close, cancel, plus payslip line-item edits and disbursement retries.
  // See PAYROLL_PREPARE for the narrower prepare-only slice PAYROLL_OFFICER
  // holds instead - PAYROLL_MANAGE stays reserved for approve/pay/close/
  // cancel/retry-disbursement (the money-releasing actions).
  PAYROLL_MANAGE: 'payroll:manage',
  PAYROLL_READ: 'payroll:read',
  // Prepare-only slice of payroll: create a pay run, process it (compute
  // payslips), and add/remove payslip line items - everything up to but not
  // including approve/pay/close/cancel/retry-disbursement, which stay
  // PAYROLL_MANAGE-only. Deliberate separation of duties so the person
  // entering payroll data isn't necessarily the same one releasing funds.
  // Every role holding PAYROLL_MANAGE also holds this one (see
  // ROLE_PERMISSIONS) so approvers can still prepare a run themselves.
  PAYROLL_PREPARE: 'payroll:prepare',
  // The tenant's own prefunded payroll balance (see TenantPayrollWallet) -
  // tenant-scoped, not PLATFORM_BILLING_MANAGE-gated like Invoice, since
  // topping it up is the tenant deciding to fund their own upcoming
  // payroll, not a platform admin acting on their behalf. Same
  // PAYROLL_MANAGE/PAYROLL_READ role distribution as the rest of payroll -
  // whoever can mark a pay run paid is who needs to keep this funded.
  PAYROLL_WALLET_MANAGE: 'payroll:wallet:manage',
  PAYROLL_WALLET_READ: 'payroll:wallet:read',
  LEAVE_MANAGE: 'leave:manage',
  LEAVE_READ: 'leave:read',
  ATTENDANCE_MANAGE: 'attendance:manage',
  ATTENDANCE_READ: 'attendance:read',
  BENEFITS_MANAGE: 'benefits:manage',
  BENEFITS_READ: 'benefits:read',
  PERFORMANCE_MANAGE: 'performance:manage',
  PERFORMANCE_READ: 'performance:read',
  // Narrower than PERFORMANCE_MANAGE (which HR_MANAGER also holds, for
  // editing) - deleting a goal permanently erases performance history, so
  // only TENANT_ADMIN/PLATFORM_ADMIN get it.
  PERFORMANCE_GOAL_DELETE: 'performance:goal:delete',
  // Weighted KPI scorecard templates and employee assignments (Josh Group
  // Connect) - its own permission rather than reusing PERFORMANCE_MANAGE
  // since template editing is further restricted at the service layer to
  // exclude UNIT_ADMIN even where it's granted this, same split as
  // WEEKLY_REPORT_MANAGE/WeeklyReportTemplateService.
  KPI_SCORECARD_MANAGE: 'kpi:scorecard:manage',
  KPI_SCORECARD_READ: 'kpi:scorecard:read',
  // Who can approve what, up to what limit, per role within a company
  // (Josh Group Connect) - deliberately its own permission rather than
  // reusing KPI_SCORECARD_MANAGE: a tenant can define this for a role that
  // has no KPI scorecard, and it should work whether or not the
  // PERFORMANCE add-on is enabled at all (see DelegationOfAuthority's own
  // schema comment). No paired READ permission - viewing who can approve
  // what is open to any authenticated tenant member (no @RequirePermissions
  // on those routes at all, same posture as a self-service controller),
  // since staff need to know what they are and are not authorized to
  // approve, not just whoever reviews them.
  DELEGATION_OF_AUTHORITY_MANAGE: 'delegation-of-authority:manage',
  RECRUITMENT_MANAGE: 'recruitment:manage',
  RECRUITMENT_READ: 'recruitment:read',
  // Read-only — reports are computed on demand, never created/edited, so
  // there is no REPORTING_MANAGE counterpart.
  REPORTING_READ: 'reporting:read',
  NOTIFICATIONS_MANAGE: 'notifications:manage',
  NOTIFICATIONS_READ: 'notifications:read',
  // Platform-admin only: editing GRA/SSNIT statutory reference data is ops
  // work, not a tenant-level payroll permission (see RLS_CONVENTION.md and
  // project memory — a tenant does not get to set its own tax law).
  PLATFORM_PAYROLL_CONFIG_MANAGE: 'platform:payroll-config:manage',
  // Platform-admin only: a tenant cannot self-certify its own legal-entity
  // verification, so this is deliberately not paired with a tenant-level
  // permission the way ORGANIZATION_MANAGE is.
  PLATFORM_ORGANIZATION_VERIFY: 'platform:organization:verify',
  // Tenant-scoped (not platform-scoped): the account owner customizing
  // their own branding, unlike PLATFORM_TENANT_MANAGE's ops-only lifecycle
  // actions (status changes, etc).
  TENANT_BRANDING_MANAGE: 'tenant:branding:manage',
  // Tenant-scoped, separate from TENANT_BRANDING_MANAGE: module-behavior
  // toggles (currently just Performance Management's Balanced Scorecard
  // framework switch) rather than branding/identity.
  TENANT_SETTINGS_MANAGE: 'tenant:settings:manage',
  // Platform-admin only: subscriptions/invoices are assigned and managed by
  // the platform admin in v1 (no tenant self-serve checkout - see project
  // scoping decision), so there is no tenant-level counterpart yet.
  PLATFORM_BILLING_MANAGE: 'platform:billing:manage',
  // Platform-admin only: the audit trail spans every tenant, so reading it
  // back is an ops/security capability, not something a tenant gets to
  // self-serve on its own rows - deliberately not paired with a
  // tenant-level counterpart, same reasoning as PLATFORM_ORGANIZATION_VERIFY.
  PLATFORM_AUDIT_READ: 'platform:audit:read',
  // Platform-admin only: visibility into stuck/failed Paystack transfers
  // spans every tenant's payslips at once, and it's the platform admin -
  // not the tenant - who owns and operates the Paystack integration those
  // transfers run through. No tenant-level counterpart, same reasoning as
  // PLATFORM_AUDIT_READ/PLATFORM_ORGANIZATION_VERIFY.
  PLATFORM_DISBURSEMENT_READ: 'platform:disbursement:read',
  // Platform-admin only: whether outbound email is actually being
  // delivered spans every tenant's notifications at once, and it's the
  // platform admin - not the tenant - who owns the SendGrid integration
  // those emails go through. No tenant-level counterpart, same reasoning
  // as PLATFORM_AUDIT_READ/PLATFORM_DISBURSEMENT_READ.
  PLATFORM_NOTIFICATION_READ: 'platform:notification:read',
  // Deliberately its own permission, not folded into PLATFORM_NOTIFICATION_READ
  // above - that one is read-only (the delivery-health dashboard), this one
  // sends a real email + in-app notice to every tenant's admin at once, a
  // materially different and separately auditable grant (same reasoning as
  // PLATFORM_USER_IMPERSONATE being split from PLATFORM_TENANT_MANAGE).
  PLATFORM_NOTIFICATION_BROADCAST: 'platform:notification:broadcast',
  // An organization's own external billing tool (customers it invoices),
  // not an internal HR function - deliberately granted to ORG_ADMIN despite
  // that role otherwise being scoped to employees only (see ORG_ADMIN's own
  // permission list below), since invoicing is the org's own business
  // operation, not tenant-wide HR administration.
  INVOICING_MANAGE: 'invoicing:manage',
  INVOICING_READ: 'invoicing:read',
  // General ledger: manual journal entries plus the automatic postings from
  // payroll disbursement and customer invoicing. Restricted to
  // PLATFORM_ADMIN/TENANT_ADMIN only, unlike INVOICING_MANAGE - the GL spans
  // every organization under the tenant and misposting it corrupts financial
  // reports, so it isn't handed to ORG_ADMIN/HR_MANAGER the way an org's own
  // customer invoicing is.
  FINANCE_MANAGE: 'finance:manage',
  FINANCE_READ: 'finance:read',
  // Vendor bills (Accounts Payable) - the AP mirror of INVOICING_MANAGE/READ,
  // same reasoning and same role distribution: Vendor/VendorBill are
  // organization-scoped external-party transactions (an org's own vendors),
  // not tenant-spanning GL configuration, so this stays separate from
  // FINANCE_MANAGE/READ's PLATFORM_ADMIN/TENANT_ADMIN-only restriction and is
  // handed to ORG_ADMIN/HR_MANAGER too.
  AP_MANAGE: 'ap:manage',
  AP_READ: 'ap:read',
  // Products/warehouses/stock ledger. PLATFORM_ADMIN/TENANT_ADMIN-only for
  // now, same restriction as FINANCE_MANAGE/READ rather than AP's wider
  // ORG_ADMIN/HR_MANAGER grant - Phase 1 has no dedicated warehouse/
  // procurement staff role yet, so there's no narrower role to hand
  // day-to-day receiving/issuing to without also handing them product and
  // warehouse configuration. Widen this once that role exists.
  INVENTORY_MANAGE: 'inventory:manage',
  INVENTORY_READ: 'inventory:read',
  // Platform-admin only: the "How it works" tutorial catalog is the same
  // curated content shown to every tenant, so only the platform admin
  // curates it - no tenant-level counterpart, same reasoning as
  // PLATFORM_PAYROLL_CONFIG_MANAGE. Read side needs no permission at all
  // (every authenticated user can view - see HowItWorksVideoController).
  HOW_IT_WORKS_MANAGE: 'platform:how-it-works:manage',
  // Deliberately separate from ATTENDANCE_MANAGE (which is far broader -
  // read/edit policies, every record, locations, etc.) - this is the only
  // permission SystemRole.KIOSK ever holds, so a shared physical device's
  // credentials being exposed only ever risks someone clocking an employee
  // in/out by PIN, never reading or editing anything else.
  ATTENDANCE_KIOSK_CLOCK: 'attendance:kiosk:clock',
  // HR policy documents (intranet) - uploading/superseding one is "Group
  // HR's" job per the intranet project plan, same TENANT_ADMIN/HR_MANAGER
  // pairing as most *_MANAGE permissions. Reading/acknowledging your own
  // visible policies needs no permission at all - self-service, same
  // posture as HOW_IT_WORKS_MANAGE's read side (see MyPolicyController).
  INTRANET_POLICY_MANAGE: 'intranet:policy:manage',
  // Group/company announcements - unlike INTRANET_POLICY_MANAGE, UNIT_ADMIN
  // holds this too, restricted in AnnouncementService to posting only to
  // their own OrganizationUnit ("company/department head: post to their
  // team" per the intranet project plan - narrower than the group-wide
  // TENANT_ADMIN/HR_MANAGER posting any audience scope).
  ANNOUNCEMENT_MANAGE: 'intranet:announcement:manage',
  // Weekly report templates + head review/comments. Same broad set as
  // ANNOUNCEMENT_MANAGE, but WeeklyReportTemplateService further restricts
  // template CRUD to PLATFORM_ADMIN/TENANT_ADMIN/HR_MANAGER only ("Group HR
  // ... set up ... departments" per the project plan) - UNIT_ADMIN keeps
  // this permission only for reviewing/commenting on their own
  // department's submitted reports.
  WEEKLY_REPORT_MANAGE: 'intranet:weekly-report:manage',
  // Confidential HR case records (grievances, disciplinary matters,
  // investigations). Unlike DELEGATION_OF_AUTHORITY_MANAGE above, there is
  // no paired READ permission for the OPPOSITE reason: reads here are
  // narrow, not broad - gated case-by-case by canViewCaseRecord (this
  // permission OR an explicit per-case access grant), never open to every
  // authenticated tenant member. See CaseRecordVisibilityInput.
  HR_CASE_RECORD_MANAGE: 'hr-case-record:manage',
  // Group-wide aggregated view (finance, KPIs, pending approvals, AR/AP)
  // across every organization in the tenant - deliberately TENANT_ADMIN
  // only (see CeoDashboardService), not paired with a broader READ variant
  // like most permissions above, since this is explicitly a single
  // owner-level view per the Josh Group Connect proposal, not something
  // meant to be delegated to HR/finance/department roles.
  CEO_DASHBOARD_VIEW: 'ceo-dashboard:view',
  // Per-organization counterpart to CEO_DASHBOARD_VIEW - the same kind of
  // finance/KPI/approvals/AR-AP snapshot, but for one company rather than
  // every company at once. Granted to ORG_ADMIN as well as TENANT_ADMIN:
  // CompanyWorkspaceController additionally calls assertOrganizationScope,
  // which restricts ORG_ADMIN to their own organizationId, so this is the
  // one surface where that role gets read visibility into Finance/Leave
  // data it otherwise has no permission to see at all - deliberately
  // narrow to this one view, not a general FINANCE_READ/LEAVE_READ grant.
  COMPANY_WORKSPACE_VIEW: 'company-workspace:view',
  // The "approvals and follow-ups" register from the Josh Group Connect
  // proposal - a general-purpose action item (title, assignee, due date),
  // standalone from the Finance/Leave approval feeds already on the CEO
  // Dashboard/Company Workspace. Company-level only in v1, same as
  // COMPANY_WORKSPACE_VIEW: TENANT_ADMIN manages any company's items,
  // ORG_ADMIN only their own (assertOrganizationScope). No separate READ
  // permission - every employee can always see their own assigned items
  // via the self-service "my action items" route, unpermissioned like
  // every other "my X" surface in this app.
  ACTION_ITEM_MANAGE: 'action-item:manage',
  // "Management reporting" from the Josh Group Connect proposal - meeting
  // minutes (with decisions recorded against them) and a correspondence
  // log, both company-scoped. Same distribution as ACTION_ITEM_MANAGE:
  // TENANT_ADMIN manages any company's records, ORG_ADMIN only their own
  // (assertOrganizationScope). No self-service "my X" tier - unlike Action
  // Register, these are internal management records, not something every
  // employee needs a personal view into.
  MANAGEMENT_REPORTING_MANAGE: 'management-reporting:manage',
} as const;

export type Permission = (typeof Permission)[keyof typeof Permission];

export const ROLE_PERMISSIONS: Record<SystemRole, Permission[]> = {
  [SystemRole.PLATFORM_ADMIN]: [
    Permission.PLATFORM_TENANT_MANAGE,
    Permission.PLATFORM_USER_IMPERSONATE,
    Permission.PLATFORM_ADMIN_MANAGE,
    Permission.ORGANIZATION_MANAGE,
    Permission.ORGANIZATION_READ,
    Permission.USER_MANAGE,
    Permission.USER_READ,
    Permission.EMPLOYEE_MANAGE,
    Permission.EMPLOYEE_READ,
    Permission.PAYROLL_MANAGE,
    Permission.PAYROLL_PREPARE,
    Permission.PAYROLL_READ,
    Permission.PAYROLL_WALLET_MANAGE,
    Permission.PAYROLL_WALLET_READ,
    Permission.PLATFORM_PAYROLL_CONFIG_MANAGE,
    Permission.PLATFORM_ORGANIZATION_VERIFY,
    Permission.LEAVE_MANAGE,
    Permission.LEAVE_READ,
    Permission.ATTENDANCE_MANAGE,
    Permission.ATTENDANCE_READ,
    Permission.BENEFITS_MANAGE,
    Permission.BENEFITS_READ,
    Permission.PERFORMANCE_MANAGE,
    Permission.PERFORMANCE_READ,
    Permission.PERFORMANCE_GOAL_DELETE,
    Permission.RECRUITMENT_MANAGE,
    Permission.RECRUITMENT_READ,
    Permission.REPORTING_READ,
    Permission.NOTIFICATIONS_MANAGE,
    Permission.NOTIFICATIONS_READ,
    Permission.INVOICING_MANAGE,
    Permission.INVOICING_READ,
    Permission.FINANCE_MANAGE,
    Permission.FINANCE_READ,
    Permission.AP_MANAGE,
    Permission.AP_READ,
    Permission.INVENTORY_MANAGE,
    Permission.INVENTORY_READ,
    Permission.PLATFORM_BILLING_MANAGE,
    Permission.PLATFORM_AUDIT_READ,
    Permission.PLATFORM_DISBURSEMENT_READ,
    Permission.PLATFORM_NOTIFICATION_READ,
    Permission.PLATFORM_NOTIFICATION_BROADCAST,
    Permission.HOW_IT_WORKS_MANAGE,
    Permission.INTRANET_POLICY_MANAGE,
    Permission.ANNOUNCEMENT_MANAGE,
    Permission.WEEKLY_REPORT_MANAGE,
    Permission.KPI_SCORECARD_MANAGE,
    Permission.KPI_SCORECARD_READ,
    Permission.DELEGATION_OF_AUTHORITY_MANAGE,
    Permission.HR_CASE_RECORD_MANAGE,
  ],
  [SystemRole.TENANT_ADMIN]: [
    Permission.TENANT_BRANDING_MANAGE,
    Permission.TENANT_SETTINGS_MANAGE,
    Permission.ORGANIZATION_MANAGE,
    Permission.ORGANIZATION_READ,
    Permission.USER_MANAGE,
    Permission.USER_READ,
    Permission.EMPLOYEE_MANAGE,
    Permission.EMPLOYEE_READ,
    Permission.PAYROLL_MANAGE,
    Permission.PAYROLL_PREPARE,
    Permission.PAYROLL_READ,
    Permission.PAYROLL_WALLET_MANAGE,
    Permission.PAYROLL_WALLET_READ,
    Permission.LEAVE_MANAGE,
    Permission.LEAVE_READ,
    Permission.ATTENDANCE_MANAGE,
    Permission.ATTENDANCE_READ,
    Permission.BENEFITS_MANAGE,
    Permission.BENEFITS_READ,
    Permission.PERFORMANCE_MANAGE,
    Permission.PERFORMANCE_READ,
    Permission.PERFORMANCE_GOAL_DELETE,
    Permission.RECRUITMENT_MANAGE,
    Permission.RECRUITMENT_READ,
    Permission.REPORTING_READ,
    Permission.NOTIFICATIONS_MANAGE,
    Permission.NOTIFICATIONS_READ,
    Permission.INVOICING_MANAGE,
    Permission.INVOICING_READ,
    Permission.FINANCE_MANAGE,
    Permission.FINANCE_READ,
    Permission.AP_MANAGE,
    Permission.AP_READ,
    Permission.INVENTORY_MANAGE,
    Permission.INVENTORY_READ,
    Permission.INTRANET_POLICY_MANAGE,
    Permission.ANNOUNCEMENT_MANAGE,
    Permission.WEEKLY_REPORT_MANAGE,
    Permission.KPI_SCORECARD_MANAGE,
    Permission.KPI_SCORECARD_READ,
    Permission.DELEGATION_OF_AUTHORITY_MANAGE,
    Permission.HR_CASE_RECORD_MANAGE,
    Permission.CEO_DASHBOARD_VIEW,
    Permission.COMPANY_WORKSPACE_VIEW,
    Permission.ACTION_ITEM_MANAGE,
    Permission.MANAGEMENT_REPORTING_MANAGE,
  ],
  [SystemRole.HR_MANAGER]: [
    Permission.ORGANIZATION_READ,
    Permission.USER_READ,
    Permission.EMPLOYEE_MANAGE,
    Permission.EMPLOYEE_READ,
    Permission.PAYROLL_READ,
    Permission.LEAVE_MANAGE,
    Permission.LEAVE_READ,
    Permission.ATTENDANCE_MANAGE,
    Permission.ATTENDANCE_READ,
    Permission.BENEFITS_MANAGE,
    Permission.BENEFITS_READ,
    Permission.PERFORMANCE_MANAGE,
    Permission.PERFORMANCE_READ,
    Permission.RECRUITMENT_MANAGE,
    Permission.RECRUITMENT_READ,
    Permission.REPORTING_READ,
    Permission.NOTIFICATIONS_MANAGE,
    Permission.NOTIFICATIONS_READ,
    Permission.INVOICING_MANAGE,
    Permission.INVOICING_READ,
    Permission.AP_MANAGE,
    Permission.AP_READ,
    Permission.INTRANET_POLICY_MANAGE,
    Permission.ANNOUNCEMENT_MANAGE,
    Permission.WEEKLY_REPORT_MANAGE,
    Permission.KPI_SCORECARD_MANAGE,
    Permission.KPI_SCORECARD_READ,
    Permission.DELEGATION_OF_AUTHORITY_MANAGE,
    Permission.HR_CASE_RECORD_MANAGE,
  ],
  [SystemRole.PAYROLL_MANAGER]: [
    Permission.ORGANIZATION_READ,
    Permission.EMPLOYEE_READ,
    Permission.PAYROLL_MANAGE,
    Permission.PAYROLL_PREPARE,
    Permission.PAYROLL_READ,
    Permission.PAYROLL_WALLET_MANAGE,
    Permission.PAYROLL_WALLET_READ,
    Permission.REPORTING_READ,
  ],
  // Prepare-only counterpart to PAYROLL_MANAGER (see Permission.PAYROLL_PREPARE) -
  // same visibility (organization/employee read, reports) but no
  // PAYROLL_MANAGE, so approve/pay/close/cancel/retry-disbursement stay out
  // of reach. Same split for the wallet: can see the balance
  // (PAYROLL_WALLET_READ) but not top it up or spend it.
  [SystemRole.PAYROLL_OFFICER]: [
    Permission.ORGANIZATION_READ,
    Permission.EMPLOYEE_READ,
    Permission.PAYROLL_PREPARE,
    Permission.PAYROLL_READ,
    Permission.PAYROLL_WALLET_READ,
    Permission.REPORTING_READ,
  ],
  // Deliberately narrow (v1 scope cut): employee management only, within
  // whichever single Organization User.organizationId points at
  // (assertOrganizationScope enforces the "within" part - this list alone
  // doesn't). No leave/attendance/payroll/recruitment - those stay
  // TENANT_ADMIN/HR_MANAGER-only for now. USER_READ (not MANAGE) mirrors
  // HR_MANAGER's own grant - both need to list tenant users to link one to
  // an Employee.userId (granting portal access), but neither can invite,
  // deactivate, or change the role of a User themselves. INVOICING/AP are
  // the exceptions to "employee management only": they're the organization's
  // own external billing tools (customers it invoices, vendors it owes), not
  // an internal HR function, so they're in scope even though
  // leave/attendance/payroll aren't.
  [SystemRole.ORG_ADMIN]: [
    Permission.ORGANIZATION_READ,
    Permission.USER_READ,
    Permission.EMPLOYEE_MANAGE,
    Permission.EMPLOYEE_READ,
    Permission.INVOICING_MANAGE,
    Permission.INVOICING_READ,
    Permission.AP_MANAGE,
    Permission.AP_READ,
    Permission.COMPANY_WORKSPACE_VIEW,
    Permission.ACTION_ITEM_MANAGE,
    Permission.MANAGEMENT_REPORTING_MANAGE,
  ],
  // Scoped to one OrganizationUnit (assertOrganizationUnitScope), narrower
  // than ORG_ADMIN above. ORGANIZATION_READ is needed to resolve their own
  // company/department names in the UI (e.g. the Announcements audience
  // badge) - read-only, no ORGANIZATION_MANAGE.
  [SystemRole.UNIT_ADMIN]: [
    Permission.ANNOUNCEMENT_MANAGE,
    Permission.ORGANIZATION_READ,
    Permission.WEEKLY_REPORT_MANAGE,
    Permission.KPI_SCORECARD_MANAGE,
    Permission.KPI_SCORECARD_READ,
  ],
  [SystemRole.EMPLOYEE]: [],
  // Read-only Finance access and nothing else - see the role's own comment
  // above for why (no Employee record, external bookkeeper).
  [SystemRole.ACCOUNTANT]: [Permission.FINANCE_READ],
  // Full Finance/AP/Invoicing write access, tenant-wide - see the role's
  // own comment above for why. FINANCE_MANAGE in particular also grants
  // the journal-entry approval override (see FinanceService.
  // approveManualEntry) across every organization in the tenant, not just
  // one Delegation of Authority limit at a time.
  [SystemRole.FINANCE_MANAGER]: [
    Permission.FINANCE_MANAGE,
    Permission.FINANCE_READ,
    Permission.AP_MANAGE,
    Permission.AP_READ,
    Permission.INVOICING_MANAGE,
    Permission.INVOICING_READ,
  ],
  // The only permission this role ever holds - see SystemRole.KIOSK and
  // Permission.ATTENDANCE_KIOSK_CLOCK's own comments for why.
  [SystemRole.KIOSK]: [Permission.ATTENDANCE_KIOSK_CLOCK],
};

export function hasPermission(role: SystemRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}
