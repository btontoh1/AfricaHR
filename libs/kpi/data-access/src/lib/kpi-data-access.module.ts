import { Module } from '@nestjs/common';
import { PrismaModule } from '@africahr/platform-database';
import { KpiScorecardTemplateRepository } from './kpi-scorecard-template.repository';
import { KpiScorecardAssignmentRepository } from './kpi-scorecard-assignment.repository';
import { KpiEmployeeRepository } from './kpi-employee.repository';

const PROVIDERS = [KpiScorecardTemplateRepository, KpiScorecardAssignmentRepository, KpiEmployeeRepository];

@Module({
  imports: [PrismaModule],
  providers: PROVIDERS,
  exports: PROVIDERS,
})
export class KpiDataAccessModule {}
