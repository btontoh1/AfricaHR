import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotificationService } from './notification.service';

/**
 * Consumes the event UserService.create emits once a tenant-scoped login
 * account is created. Lives here, not iam-feature, because scope:iam is not
 * allowed to depend on scope:notifications (see eslint.config.mjs module
 * boundaries) - this listener is the other half of that decoupling, so the
 * event name below must match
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

  constructor(private readonly notifications: NotificationService) {}

  @OnEvent('iam.user.account_created')
  async handleAccountCreated(payload: UserAccountCreatedEventPayload): Promise<void> {
    const subject = 'Your ParotHR account is ready';
    const body = [
      `Hello ${payload.firstName},`,
      '',
      'An account has been created for you on ParotHR. You can log in at https://parothr.com/login with:',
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
