import { PlatformBillingRepository } from '@africahr/billing-data-access';
import { InvoiceAutoGenerator } from './invoice-auto-generator';
import { InvoiceService } from './invoice.service';

describe('InvoiceAutoGenerator', () => {
  let generator: InvoiceAutoGenerator;
  let platformBilling: jest.Mocked<PlatformBillingRepository>;
  let invoices: jest.Mocked<InvoiceService>;

  function makeSubscription(overrides: Record<string, unknown> = {}) {
    return {
      id: 'sub-1',
      tenantId: 'tenant-1',
      pricePerEmployee: 10,
      currency: 'GHS',
      status: 'ACTIVE',
      currentPeriodStart: new Date('2026-08-01'),
      currentPeriodEnd: new Date('2026-09-01'),
      cancelAtPeriodEnd: false,
      paystackCustomerCode: null,
      flatFeeAmount: 0,
      includedEmployeeCount: 0,
      billingInterval: 'MONTHLY',
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    };
  }

  beforeEach(() => {
    platformBilling = {
      listAllSubscriptions: jest.fn().mockResolvedValue([]),
    } as unknown as jest.Mocked<PlatformBillingRepository>;
    invoices = { generate: jest.fn() } as unknown as jest.Mocked<InvoiceService>;

    generator = new InvoiceAutoGenerator(platformBilling, invoices);
  });

  it('does nothing when no subscriptions exist', async () => {
    await generator.generateDueInvoices();

    expect(invoices.generate).not.toHaveBeenCalled();
  });

  it('logs and returns without generating anything if listing subscriptions fails', async () => {
    platformBilling.listAllSubscriptions.mockRejectedValue(new Error('db down'));

    await expect(generator.generateDueInvoices()).resolves.toBeUndefined();
    expect(invoices.generate).not.toHaveBeenCalled();
  });

  it('generates an invoice for an active subscription whose period has ended', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-09-02'));
    platformBilling.listAllSubscriptions.mockResolvedValue([makeSubscription()] as never);

    await generator.generateDueInvoices();

    expect(invoices.generate).toHaveBeenCalledWith('tenant-1');
    jest.useRealTimers();
  });

  it('skips a subscription whose period is still open', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-08-15'));
    platformBilling.listAllSubscriptions.mockResolvedValue([makeSubscription()] as never);

    await generator.generateDueInvoices();

    expect(invoices.generate).not.toHaveBeenCalled();
    jest.useRealTimers();
  });

  it('skips a cancelled subscription even if its period has ended', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-09-02'));
    platformBilling.listAllSubscriptions.mockResolvedValue([
      makeSubscription({ status: 'CANCELLED' }),
    ] as never);

    await generator.generateDueInvoices();

    expect(invoices.generate).not.toHaveBeenCalled();
    jest.useRealTimers();
  });

  it('continues to the next subscription when one fails (e.g. already has a pending invoice)', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-09-02'));
    platformBilling.listAllSubscriptions.mockResolvedValue([
      makeSubscription({ tenantId: 'tenant-1' }),
      makeSubscription({ tenantId: 'tenant-2' }),
    ] as never);
    invoices.generate
      .mockRejectedValueOnce(new Error('already has a pending invoice'))
      .mockResolvedValueOnce(undefined as never);

    await expect(generator.generateDueInvoices()).resolves.toBeUndefined();

    expect(invoices.generate).toHaveBeenCalledWith('tenant-1');
    expect(invoices.generate).toHaveBeenCalledWith('tenant-2');
    jest.useRealTimers();
  });
});
