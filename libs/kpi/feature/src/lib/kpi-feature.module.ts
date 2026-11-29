import { Module } from '@nestjs/common';
import { PlatformAuthModule } from '@africahr/platform-auth';
import { AuditModule } from '@africahr/platform-audit';
import { KpiDataAccessModule } from '@africahr/kpi-data-access';
import { KpiScorecardTemplateService } from './kpi-scorecard-template.service';
import { KpiScorecardAssignmentService } from './kpi-scorecard-assignment.service';
import { KpiScorecardTemplateController } from './kpi-scorecard-template.controller';
import { KpiScorecardAssignmentController } from './kpi-scorecard-assignment.controller';

@Module({
  imports: [KpiDataAccessModule, PlatformAuthModule, AuditModule],
  controllers: [KpiScorecardTemplateController, KpiScorecardAssignmentController],
  providers: [KpiScorecardTemplateService, KpiScorecardAssignmentService],
  exports: [KpiScorecardTemplateService, KpiScorecardAssignmentService],
})
export class KpiFeatureModule {}
