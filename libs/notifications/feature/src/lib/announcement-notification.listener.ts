import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { AudienceScope, NotificationChannel } from '@prisma/client';
import { NotificationUserRepository } from '@africahr/notifications-data-access';
import { NotificationService } from './notification.service';

/**
 * Consumes the event AnnouncementService emits right after a new
 * announcement is published. Lives here, not in intranet-feature, because
 * scope:intranet is not allowed to depend on scope:notifications (see
 * eslint.config.mjs module boundaries) - this listener is the other half
 * of that decoupling, so the event name below must match
 * libs/intranet/feature/src/lib/announcement.service.ts's
 * ANNOUNCEMENT_CREATED_EVENT literally; there's no shared type to enforce
 * it at compile time across the boundary.
 */
export interface AnnouncementCreatedEventPayload {
  tenantId: string;
  announcementId: string;
  title: string;
  audienceScope: AudienceScope;
  organizationId: string | null;
  organizationUnitId: string | null;
  actorUserId: string | null;
}

@Injectable()
export class AnnouncementNotificationListener {
  private readonly logger = new Logger(AnnouncementNotificationListener.name);

  constructor(
    private readonly notifications: NotificationService,
    private readonly users: NotificationUserRepository,
  ) {}

  @OnEvent('intranet.announcement.created')
  async handleAnnouncementCreated(payload: AnnouncementCreatedEventPayload): Promise<void> {
    let recipientIds: string[];
    try {
      recipientIds = await this.users.listActiveUserIdsByAudience(
        payload.tenantId,
        payload.audienceScope,
        payload.organizationId,
        payload.organizationUnitId,
      );
    } catch (error) {
      this.logger.error('Failed to look up announcement recipients', error as Error);
      return;
    }

    const subject = 'New announcement';
    const linkPath = '/intranet/my-announcements';

    // Each recipient is notified independently, and the author is skipped -
    // same posture as RecruitmentApplicationNotificationListener. The
    // announcement itself already succeeded and was committed before this
    // event fired, so a failed dispatch here must never look like the post
    // itself failed.
    for (const userId of recipientIds) {
      if (userId === payload.actorUserId) {
        continue;
      }
      try {
        await this.notifications.send(payload.tenantId, {
          userId,
          channel: NotificationChannel.IN_APP,
          subject,
          body: payload.title,
          linkPath,
        });
      } catch (error) {
        this.logger.error(`Failed to notify user "${userId}" of new announcement`, error as Error);
      }
    }
  }
}
