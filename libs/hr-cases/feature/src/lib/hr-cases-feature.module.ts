import { Module } from '@nestjs/common';
import { PlatformAuthModule } from '@africahr/platform-auth';
import { AuditModule } from '@africahr/platform-audit';
import { HrCasesDataAccessModule } from '@africahr/hr-cases-data-access';
import { HrCaseRecordService } from './hr-case-record.service';
import { HrCaseRecordController } from './hr-case-record.controller';

@Module({
  imports: [HrCasesDataAccessModule, PlatformAuthModule, AuditModule],
  controllers: [HrCaseRecordController],
  providers: [HrCaseRecordService],
  exports: [HrCaseRecordService],
})
export class HrCasesFeatureModule {}
