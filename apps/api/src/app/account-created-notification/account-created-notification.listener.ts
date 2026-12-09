import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { AppConfigService } from '@africahr/platform-core';
import { TenantRepository } from '@africahr/tenancy-data-access';
import { NotificationService } from '@africahr/notifications-feature';

/**
 * Consumes the event UserService.create emits once a tenant-scoped login
 * account is created. Lives at the app level, not in iam-feature or
 * notifications-feature, because those libs' scope:iam/scope:notifications
 * Nx tags can't depend on scope:tenancy (or each other) directly - same
 * reasoning as PolicyReviewReminderService/WeeklyReportReminderService,
 * which this mirrors. This listener is the one place that can resolve the
 * tenant's slug (TenancyDataAccessModule) and send the email
 * (NotificationsFeatureModule) in the same step.
 *
 * The event name below must match
 * libs/iam/feature/src/lib/user.service.ts's USER_ACCOUNT_CREATED_EVENT
 * literally; there's no shared type to enforce it at compile time across
 * the boundary.
 *
 * EMAIL only, never IN_APP: the body carries the plaintext password, and
 * an IN_APP notification sits in the recipient's in-app feed indefinitely
 * (even after they change their password), unlike the one-off email.
 */
export interface UserAccountCreatedEventPayload {
  tenantId: string;
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  actorId: string;
}

@Injectable()
export class AccountCreatedNotificationListener {
  private readonly logger = new Logger(AccountCreatedNotificationListener.name);

  constructor(
    private readonly tenants: TenantRepository,
    private readonly notifications: NotificationService,
    private readonly config: AppConfigService,
  ) {}

  @OnEvent('iam.user.account_created')
  async handleAccountCreated(payload: UserAccountCreatedEventPayload): Promise<void> {
    let loginUrl = `${this.config.webAppUrl}/login`;
    try {
      const tenant = await this.tenants.findById(payload.tenantId);
      if (tenant) {
        loginUrl = `${this.config.webAppUrl}/login/${tenant.slug}`;
      } else {
        this.logger.warn(`Tenant "${payload.tenantId}" not found - falling back to the generic login link`);
      }
    } catch (error) {
      this.logger.error(
        `Failed to resolve tenant "${payload.tenantId}" slug - falling back to the generic login link`,
        error as Error,
      );
    }

    const subject = 'Your ParotHR account is ready';
    const body = [
      `Hello ${payload.firstName},`,
      '',
      `An account has been created for you on ParotHR. You can log in at ${loginUrl} with:`,
      '',
      `Email: ${payload.email}`,
      `Password: ${payload.password}`,
      '',
      'For your security, we recommend changing your password after your first login.',
    ].join('\n');

    try {
      await this.notifications.send(
        payload.tenantId,
        { userId: payload.userId, channel: 'EMAIL', subject, body },
        payload.actorId,
      );
    } catch (error) {
      this.logger.error(
        `Failed to send welcome email to new user "${payload.userId}"`,
        error as Error,
      );
    }
  }
}
