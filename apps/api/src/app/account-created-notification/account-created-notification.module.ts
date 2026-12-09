import { Module } from '@nestjs/common';
import { AppConfigModule } from '@africahr/platform-core';
import { TenancyDataAccessModule } from '@africahr/tenancy-data-access';
import { NotificationsFeatureModule } from '@africahr/notifications-feature';
import { AccountCreatedNotificationListener } from './account-created-notification.listener';

@Module({
  imports: [AppConfigModule, TenancyDataAccessModule, NotificationsFeatureModule],
  providers: [AccountCreatedNotificationListener],
})
export class AccountCreatedNotificationModule {}
