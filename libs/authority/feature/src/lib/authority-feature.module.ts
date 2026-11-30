import { Module } from '@nestjs/common';
import { PlatformAuthModule } from '@africahr/platform-auth';
import { AuditModule } from '@africahr/platform-audit';
import { AuthorityDataAccessModule } from '@africahr/authority-data-access';
import { DelegationOfAuthorityService } from './delegation-of-authority.service';
import { DelegationOfAuthorityController } from './delegation-of-authority.controller';

@Module({
  imports: [AuthorityDataAccessModule, PlatformAuthModule, AuditModule],
  controllers: [DelegationOfAuthorityController],
  providers: [DelegationOfAuthorityService],
  exports: [DelegationOfAuthorityService],
})
export class AuthorityFeatureModule {}
