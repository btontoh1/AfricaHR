import { Module } from '@nestjs/common';
import { PlatformAuthModule } from '@africahr/platform-auth';
import { AuditModule } from '@africahr/platform-audit';
import { ActionItemsDataAccessModule } from '@africahr/action-items-data-access';
import { ActionItemService } from './action-item.service';
import { MyActionItemController } from './my-action-item.controller';
import { ActionItemItemController } from './action-item-item.controller';
import { ActionItemController } from './action-item.controller';

@Module({
  imports: [ActionItemsDataAccessModule, PlatformAuthModule, AuditModule],
  // MyActionItemController's literal "/me" path must be registered before
  // ActionItemItemController's dynamic "/:id" route, or Nest's router
  // would match "/me" as :id instead - same gotcha as every other
  // self-service module since Module 5.
  controllers: [MyActionItemController, ActionItemItemController, ActionItemController],
  providers: [ActionItemService],
  exports: [ActionItemService],
})
export class ActionItemsFeatureModule {}
