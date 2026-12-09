import { AppConfigService } from '@africahr/platform-core';
import { TenantRepository } from '@africahr/tenancy-data-access';
import { NotificationService } from '@africahr/notifications-feature';
import { AccountCreatedNotificationListener } from './account-created-notification.listener';

describe('AccountCreatedNotificationListener', () => {
  let listener: AccountCreatedNotificationListener;
  let tenants: jest.Mocked<TenantRepository>;
  let notifications: jest.Mocked<NotificationService>;
  let config: jest.Mocked<AppConfigService>;

  const payload = {
    tenantId: 'tenant-1',
    userId: 'user-2',
    email: 'new@acme.com',
    firstName: 'Ama',
    lastName: 'Owusu',
    password: 'Correct-Horse-1',
    actorId: 'admin-1',
  };

  beforeEach(() => {
    tenants = { findById: jest.fn() } as unknown as jest.Mocked<TenantRepository>;
    notifications = { send: jest.fn().mockResolvedValue(undefined) } as unknown as jest.Mocked<NotificationService>;
    config = { webAppUrl: 'https://www.parothr.com' } as unknown as jest.Mocked<AppConfigService>;

    listener = new AccountCreatedNotificationListener(tenants, notifications, config);
  });

  it('emails the new user a tenant-scoped sign-in link and their credentials, EMAIL only', async () => {
    tenants.findById.mockResolvedValue({ slug: 'ringlife' } as never);

    await listener.handleAccountCreated(payload);

    expect(notifications.send).toHaveBeenCalledTimes(1);
    expect(notifications.send).toHaveBeenCalledWith(
      'tenant-1',
      expect.objectContaining({
        userId: 'user-2',
        channel: 'EMAIL',
        subject: 'Your ParotHR account is ready',
        body: expect.stringContaining('https://www.parothr.com/login/ringlife'),
      }),
      'admin-1',
    );
    expect(notifications.send).toHaveBeenCalledWith(
      'tenant-1',
      expect.objectContaining({ body: expect.stringContaining('Correct-Horse-1') }),
      'admin-1',
    );
  });

  it('falls back to the generic login link when the tenant cannot be found', async () => {
    tenants.findById.mockResolvedValue(null);

    await listener.handleAccountCreated(payload);

    expect(notifications.send).toHaveBeenCalledWith(
      'tenant-1',
      expect.objectContaining({ body: expect.stringContaining('https://www.parothr.com/login') }),
      'admin-1',
    );
    expect(notifications.send).toHaveBeenCalledWith(
      'tenant-1',
      expect.objectContaining({ body: expect.not.stringContaining('/login/undefined') }),
      'admin-1',
    );
  });

  it('falls back to the generic login link when the tenant lookup throws', async () => {
    tenants.findById.mockRejectedValue(new Error('db down'));

    await expect(listener.handleAccountCreated(payload)).resolves.toBeUndefined();

    expect(notifications.send).toHaveBeenCalledWith(
      'tenant-1',
      expect.objectContaining({ body: expect.stringContaining('https://www.parothr.com/login') }),
      'admin-1',
    );
  });

  it('does not throw when the email dispatch fails', async () => {
    tenants.findById.mockResolvedValue({ slug: 'ringlife' } as never);
    notifications.send.mockRejectedValue(new Error('SendGrid down'));

    await expect(listener.handleAccountCreated(payload)).resolves.toBeUndefined();
  });
});
