import { Module } from '@nestjs/common';
import { PrismaModule } from '@africahr/platform-database';
import { MeetingMinutesRepository } from './meeting-minutes.repository';
import { DecisionRepository } from './decision.repository';
import { CorrespondenceRepository } from './correspondence.repository';
import { ManagementReportingEmployeeRepository } from './management-reporting-employee.repository';

@Module({
  imports: [PrismaModule],
  providers: [MeetingMinutesRepository, DecisionRepository, CorrespondenceRepository, ManagementReportingEmployeeRepository],
  exports: [MeetingMinutesRepository, DecisionRepository, CorrespondenceRepository, ManagementReportingEmployeeRepository],
})
export class ManagementReportingDataAccessModule {}
