import { Module } from '@nestjs/common';
import { PlatformAuthModule } from '@africahr/platform-auth';
import { FinanceFeatureModule } from '@africahr/finance-feature';
import { FinanceDataAccessModule } from '@africahr/finance-data-access';
import { KpiFeatureModule } from '@africahr/kpi-feature';
import { LeaveDataAccessModule } from '@africahr/leave-data-access';
import { InvoicingDataAccessModule } from '@africahr/invoicing-data-access';
import { ApDataAccessModule } from '@africahr/ap-data-access';
import { ActionItemsDataAccessModule } from '@africahr/action-items-data-access';
import { CeoDashboardController } from './ceo-dashboard.controller';
import { CeoDashboardService } from './ceo-dashboard.service';

@Module({
  imports: [
    PlatformAuthModule,
    FinanceFeatureModule,
    FinanceDataAccessModule,
    KpiFeatureModule,
    LeaveDataAccessModule,
    InvoicingDataAccessModule,
    ApDataAccessModule,
    ActionItemsDataAccessModule,
  ],
  controllers: [CeoDashboardController],
  providers: [CeoDashboardService],
  exports: [CeoDashboardService],
})
export class CeoDashboardModule {}
