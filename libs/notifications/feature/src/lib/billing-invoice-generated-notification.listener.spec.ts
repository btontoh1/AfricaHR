import { BillingInvoiceGeneratedNotificationListener } from './billing-invoice-generated-notification.listener';
import { NotificationService } from './notification.service';

describe('BillingInvoiceGeneratedNotificationListener', () => {
  let listener: BillingInvoiceGeneratedNotificationListener;
  let notifications: jest.Mocked<NotificationService>;

  const payload = {
    tenantId: 'tenant-1',
    adminUserId: 'admin-1',
    invoiceId: 'inv-1',
    amount: 200,
    currency: 'GHS',
    dueDate: '2026-09-01T00:00:00.000Z',
    checkoutUrl: 'https://checkout.paystack.com/abc',
  };

  beforeEach(() => {
    notifications = { send: jest.fn().mockResolvedValue(undefined) } as unknown as jest.Mocked<NotificationService>;
    listener = new BillingInvoiceGeneratedNotificationListener(notifications);
  });

  it('notifies the tenant admin both IN_APP and by EMAIL, with the checkout link in the body', async () => {
    await listener.handleInvoiceGenerated(payload);

    expect(notifications.send).toHaveBeenCalledTimes(2);
    expect(notifications.send).toHaveBeenCalledWith('tenant-1', {
      userId: 'admin-1',
      channel: 'IN_APP',
      subject: 'Your ParotHR subscription invoice (GHS 200.00) is ready',
      body: expect.stringContaining('https://checkout.paystack.com/abc'),
    });
    expect(notifications.send).toHaveBeenCalledWith(
      'tenant-1',
      expect.objectContaining({ userId: 'admin-1', channel: 'EMAIL' }),
    );
  });

  it('falls back to a support-contact message when there is no checkout URL', async () => {
    await listener.handleInvoiceGenerated({ ...payload, checkoutUrl: null });

    expect(notifications.send).toHaveBeenCalledWith(
      'tenant-1',
      expect.objectContaining({ body: expect.stringContaining('support@parothr.com') }),
    );
  });

  it('sends the other channel even when one dispatch fails', async () => {
    notifications.send.mockRejectedValueOnce(new Error('SendGrid down')).mockResolvedValueOnce(undefined as never);

    await expect(listener.handleInvoiceGenerated(payload)).resolves.toBeUndefined();

    expect(notifications.send).toHaveBeenCalledTimes(2);
  });
});
