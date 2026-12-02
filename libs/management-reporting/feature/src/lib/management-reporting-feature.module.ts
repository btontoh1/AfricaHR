import { Module } from '@nestjs/common';
import { PlatformAuthModule } from '@africahr/platform-auth';
import { AuditModule } from '@africahr/platform-audit';
import { ManagementReportingDataAccessModule } from '@africahr/management-reporting-data-access';
import { MeetingMinutesService } from './meeting-minutes.service';
import { MeetingMinutesItemController } from './meeting-minutes-item.controller';
import { MeetingMinutesController } from './meeting-minutes.controller';
import { CorrespondenceService } from './correspondence.service';
import { CorrespondenceItemController } from './correspondence-item.controller';
import { CorrespondenceController } from './correspondence.controller';

@Module({
  imports: [ManagementReportingDataAccessModule, PlatformAuthModule, AuditModule],
  controllers: [
    MeetingMinutesItemController,
    MeetingMinutesController,
    CorrespondenceItemController,
    CorrespondenceController,
  ],
  providers: [MeetingMinutesService, CorrespondenceService],
  exports: [MeetingMinutesService, CorrespondenceService],
})
export class ManagementReportingFeatureModule {}
