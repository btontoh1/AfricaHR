import { Module } from '@nestjs/common';
import { IntranetDataAccessModule } from '@africahr/intranet-data-access';
import { NotificationsFeatureModule } from '@africahr/notifications-feature';
import { PolicyReviewReminderService } from './policy-review-reminder.service';

@Module({
  imports: [IntranetDataAccessModule, NotificationsFeatureModule],
  providers: [PolicyReviewReminderService],
})
export class PolicyReviewReminderModule {}
