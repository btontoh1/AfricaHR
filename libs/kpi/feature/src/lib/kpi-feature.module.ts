import { Module } from '@nestjs/common';
import { PlatformAuthModule } from '@africahr/platform-auth';
import { AuditModule } from '@africahr/platform-audit';
import { KpiDataAccessModule } from '@africahr/kpi-data-access';
import { KpiScorecardTemplateService } from './kpi-scorecard-template.service';
import { KpiScorecardAssignmentService } from './kpi-scorecard-assignment.service';
import { KpiResultService } from './kpi-result.service';
import { KpiScorecardTemplateController } from './kpi-scorecard-template.controller';
import { KpiScorecardAssignmentController } from './kpi-scorecard-assignment.controller';
import { MyKpiResultController } from './my-kpi-result.controller';
import { KpiResultSummaryController } from './kpi-result-summary.controller';
import { KpiResultController } from './kpi-result.controller';

@Module({
  imports: [KpiDataAccessModule, PlatformAuthModule, AuditModule],
  // MyKpiResultController and KpiResultSummaryController before
  // KpiResultController so their literal "/me" and "/summary" paths are
  // matched before KpiResultController's dynamic "/:id" route.
  controllers: [
    KpiScorecardTemplateController,
    KpiScorecardAssignmentController,
    MyKpiResultController,
    KpiResultSummaryController,
    KpiResultController,
  ],
  providers: [KpiScorecardTemplateService, KpiScorecardAssignmentService, KpiResultService],
  exports: [KpiScorecardTemplateService, KpiScorecardAssignmentService, KpiResultService],
})
export class KpiFeatureModule {}
