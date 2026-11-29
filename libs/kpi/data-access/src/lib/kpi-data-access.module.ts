import { Module } from '@nestjs/common';
import { PrismaModule } from '@africahr/platform-database';
import { KpiScorecardTemplateRepository } from './kpi-scorecard-template.repository';
import { KpiScorecardAssignmentRepository } from './kpi-scorecard-assignment.repository';
import { KpiEmployeeRepository } from './kpi-employee.repository';
import { KpiWeeklySubmissionRepository } from './kpi-weekly-submission.repository';
import { KpiResultCommentRepository } from './kpi-result-comment.repository';

const PROVIDERS = [
  KpiScorecardTemplateRepository,
  KpiScorecardAssignmentRepository,
  KpiEmployeeRepository,
  KpiWeeklySubmissionRepository,
  KpiResultCommentRepository,
];

@Module({
  imports: [PrismaModule],
  providers: PROVIDERS,
  exports: PROVIDERS,
})
export class KpiDataAccessModule {}
