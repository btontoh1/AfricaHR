import { AccountCreatedNotificationListener } from './account-created-notification.listener';
import { NotificationService } from './notification.service';

describe('AccountCreatedNotificationListener', () => {
  let listener: AccountCreatedNotificationListener;
  let notifications: jest.Mocked<NotificationService>;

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
    notifications = { send: jest.fn().mockResolvedValue(undefined) } as unknown as jest.Mocked<NotificationService>;
    listener = new AccountCreatedNotificationListener(notifications);
  });

  it('emails the new user their login credentials, EMAIL only', async () => {
    await listener.handleAccountCreated(payload);

    expect(notifications.send).toHaveBeenCalledTimes(1);
    expect(notifications.send).toHaveBeenCalledWith(
      'tenant-1',
      expect.objectContaining({
        userId: 'user-2',
        channel: 'EMAIL',
        subject: 'Your ParotHR account is ready',
        body: expect.stringContaining('new@acme.com'),
      }),
      'admin-1',
    );
    expect(notifications.send).toHaveBeenCalledWith(
      'tenant-1',
      expect.objectContaining({ body: expect.stringContaining('Correct-Horse-1') }),
      'admin-1',
    );
  });

  it('does not throw when the dispatch fails', async () => {
    notifications.send.mockRejectedValue(new Error('SendGrid down'));

    await expect(listener.handleAccountCreated(payload)).resolves.toBeUndefined();
  });
});
