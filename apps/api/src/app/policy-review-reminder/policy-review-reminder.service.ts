import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { NotificationChannel } from '@prisma/client';
import { PolicyDueForReview, PolicyReviewReminderRepository } from '@africahr/intranet-data-access';
import { NotificationService } from '@africahr/notifications-feature';

/**
 * Nags a policy's owner once its reviewDate has passed - "review date /
 * review-due reminders" from the Josh Group Connect proposal's SOP and
 * policy centre gap. Lives at the app level, not in intranet-feature or
 * notifications-feature, because those libs' scope:intranet/
 * scope:notifications Nx tags can't depend on each other directly - same
 * reasoning as WeeklyReportReminderService, which this mirrors exactly
 * (same weekly cadence, same cross-tenant SECURITY DEFINER lookup).
 *
 * Deliberately keeps nagging every week until the owner pushes reviewDate
 * out (see PolicyService.update) - there's no separate "acknowledged the
 * reminder" state, same posture as the weekly-report reminder repeating
 * until a report is actually submitted.
 */
@Injectable()
export class PolicyReviewReminderService {
  private readonly logger = new Logger(PolicyReviewReminderService.name);

  constructor(
    private readonly reminders: PolicyReviewReminderRepository,
    private readonly notifications: NotificationService,
  ) {}

  @Cron('0 9 * * 5')
  async sendReminders(): Promise<void> {
    let due: PolicyDueForReview[];
    try {
      due = await this.reminders.findPoliciesDueForReview(new Date());
    } catch (error) {
      this.logger.error('Failed to list policies due for review', error as Error);
      return;
    }

    for (const policy of due) {
      try {
        await this.notifications.send(policy.tenantId, {
          userId: policy.userId,
          channel: NotificationChannel.IN_APP,
          subject: 'Policy review due',
          body: `Hi ${policy.firstName}, "${policy.title}" was due for review on ${policy.reviewDate.toISOString().slice(0, 10)}. Please confirm it's still current.`,
          linkPath: '/intranet/policies',
        });
      } catch (error) {
        this.logger.error(`Failed to send policy review reminder to user "${policy.userId}"`, error as Error);
      }
    }
  }
}
