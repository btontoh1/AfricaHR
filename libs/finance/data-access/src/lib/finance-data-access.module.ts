import { Module } from '@nestjs/common';
import { PrismaModule } from '@africahr/platform-database';
import { GlAccountRepository } from './gl-account.repository';
import { GlJournalEntryRepository } from './gl-journal-entry.repository';
import { GlPeriodCloseRepository } from './gl-period-close.repository';
import { GlBudgetRepository } from './gl-budget.repository';
import { BankReconciliationRepository } from './bank-reconciliation.repository';
import { GlRecurringJournalEntryRepository } from './gl-recurring-journal-entry.repository';
import { GlHomeCurrencyRepository } from './gl-home-currency.repository';
import { GlFxRevaluationRepository } from './gl-fx-revaluation.repository';
import { FinanceOrganizationRepository } from './finance-organization.repository';
import { GlFixedAssetRepository } from './gl-fixed-asset.repository';
import { GlDepreciationRunRepository } from './gl-depreciation-run.repository';
import { ExpenseRepository } from './expense.repository';
import { GlCostCenterRepository } from './gl-cost-center.repository';
import { TenantAddOnRepository } from './tenant-add-on.repository';
import { GlJournalEntryApprovalRepository } from './gl-journal-entry-approval.repository';

@Module({
  imports: [PrismaModule],
  providers: [
    GlAccountRepository,
    GlJournalEntryRepository,
    GlJournalEntryApprovalRepository,
    GlPeriodCloseRepository,
    GlBudgetRepository,
    BankReconciliationRepository,
    GlRecurringJournalEntryRepository,
    GlHomeCurrencyRepository,
    GlFxRevaluationRepository,
    FinanceOrganizationRepository,
    GlFixedAssetRepository,
    GlDepreciationRunRepository,
    ExpenseRepository,
    GlCostCenterRepository,
    TenantAddOnRepository,
  ],
  exports: [
    GlAccountRepository,
    GlJournalEntryRepository,
    GlJournalEntryApprovalRepository,
    GlPeriodCloseRepository,
    GlBudgetRepository,
    BankReconciliationRepository,
    GlRecurringJournalEntryRepository,
    GlHomeCurrencyRepository,
    GlFxRevaluationRepository,
    FinanceOrganizationRepository,
    GlFixedAssetRepository,
    GlDepreciationRunRepository,
    ExpenseRepository,
    GlCostCenterRepository,
    TenantAddOnRepository,
  ],
})
export class FinanceDataAccessModule {}
