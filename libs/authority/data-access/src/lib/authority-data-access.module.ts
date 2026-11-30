import { Module } from '@nestjs/common';
import { PrismaModule } from '@africahr/platform-database';
import { DelegationOfAuthorityRepository } from './delegation-of-authority.repository';
import { AuthorityEmployeeRepository } from './authority-employee.repository';

const PROVIDERS = [DelegationOfAuthorityRepository, AuthorityEmployeeRepository];

@Module({
  imports: [PrismaModule],
  providers: PROVIDERS,
  exports: PROVIDERS,
})
export class AuthorityDataAccessModule {}
