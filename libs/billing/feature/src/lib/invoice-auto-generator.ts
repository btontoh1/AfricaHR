import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PlatformBillingRepository } from '@africahr/billing-data-access';
import { isDueForInvoicing } from '@africahr/billing-domain';
import { InvoiceService } from './invoice.service';

/**
 * Generates each tenant's next subscription invoice automatically once its
 * current billing period ends, so nobody has to remember to click
 * "Generate Invoice" per tenant every period - same "cross-tenant cron
 * sweep, then per-item tenant-scoped work" shape as
 * RecurringJournalEntryPoster (finance-feature). Runs daily rather than
 * tied to any particular time of day; InvoiceService.generate itself
 * already guards against double-invoicing a tenant for the same period
 * (its own existingPending check), so a sweep that's a day or two late
 * from a redeploy is still a safe no-op for anything already invoiced.
 */
@Injectable()
export class InvoiceAutoGenerator {
  private readonly logger = new Logger(InvoiceAutoGenerator.name);

  constructor(
    private readonly platformBilling: PlatformBillingRepository,
    private readonly invoices: InvoiceService,
  ) {}

  @Cron('0 2 * * *')
  async generateDueInvoices(): Promise<void> {
    let subscriptions;
    try {
      subscriptions = await this.platformBilling.listAllSubscriptions();
    } catch (error) {
      this.logger.error('Failed to list subscriptions for auto-invoicing', error as Error);
      return;
    }

    const now = new Date();
    const due = subscriptions.filter(
      (subscription) => subscription.status === 'ACTIVE' && isDueForInvoicing(subscription.currentPeriodEnd, now),
    );

    for (const subscription of due) {
      try {
        await this.invoices.generate(subscription.tenantId);
      } catch (error) {
        // A tenant already having a pending invoice (ConflictException) -
        // generated manually, or by yesterday's sweep before the period
        // technically ended - isn't a real failure, just logged for
        // visibility rather than treated as an error.
        this.logger.warn(
          `Skipped auto-invoicing tenant "${subscription.tenantId}": ${(error as Error).message}`,
        );
      }
    }
  }
}
