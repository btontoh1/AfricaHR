import { Module } from '@nestjs/common';
import { PrismaModule } from '@africahr/platform-database';
import { ActionItemRepository } from './action-item.repository';
import { ActionItemEmployeeRepository } from './action-item-employee.repository';

@Module({
  imports: [PrismaModule],
  providers: [ActionItemRepository, ActionItemEmployeeRepository],
  exports: [ActionItemRepository, ActionItemEmployeeRepository],
})
export class ActionItemsDataAccessModule {}
