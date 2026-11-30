import { Module } from '@nestjs/common';
import { PrismaModule } from '@africahr/platform-database';
import { HrCaseRecordRepository } from './hr-case-record.repository';

const PROVIDERS = [HrCaseRecordRepository];

@Module({
  imports: [PrismaModule],
  providers: PROVIDERS,
  exports: PROVIDERS,
})
export class HrCasesDataAccessModule {}
