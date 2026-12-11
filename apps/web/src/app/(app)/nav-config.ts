import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  Users,
  Building2,
  UserCog,
  CalendarDays,
  ClipboardCheck,
  ListTree,
  Clock,
  History,
  Settings2,
  Banknote,
  Receipt,
  Landmark,
  HeartHandshake,
  FileStack,
  FileCheck2,
  Target,
  FileText,
  Users2,
  RefreshCw,
  ClipboardList,
  Briefcase,
  UserSearch,
  FileInput,
  BarChart3,
  Wallet,
  WalletCards,
  CalendarRange,
  TrendingUp,
  LineChart,
  Coins,
  Scale,
  Rows3,
  BookText,
  Layers,
  Bell,
  FileCode,
  Send,
  ShieldCheck,
  Settings,
  Building,
  KeyRound,
  ScrollText,
  Presentation,
  Contact,
  PlayCircle,
  GraduationCap,
  Truck,
  FileMinus2,
  PiggyBank,
  GitCompare,
  ListChecks,
  Repeat,
  ArrowLeftRight,
  Package,
  HandCoins,
  ReceiptText,
  Tags,
  LifeBuoy,
  Megaphone,
  Ruler,
  FolderTree,
  Warehouse,
  Boxes,
  Laptop,
  PackageSearch,
  Percent,
  ShieldPlus,
  BookOpenCheck,
  Gauge,
  ShieldAlert,
  CheckCircle2,
  ListTodo,
  CalendarClock,
  Mail,
} from 'lucide-react';
import type { SessionUser } from '@/lib/session';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/**
 * Every condition below is copied verbatim from the pre-redesign app-shell
 * (same booleans, same roles, same reasoning) - this file only changes how
 * the data is organized (grouped, with icons) for presentation, not who
 * sees what. See each comment for the permission-matrix nuance it encodes.
 *
 * Coarse, cheap client-side visibility checks only - the backend remains
 * the real enforcement point.
 */
export function buildNavGroups(user: SessionUser, enabledAddOns: string[] = []): NavGroup[] {
  const isTenantMember = Boolean(user.tenantId);
  const isPlatformAdmin = user.role === 'PLATFORM_ADMIN';
  const isOrgAdmin = user.role === 'ORG_ADMIN';
  // Read-only, Finance-only - an external bookkeeper with no other
  // tenant-admin capability and (usually) no Employee record. Excluded from
  // hasAdminAccess below the same way isOrgAdmin is, since that check is
  // exclusion-based (role !== EMPLOYEE) and would otherwise treat a brand
  // new role as admin-ish by default.
  const isAccountant = user.role === 'ACCOUNTANT';
  // Write access to Finance/AP/Invoicing, tenant-wide - the FINANCE_MANAGE
  // counterpart to ACCOUNTANT's read-only access. Same exclusions as
  // ACCOUNTANT below (no general admin surface, no Employee-linked
  // self-service) for the same reasons.
  const isFinanceManager = user.role === 'FINANCE_MANAGER';
  // ORG_ADMIN, ACCOUNTANT, and FINANCE_MANAGER are deliberately excluded
  // from the tenant-wide admin surface (Organizations, Team Members,
  // Payroll, Reports, ...) - ORG_ADMIN only gets Employees scoped to its
  // own organization (see hasEmployeesAccess), and ACCOUNTANT/
  // FINANCE_MANAGER only get Finance (see hasFinanceAccess below).
  const hasAdminAccess =
    isTenantMember && user.role !== 'EMPLOYEE' && !isOrgAdmin && !isAccountant && !isFinanceManager;
  // General ledger reports (FINANCE_READ) are TENANT_ADMIN/ACCOUNTANT/
  // FINANCE_MANAGER-only - unlike most of the "Reports" group, HR_MANAGER/
  // PAYROLL_MANAGER/PAYROLL_OFFICER don't hold this permission (see
  // system-role.ts), so hasAdminAccess alone would be too broad here. Also
  // gated behind the tenant's paid FINANCE add-on (see AddOnGuard) - role
  // alone isn't enough, same enforcement the backend applies on
  // FinanceController.
  const hasFinanceAccess =
    isTenantMember &&
    (user.role === 'TENANT_ADMIN' || isAccountant || isFinanceManager) &&
    enabledAddOns.includes('FINANCE');
  const hasFinanceAddOn = enabledAddOns.includes('FINANCE');
  // Self-service items assume an Employee record (payslips, benefits, leave
  // balance, ...) - an Accountant/Finance Manager typically has none (see
  // UserService.create), so both are excluded from these even though
  // they're otherwise tenant members. Notifications/My Account stay
  // isTenantMember-only below since those are generic account features,
  // not Employee-linked data.
  const isEmployeeSelfService = isTenantMember && !isAccountant && !isFinanceManager;
  const hasEmployeesAccess = hasAdminAccess || isOrgAdmin;
  // PAYROLL_MANAGER is admin-ish but doesn't hold LEAVE_READ/LEAVE_MANAGE.
  const hasLeaveAdminAccess =
    isTenantMember && (user.role === 'TENANT_ADMIN' || user.role === 'HR_MANAGER');
  const hasAttendanceAdminAccess =
    isTenantMember && (user.role === 'TENANT_ADMIN' || user.role === 'HR_MANAGER');
  const hasBenefitsAdminAccess =
    isTenantMember && (user.role === 'TENANT_ADMIN' || user.role === 'HR_MANAGER');
  const hasPerformanceAdminAccess =
    isTenantMember && (user.role === 'TENANT_ADMIN' || user.role === 'HR_MANAGER');
  // Matches Permission.KPI_SCORECARD_MANAGE - a UNIT_ADMIN holds it too
  // (scoped to their own department in KpiResultService), same split as
  // hasWeeklyReportAdminAccess, unlike hasPerformanceAdminAccess above which
  // gates template/assignment editing (UNIT_ADMIN is blocked from that).
  const hasKpiResultReviewAccess =
    isTenantMember && (user.role === 'TENANT_ADMIN' || user.role === 'HR_MANAGER' || user.role === 'UNIT_ADMIN');
  const hasRecruitmentAdminAccess =
    isTenantMember && (user.role === 'TENANT_ADMIN' || user.role === 'HR_MANAGER');
  const hasNotificationsAdminAccess =
    isTenantMember && (user.role === 'TENANT_ADMIN' || user.role === 'HR_MANAGER');
  // HR_MANAGER only holds USER_READ (not MANAGE); PAYROLL_MANAGER holds neither.
  const hasTeamMembersReadAccess =
    isTenantMember && (user.role === 'TENANT_ADMIN' || user.role === 'HR_MANAGER');
  // Invoicing is an exception to ORG_ADMIN's otherwise employee-only scope -
  // it's the organization's own external billing tool, not an internal HR
  // function, so ORG_ADMIN gets it too (see Permission.INVOICING_MANAGE).
  // Also gated behind the tenant's paid INVOICING add-on (see AddOnGuard) -
  // role alone isn't enough, same enforcement the backend applies.
  const hasInvoicingAccess =
    isTenantMember &&
    (user.role === 'TENANT_ADMIN' || user.role === 'HR_MANAGER' || isOrgAdmin || isFinanceManager) &&
    enabledAddOns.includes('INVOICING');
  // Accounts Payable (vendor bills) - the AP mirror of hasInvoicingAccess,
  // same role distribution (see Permission.AP_MANAGE/AP_READ). Gated behind
  // the FINANCE add-on rather than its own toggle - it's presented as part
  // of the finance suite alongside Journal Entries/Chart of Accounts, not a
  // separate purchase, and its postings land in the same GL either way.
  const hasApAccess =
    isTenantMember &&
    (user.role === 'TENANT_ADMIN' || user.role === 'HR_MANAGER' || isOrgAdmin || isFinanceManager) &&
    enabledAddOns.includes('FINANCE');
  // Unlike INVOICING, these gate an entire nav group (including the
  // self-service items every tenant member would otherwise see
  // unconditionally, e.g. "My Goals"/"My Requisitions") since the backend
  // now blocks those routes too when the add-on is off for the tenant -
  // see RequireAddOn on the *-feature controllers.
  const hasPerformanceAddOn = enabledAddOns.includes('PERFORMANCE');
  const hasRecruitmentAddOn = enabledAddOns.includes('RECRUITMENT');
  // Inventory & Warehouse Management - gated the same way as Finance/AP
  // above: TENANT_ADMIN only for now (see Permission.INVENTORY_MANAGE/READ
  // in system-role.ts, restricted to PLATFORM_ADMIN/TENANT_ADMIN since there
  // is no dedicated warehouse/procurement staff role yet), plus the tenant's
  // paid INVENTORY add-on. The self-service stock-request/asset views below
  // are different: any tenant member may request stock or see assets
  // assigned to them (no @RequirePermissions on those controllers), so they
  // gate on hasInventoryAddOn + isEmployeeSelfService instead, same pattern
  // as Performance/Recruitment above.
  const hasInventoryAddOn = enabledAddOns.includes('INVENTORY');
  // Workforce-type toggle (not a paid module) - tenants whose staff mostly
  // lack smartphones or have limited literacy, where KPI self-tracking
  // doesn't fit. Hides just the KPI-specific nav items below, not the rest
  // of Performance (Goals/Reviews stay available).
  const hasLowTechWorkforceAddOn = enabledAddOns.includes('LOW_TECH_WORKFORCE');
  const hasInventoryAccess = isTenantMember && user.role === 'TENANT_ADMIN' && hasInventoryAddOn;
  // Intranet (Policies/Announcements/Weekly Reports) - gated the same way
  // as Performance/Recruitment/Inventory above: the backend now blocks
  // every intranet route (admin and self-service alike) when this add-on
  // is off for the tenant, see RequireAddOn on the intranet-feature
  // controllers.
  const hasIntranetAddOn = enabledAddOns.includes('INTRANET');
  // Matches Permission.INTRANET_POLICY_MANAGE in system-role.ts
  // (PLATFORM_ADMIN/TENANT_ADMIN/HR_MANAGER) - UNIT_ADMIN is deliberately
  // excluded, same as hasLeaveAdminAccess above.
  const hasPolicyAdminAccess =
    isTenantMember && (user.role === 'TENANT_ADMIN' || user.role === 'HR_MANAGER') && hasIntranetAddOn;
  // Matches Permission.ANNOUNCEMENT_MANAGE in system-role.ts - broader than
  // hasPolicyAdminAccess: UNIT_ADMIN (department head) may post too,
  // restricted server-side to their own department (see AnnouncementService).
  const hasAnnouncementAdminAccess =
    isTenantMember &&
    (user.role === 'TENANT_ADMIN' || user.role === 'HR_MANAGER' || user.role === 'UNIT_ADMIN') &&
    hasIntranetAddOn;
  // Matches Permission.WEEKLY_REPORT_MANAGE - same set as
  // hasAnnouncementAdminAccess (UNIT_ADMIN reviews/comments on their own
  // team's reports; the other three may also set up each department's form).
  const hasWeeklyReportAdminAccess = hasAnnouncementAdminAccess;
  // Matches Permission.HR_CASE_RECORD_MANAGE (minus PLATFORM_ADMIN, who
  // isn't a tenant member here) - same role set as hasTeamMembersReadAccess.
  // Unlike every *_MANAGE permission above, this does NOT imply broad read
  // access for anyone else: HrCaseRecordController's findById is open-route
  // but service-enforced to HR_CASE_RECORD_MANAGE holders or an explicit
  // per-case grant (see canViewCaseRecord) - "Shared With Me" below is the
  // self-service tier for that narrower case, visible to every tenant
  // member regardless of this flag.
  const hasHrCaseRecordAccess =
    isTenantMember && (user.role === 'TENANT_ADMIN' || user.role === 'HR_MANAGER');
  // Matches Permission.ACTION_ITEM_MANAGE exactly - company level only for
  // now (TENANT_ADMIN manages any company, ORG_ADMIN only their own).
  // Unlike hasEmployeesAccess, HR_MANAGER/UNIT_ADMIN/etc hold neither.
  const hasActionItemAdminAccess = isTenantMember && (user.role === 'TENANT_ADMIN' || isOrgAdmin);
  // Matches Permission.MANAGEMENT_REPORTING_MANAGE exactly - same company-
  // level-only split as hasActionItemAdminAccess above. No self-service
  // tier: meeting minutes and correspondence are internal management
  // records, not something every employee needs a personal view into.
  const hasManagementReportingAdminAccess = isTenantMember && (user.role === 'TENANT_ADMIN' || isOrgAdmin);

  const groups: NavGroup[] = [
    {
      label: 'Overview',
      items: [
        { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        // TENANT_ADMIN only - the group-wide view across every
        // organization's finance, KPIs, approvals, and AR/AP, per
        // CEO_DASHBOARD_VIEW (see system-role.ts and
        // docs/josh-group-connect-roadmap.md). Deliberately not open to
        // HR/finance/department roles even though they can see slices of
        // this data individually elsewhere.
        ...(user.role === 'TENANT_ADMIN'
          ? [{ label: 'CEO Dashboard', href: '/ceo-dashboard', icon: Gauge }]
          : []),
        // ORG_ADMIN's own-company counterpart to CEO Dashboard above -
        // same finance/KPI/approvals/AR-AP snapshot, scoped to just their
        // one organization (COMPANY_WORKSPACE_VIEW + assertOrganizationScope
        // enforce that server-side). TENANT_ADMIN reaches any company's
        // workspace via "View workspace" on that org's own detail page
        // instead, since they have many to choose from.
        ...(isOrgAdmin && user.organizationId
          ? [{ label: 'Company Workspace', href: `/organizations/${user.organizationId}/workspace`, icon: LayoutDashboard }]
          : []),
        // Every authenticated user sees this regardless of role or tenant
        // membership, same as "My Account" below - it's platform-wide
        // reference content curated by PLATFORM_ADMIN, not gated by role.
        { label: 'How it works', href: '/how-it-works', icon: PlayCircle },
        // Same unconditional visibility as "How it works" above - a
        // self-contained static training simulator (apps/web/public/
        // training-simulator.html, embedded via iframe), not gated by
        // role since every role has its own track inside it.
        { label: 'Staff Training', href: '/training', icon: GraduationCap },
      ],
    },
    {
      label: 'Platform Admin',
      items: [
        ...(isPlatformAdmin
          ? [{ label: 'Tenants', href: '/platform-admin/tenants', icon: Building }]
          : []),
        ...(isPlatformAdmin
          ? [{ label: 'SaaS Analytics', href: '/platform-admin/analytics', icon: LineChart }]
          : []),
        ...(isPlatformAdmin
          ? [{ label: 'Verification Queue', href: '/organizations/verification-queue', icon: ShieldCheck }]
          : []),
        ...(isPlatformAdmin
          ? [{ label: 'Audit Log', href: '/platform-admin/audit-logs', icon: ScrollText }]
          : []),
        ...(isPlatformAdmin
          ? [{ label: 'Demo Requests', href: '/platform-admin/demo-requests', icon: Presentation }]
          : []),
        ...(isPlatformAdmin
          ? [{ label: 'Broadcast', href: '/platform-admin/broadcast', icon: Megaphone }]
          : []),
        ...(isPlatformAdmin
          ? [{ label: 'Paystack Fees', href: '/platform-admin/paystack-fees', icon: Percent }]
          : []),
        ...(isPlatformAdmin
          ? [{ label: 'Platform Admins', href: '/platform-admin/admins', icon: ShieldPlus }]
          : []),
      ],
    },
    {
      label: 'People',
      items: [
        ...(hasEmployeesAccess ? [{ label: 'Employees', href: '/employees', icon: Users }] : []),
        ...(hasAdminAccess
          ? [{ label: 'Organizations', href: '/organizations', icon: Building2 }]
          : []),
        ...(hasTeamMembersReadAccess
          ? [{ label: 'Team Members', href: '/team-members', icon: UserCog }]
          : []),
        // Visible to any tenant member: viewing who can approve what is
        // open (DelegationOfAuthorityController has no @RequirePermissions
        // on its read routes) - only creating/editing/deleting is admin-only,
        // enforced within the page itself.
        ...(isEmployeeSelfService
          ? [
              {
                label: 'Delegation of Authority',
                href: '/organizations/delegations-of-authority',
                icon: ShieldCheck,
              },
            ]
          : []),
        ...(hasHrCaseRecordAccess
          ? [{ label: 'HR Case Records', href: '/hr-case-records', icon: ShieldAlert }]
          : []),
        // Open to every tenant member (narrower than the admin browse-all
        // above) - whether anything appears depends entirely on whether
        // they have been named on a case record's access grant.
        ...(isEmployeeSelfService
          ? [{ label: 'Shared With Me', href: '/hr-case-records/shared-with-me', icon: ShieldAlert }]
          : []),
        ...(hasActionItemAdminAccess
          ? [{ label: 'Action Register', href: '/action-items', icon: ListTodo }]
          : []),
        // Visible to every tenant member - whatever is assigned to their
        // own employee record, regardless of whether they can manage the
        // register itself (see hasActionItemAdminAccess above).
        ...(isEmployeeSelfService
          ? [{ label: 'My Actions', href: '/action-items/mine', icon: ListTodo }]
          : []),
        ...(hasManagementReportingAdminAccess
          ? [
              { label: 'Meeting Minutes', href: '/management-reporting/meeting-minutes', icon: CalendarClock },
              { label: 'Correspondence', href: '/management-reporting/correspondence', icon: Mail },
            ]
          : []),
      ],
    },
    {
      label: 'Time & Leave',
      items: [
        ...(isEmployeeSelfService ? [{ label: 'Leave', href: '/leave', icon: CalendarDays }] : []),
        ...(hasLeaveAdminAccess
          ? [{ label: 'Leave Requests', href: '/leave/requests', icon: ClipboardCheck }]
          : []),
        // Direct-manager tier, visible to every tenant member same as Team
        // Reviews — a dynamic Employee.managerId relationship, not a role
        // permission (see TeamLeaveRequestController).
        ...(isEmployeeSelfService
          ? [{ label: 'Team Leave Requests', href: '/leave/requests/team', icon: Users2 }]
          : []),
        ...(hasLeaveAdminAccess
          ? [{ label: 'Leave Types', href: '/leave/types', icon: ListTree }]
          : []),
        ...(isEmployeeSelfService ? [{ label: 'Attendance', href: '/attendance', icon: Clock }] : []),
        ...(hasAttendanceAdminAccess
          ? [{ label: 'Attendance Records', href: '/attendance/records', icon: History }]
          : []),
        ...(hasAttendanceAdminAccess
          ? [{ label: 'Attendance Policy', href: '/attendance/policy', icon: Settings2 }]
          : []),
      ],
    },
    {
      label: 'Payroll & Benefits',
      items: [
        ...(hasAdminAccess ? [{ label: 'Payroll', href: '/payroll', icon: Banknote }] : []),
        ...(hasAdminAccess ? [{ label: 'Payroll Wallet', href: '/payroll/wallet', icon: WalletCards }] : []),
        ...(isEmployeeSelfService ? [{ label: 'My Payslips', href: '/payslips', icon: Receipt }] : []),
        ...(isEmployeeSelfService
          ? [{ label: 'Payment Details', href: '/payment-method', icon: Landmark }]
          : []),
        ...(isEmployeeSelfService
          ? [{ label: 'Benefits', href: '/benefits', icon: HeartHandshake }]
          : []),
        ...(hasBenefitsAdminAccess
          ? [{ label: 'Benefit Plans', href: '/benefits/plans', icon: FileStack }]
          : []),
        ...(hasBenefitsAdminAccess
          ? [{ label: 'Benefit Enrollments', href: '/benefits/enrollments', icon: FileCheck2 }]
          : []),
      ],
    },
    {
      label: 'Invoicing',
      items: [
        ...(hasInvoicingAccess ? [{ label: 'Customers', href: '/customers', icon: Contact }] : []),
        ...(hasInvoicingAccess ? [{ label: 'Invoices', href: '/invoices', icon: Receipt }] : []),
      ],
    },
    {
      label: 'Accounts Payable',
      items: [
        ...(hasApAccess ? [{ label: 'Vendors', href: '/vendors', icon: Truck }] : []),
        ...(hasApAccess ? [{ label: 'Bills', href: '/vendor-bills', icon: FileMinus2 }] : []),
        ...(hasApAccess ? [{ label: 'Payments', href: '/vendor-payments', icon: HandCoins }] : []),
      ],
    },
    {
      label: 'Inventory',
      items: !hasInventoryAddOn
        ? []
        : [
            ...(hasInventoryAccess ? [{ label: 'Products', href: '/inventory/products', icon: Package }] : []),
            ...(hasInventoryAccess ? [{ label: 'Categories', href: '/inventory/categories', icon: FolderTree }] : []),
            ...(hasInventoryAccess ? [{ label: 'Units', href: '/inventory/units', icon: Ruler }] : []),
            ...(hasInventoryAccess ? [{ label: 'Warehouses', href: '/inventory/warehouses', icon: Warehouse }] : []),
            ...(hasInventoryAccess ? [{ label: 'Stock', href: '/inventory/stock', icon: Boxes }] : []),
            ...(hasInventoryAccess
              ? [{ label: 'Requisitions', href: '/inventory/procurement/requisitions', icon: ClipboardList }]
              : []),
            ...(hasInventoryAccess
              ? [{ label: 'Purchase Orders', href: '/inventory/procurement/purchase-orders', icon: FileStack }]
              : []),
            ...(hasInventoryAccess
              ? [{ label: 'Stock Requests', href: '/inventory/stock-requests', icon: PackageSearch }]
              : []),
            // Self-service: visible to every tenant member once the add-on
            // is on, same rationale as "My Goals"/"My Requisitions" above -
            // MyStockRequestController/MyCompanyAssetController hold no
            // @RequirePermissions.
            ...(isEmployeeSelfService
              ? [{ label: 'My Stock Requests', href: '/inventory/stock-requests/mine', icon: PackageSearch }]
              : []),
            ...(hasInventoryAccess
              ? [{ label: 'Company Assets', href: '/inventory/assets', icon: Laptop }]
              : []),
            ...(isEmployeeSelfService
              ? [{ label: 'My Assets', href: '/inventory/assets/mine', icon: Laptop }]
              : []),
          ],
    },
    {
      label: 'Intranet',
      items: [
        ...(hasPolicyAdminAccess ? [{ label: 'Policies', href: '/intranet/policies', icon: FileStack }] : []),
        ...(isEmployeeSelfService && hasIntranetAddOn
          ? [{ label: 'My Policies', href: '/intranet/my-policies', icon: BookOpenCheck }]
          : []),
        ...(hasAnnouncementAdminAccess
          ? [{ label: 'Announcements', href: '/intranet/announcements', icon: Megaphone }]
          : []),
        ...(isEmployeeSelfService && hasIntranetAddOn
          ? [{ label: 'My Announcements', href: '/intranet/my-announcements', icon: Megaphone }]
          : []),
        ...(hasWeeklyReportAdminAccess
          ? [{ label: 'Weekly Reports', href: '/intranet/weekly-reports', icon: FileText }]
          : []),
        ...(isEmployeeSelfService && hasIntranetAddOn
          ? [{ label: 'My Weekly Report', href: '/intranet/my-weekly-reports', icon: ClipboardCheck }]
          : []),
        // Visible to every tenant member: manager-ness is a dynamic
        // per-employee relationship, not a role permission - same reasoning
        // as Performance's "Team Reviews" item.
        ...(isEmployeeSelfService && hasIntranetAddOn
          ? [{ label: 'Team Weekly Reports', href: '/intranet/team-weekly-reports', icon: Users2 }]
          : []),
      ],
    },
    {
      label: 'Finance',
      items: [
        ...(hasFinanceAccess
          ? [{ label: 'Journal Entries', href: '/finance/journal-entries', icon: BookText }]
          : []),
        // Visible to any tenant member when the FINANCE add-on is on,
        // independent of hasFinanceAccess above - most roles delegated
        // journal-entry approval authority via Delegation of Authority
        // hold neither FINANCE_MANAGE nor FINANCE_READ (see
        // FinanceService.listPendingForSelf's own doc comment).
        ...(isEmployeeSelfService && hasFinanceAddOn
          ? [{ label: 'Pending Approvals', href: '/finance/pending-approvals', icon: CheckCircle2 }]
          : []),
        ...(hasFinanceAccess
          ? [{ label: 'Recurring Journal Entries', href: '/finance/recurring-journal-entries', icon: Repeat }]
          : []),
        ...(hasFinanceAccess
          ? [{ label: 'Chart of Accounts', href: '/finance/accounts', icon: Layers }]
          : []),
        ...(hasFinanceAccess ? [{ label: 'Cost Centers', href: '/finance/cost-centers', icon: Tags }] : []),
        ...(hasFinanceAccess ? [{ label: 'Budgets', href: '/finance/budgets', icon: PiggyBank }] : []),
        ...(hasFinanceAccess
          ? [{ label: 'Bank Reconciliation', href: '/finance/bank-reconciliations', icon: ListChecks }]
          : []),
        ...(hasFinanceAccess
          ? [{ label: 'FX Revaluation', href: '/finance/fx-revaluation', icon: ArrowLeftRight }]
          : []),
        ...(hasFinanceAccess
          ? [{ label: 'Fixed Assets', href: '/finance/fixed-assets', icon: Package }]
          : []),
        ...(hasFinanceAccess ? [{ label: 'Expenses', href: '/finance/expenses', icon: ReceiptText }] : []),
      ],
    },
    {
      label: 'Performance',
      items: !hasPerformanceAddOn
        ? []
        : [
            ...(isEmployeeSelfService
              ? [{ label: 'My Goals', href: '/performance/goals', icon: Target }]
              : []),
            ...(hasPerformanceAdminAccess
              ? [{ label: 'All Goals', href: '/performance/goals/all', icon: ClipboardList }]
              : []),
            ...(isEmployeeSelfService
              ? [{ label: 'My Reviews', href: '/performance/reviews', icon: FileText }]
              : []),
            // Visible to every tenant member: manager-ness is a dynamic
            // per-employee relationship, not a role permission.
            ...(isEmployeeSelfService
              ? [{ label: 'Team Reviews', href: '/performance/reviews/team', icon: Users2 }]
              : []),
            ...(hasPerformanceAdminAccess
              ? [{ label: 'Review Cycles', href: '/performance/cycles', icon: RefreshCw }]
              : []),
            ...(hasPerformanceAdminAccess
              ? [{ label: 'All Reviews', href: '/performance/reviews/all', icon: ClipboardList }]
              : []),
            ...(hasPerformanceAdminAccess && !hasLowTechWorkforceAddOn
              ? [{ label: 'KPI Scorecards', href: '/performance/kpi-scorecards', icon: Gauge }]
              : []),
            ...(isEmployeeSelfService && !hasLowTechWorkforceAddOn
              ? [{ label: 'My KPI Results', href: '/performance/my-kpi-results', icon: ClipboardCheck }]
              : []),
            ...(hasKpiResultReviewAccess && !hasLowTechWorkforceAddOn
              ? [{ label: 'KPI Results', href: '/performance/kpi-results', icon: ListChecks }]
              : []),
            ...(hasKpiResultReviewAccess && !hasLowTechWorkforceAddOn
              ? [{ label: 'KPI Dashboard', href: '/performance/kpi-dashboard', icon: TrendingUp }]
              : []),
          ],
    },
    {
      label: 'Recruitment',
      items: !hasRecruitmentAddOn
        ? []
        : [
            ...(hasRecruitmentAdminAccess
              ? [{ label: 'Requisitions', href: '/recruitment/requisitions', icon: Briefcase }]
              : []),
            ...(hasRecruitmentAdminAccess
              ? [{ label: 'Candidates', href: '/recruitment/candidates', icon: UserSearch }]
              : []),
            ...(hasRecruitmentAdminAccess
              ? [{ label: 'Applications', href: '/recruitment/applications', icon: FileInput }]
              : []),
            // Hiring-manager tier, visible to every tenant member same as Team
            // Reviews - a dynamic JobRequisition.hiringManagerId relationship.
            ...(isEmployeeSelfService
              ? [
                  {
                    label: 'My Requisitions',
                    href: '/recruitment/requisitions/mine',
                    icon: Briefcase,
                  },
                ]
              : []),
            ...(isEmployeeSelfService
              ? [{ label: 'My Applications', href: '/recruitment/applications/mine', icon: FileInput }]
              : []),
          ],
    },
    {
      label: 'Reports',
      items: [
        ...(hasAdminAccess
          ? [{ label: 'Headcount', href: '/reports/headcount', icon: BarChart3 }]
          : []),
        ...(hasAdminAccess
          ? [{ label: 'Payroll Cost', href: '/reports/payroll-cost', icon: Wallet }]
          : []),
        ...(hasAdminAccess
          ? [{ label: 'Statutory Remittance', href: '/reports/statutory-remittance', icon: Landmark }]
          : []),
        ...(hasAdminAccess
          ? [{ label: 'Leave Utilization', href: '/reports/leave-utilization', icon: CalendarRange }]
          : []),
        ...(hasAdminAccess
          ? [{ label: 'Attendance', href: '/reports/attendance', icon: Clock }]
          : []),
        ...(hasAdminAccess
          ? [
              {
                label: 'Recruitment Pipeline',
                href: '/reports/recruitment-pipeline',
                icon: TrendingUp,
              },
            ]
          : []),
        ...(hasFinanceAccess
          ? [{ label: 'Profit and Loss', href: '/reports/profit-and-loss', icon: LineChart }]
          : []),
        ...(hasFinanceAccess
          ? [{ label: 'Cash Flow', href: '/reports/cash-flow', icon: Coins }]
          : []),
        ...(hasFinanceAccess
          ? [{ label: 'Balance Sheet', href: '/reports/balance-sheet', icon: Scale }]
          : []),
        ...(hasFinanceAccess
          ? [{ label: 'Trial Balance', href: '/reports/trial-balance', icon: Rows3 }]
          : []),
        ...(hasFinanceAccess
          ? [{ label: 'Budget vs Actual', href: '/reports/budget-vs-actual', icon: GitCompare }]
          : []),
        // Gated the same way as the Inventory module's own admin nav items
        // above (hasInventoryAccess) rather than hasAdminAccess - these
        // report controllers add RequireAddOn(INVENTORY) on top of
        // REPORTING_READ, so a tenant without the paid add-on gets nothing
        // useful from them even if their role holds REPORTING_READ broadly.
        ...(hasInventoryAccess
          ? [{ label: 'Inventory Valuation', href: '/reports/inventory-valuation', icon: Coins }]
          : []),
        ...(hasInventoryAccess
          ? [{ label: 'Procurement Spend', href: '/reports/procurement-spend', icon: Receipt }]
          : []),
        ...(hasInventoryAccess
          ? [{ label: 'Low Stock', href: '/reports/low-stock', icon: PackageSearch }]
          : []),
        ...(hasInventoryAccess
          ? [{ label: 'Asset Register', href: '/reports/asset-register', icon: Laptop }]
          : []),
      ],
    },
    {
      label: 'Notifications',
      items: [
        ...(isTenantMember
          ? [{ label: 'Notifications', href: '/notifications', icon: Bell }]
          : []),
        ...(hasNotificationsAdminAccess
          ? [{ label: 'Templates', href: '/notifications/templates', icon: FileCode }]
          : []),
        ...(hasNotificationsAdminAccess
          ? [{ label: 'Send Notification', href: '/notifications/send', icon: Send }]
          : []),
      ],
    },
    {
      label: 'Settings',
      items: [
        // Every authenticated user manages their own password and MFA
        // regardless of role or tenant membership - unlike the tenant-wide
        // Settings page below (sign-in link, logo), this isn't admin-gated.
        { label: 'My Account', href: '/account', icon: KeyRound },
        ...(user.role === 'TENANT_ADMIN'
          ? [{ label: 'Settings', href: '/settings', icon: Settings }]
          : []),
        // Unconditional, same reasoning as My Account - every user, on
        // every plan, needs to be able to find how to reach support.
        // "/help", not "/support" - that path is the public marketing
        // page (apps/web/src/app/support), and (app) is a route group so
        // it doesn't add a path segment of its own; the two would
        // otherwise collide on the same URL.
        { label: 'Help & Support', href: '/help', icon: LifeBuoy },
      ],
    },
  ];

  return groups.filter((group) => group.items.length > 0);
}
