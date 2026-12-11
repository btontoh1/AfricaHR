import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotificationService } from './notification.service';

/**
 * Consumes the event InvoiceService.generate emits once a subscription
 * invoice is actually created (whether triggered by a platform admin or by
 * InvoiceAutoGenerator's daily sweep). Lives here, not billing-feature,
 * because scope:billing is not allowed to depend on scope:notifications
 * (see eslint.config.mjs module boundaries) - this listener is the other
 * half of that decoupling, so the event name below must match
 * libs/billing/feature/src/lib/invoice.service.ts's
 * BILLING_INVOICE_GENERATED_EVENT literally; there's no shared type to
 * enforce it at compile time across the boundary.
 *
 * There's no tenant-facing billing page yet, and checkoutUrl is the
 * tenant's only way to actually pay - so this is sent on both channels
 * (same posture as ImpersonationNotificationListener), with the raw
 * Paystack URL spelled out in plain text rather than behind a
 * notifications-internal linkPath, which only ever points at an in-app
 * route.
 */
export interface BillingInvoiceGeneratedEventPayload {
  tenantId: string;
  adminUserId: string;
  invoiceId: string;
  amount: number;
  currency: string;
  dueDate: string;
  checkoutUrl: string | null;
}

@Injectable()
export class BillingInvoiceGeneratedNotificationListener {
  private readonly logger = new Logger(BillingInvoiceGeneratedNotificationListener.name);

  constructor(private readonly notifications: NotificationService) {}

  @OnEvent('billing.invoice.generated')
  async handleInvoiceGenerated(payload: BillingInvoiceGeneratedEventPayload): Promise<void> {
    const dueDate = new Date(payload.dueDate).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const amount = `${payload.currency} ${payload.amount.toFixed(2)}`;
    const subject = `Your ParotHR subscription invoice (${amount}) is ready`;
    const body = payload.checkoutUrl
      ? `Your subscription invoice for ${amount} is due on ${dueDate}. Pay it here: ${payload.checkoutUrl}`
      : `Your subscription invoice for ${amount} is due on ${dueDate}. Contact support@parothr.com to arrange payment.`;

    for (const channel of ['IN_APP', 'EMAIL'] as const) {
      try {
        await this.notifications.send(payload.tenantId, { userId: payload.adminUserId, channel, subject, body });
      } catch (error) {
        this.logger.error(
          `Failed to send invoice-generated notice (${channel}) to user "${payload.adminUserId}"`,
          error as Error,
        );
      }
    }
  }
}
