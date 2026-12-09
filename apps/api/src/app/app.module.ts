import { Module } from '@nestjs/common';
import { CoreModule } from '@africahr/platform-core';
import { HealthModule } from '@africahr/platform-health';
import { IamFeatureModule } from '@africahr/iam-feature';
import { TenancyFeatureModule } from '@africahr/tenancy-feature';
import { EmployeeFeatureModule } from '@africahr/employee-feature';
import { PayrollFeatureModule } from '@africahr/payroll-feature';
import { LeaveFeatureModule } from '@africahr/leave-feature';
import { AttendanceFeatureModule } from '@africahr/attendance-feature';
import { BenefitsFeatureModule } from '@africahr/benefits-feature';
import { PerformanceFeatureModule } from '@africahr/performance-feature';
import { RecruitmentFeatureModule } from '@africahr/recruitment-feature';
import { ReportingFeatureModule } from '@africahr/reporting-feature';
import { NotificationsFeatureModule } from '@africahr/notifications-feature';
import { BillingFeatureModule } from '@africahr/billing-feature';
import { InvoicingFeatureModule } from '@africahr/invoicing-feature';
import { HowItWorksFeatureModule } from '@africahr/how-it-works-feature';
import { FinanceFeatureModule } from '@africahr/finance-feature';
import { ApFeatureModule } from '@africahr/ap-feature';
import { InventoryFeatureModule } from '@africahr/inventory-feature';
import { IntranetFeatureModule } from '@africahr/intranet-feature';
import { KpiFeatureModule } from '@africahr/kpi-feature';
import { AuthorityFeatureModule } from '@africahr/authority-feature';
import { HrCasesFeatureModule } from '@africahr/hr-cases-feature';
import { ActionItemsFeatureModule } from '@africahr/action-items-feature';
import { ManagementReportingFeatureModule } from '@africahr/management-reporting-feature';
import { SetupModule } from './setup/setup.module';
import { TenantAuthModule } from './tenant-auth/tenant-auth.module';
import { PlatformBroadcastModule } from './platform-broadcast/platform-broadcast.module';
import { WeeklyReportReminderModule } from './weekly-report-reminder/weekly-report-reminder.module';
import { PolicyReviewReminderModule } from './policy-review-reminder/policy-review-reminder.module';
import { CeoDashboardModule } from './ceo-dashboard/ceo-dashboard.module';
import { CompanyWorkspaceModule } from './company-workspace/company-workspace.module';
import { AccountCreatedNotificationModule } from './account-created-notification/account-created-notification.module';

@Module({
  imports: [
    CoreModule,
    HealthModule,
    SetupModule,
    TenantAuthModule,
    PlatformBroadcastModule,
    WeeklyReportReminderModule,
    PolicyReviewReminderModule,
    CeoDashboardModule,
    CompanyWorkspaceModule,
    AccountCreatedNotificationModule,
    IamFeatureModule,
    TenancyFeatureModule,
    EmployeeFeatureModule,
    PayrollFeatureModule,
    LeaveFeatureModule,
    AttendanceFeatureModule,
    BenefitsFeatureModule,
    PerformanceFeatureModule,
    RecruitmentFeatureModule,
    ReportingFeatureModule,
    NotificationsFeatureModule,
    BillingFeatureModule,
    InvoicingFeatureModule,
    HowItWorksFeatureModule,
    FinanceFeatureModule,
    ApFeatureModule,
    InventoryFeatureModule,
    IntranetFeatureModule,
    KpiFeatureModule,
    AuthorityFeatureModule,
    HrCasesFeatureModule,
    ActionItemsFeatureModule,
    ManagementReportingFeatureModule,
  ],
})
export class AppModule {}
