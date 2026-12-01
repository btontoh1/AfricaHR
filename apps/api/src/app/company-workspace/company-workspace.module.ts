import { Module } from '@nestjs/common';
import { PlatformAuthModule } from '@africahr/platform-auth';
import { FinanceDataAccessModule } from '@africahr/finance-data-access';
import { IntranetDataAccessModule } from '@africahr/intranet-data-access';
import { CeoDashboardModule } from '../ceo-dashboard/ceo-dashboard.module';
import { CompanyWorkspaceController } from './company-workspace.controller';
import { CompanyWorkspaceService } from './company-workspace.service';

@Module({
  imports: [PlatformAuthModule, FinanceDataAccessModule, IntranetDataAccessModule, CeoDashboardModule],
  controllers: [CompanyWorkspaceController],
  providers: [CompanyWorkspaceService],
})
export class CompanyWorkspaceModule {}
