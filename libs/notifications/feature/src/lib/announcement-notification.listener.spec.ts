import { AudienceScope } from '@prisma/client';
import { NotificationUserRepository } from '@africahr/notifications-data-access';
import { AnnouncementNotificationListener } from './announcement-notification.listener';
import { NotificationService } from './notification.service';

describe('AnnouncementNotificationListener', () => {
  let listener: AnnouncementNotificationListener;
  let notifications: jest.Mocked<NotificationService>;
  let users: jest.Mocked<NotificationUserRepository>;

  const basePayload = {
    tenantId: 'tenant-1',
    announcementId: 'announcement-1',
    title: 'Office closed Friday',
    audienceScope: AudienceScope.TENANT,
    organizationId: null,
    organizationUnitId: null,
    actorUserId: 'actor-1',
  };

  beforeEach(() => {
    notifications = { send: jest.fn().mockResolvedValue(undefined) } as unknown as jest.Mocked<NotificationService>;
    users = {
      listActiveUserIdsByAudience: jest.fn().mockResolvedValue([]),
    } as unknown as jest.Mocked<NotificationUserRepository>;
    listener = new AnnouncementNotificationListener(notifications, users);
  });

  it('notifies every recipient in the audience except the actor', async () => {
    users.listActiveUserIdsByAudience.mockResolvedValue(['actor-1', 'user-2', 'user-3']);

    await listener.handleAnnouncementCreated(basePayload);

    expect(users.listActiveUserIdsByAudience).toHaveBeenCalledWith('tenant-1', AudienceScope.TENANT, null, null);
    expect(notifications.send).toHaveBeenCalledTimes(2);
    expect(notifications.send).toHaveBeenCalledWith('tenant-1', {
      userId: 'user-2',
      channel: 'IN_APP',
      subject: 'New announcement',
      body: 'Office closed Friday',
      linkPath: '/intranet/my-announcements',
    });
    expect(notifications.send).toHaveBeenCalledWith('tenant-1', expect.objectContaining({ userId: 'user-3' }));
    expect(notifications.send).not.toHaveBeenCalledWith('tenant-1', expect.objectContaining({ userId: 'actor-1' }));
  });

  it('notifies no one and does not throw when the audience is empty', async () => {
    await expect(listener.handleAnnouncementCreated(basePayload)).resolves.toBeUndefined();
    expect(notifications.send).not.toHaveBeenCalled();
  });

  it('swallows a failure looking up recipients instead of throwing', async () => {
    users.listActiveUserIdsByAudience.mockRejectedValue(new Error('boom'));

    await expect(listener.handleAnnouncementCreated(basePayload)).resolves.toBeUndefined();
    expect(notifications.send).not.toHaveBeenCalled();
  });

  it('swallows a dispatch failure for one recipient without skipping the others', async () => {
    users.listActiveUserIdsByAudience.mockResolvedValue(['user-2', 'user-3']);
    notifications.send.mockImplementation(async (_tenantId, dto) => {
      if (dto.userId === 'user-2') {
        throw new Error('boom');
      }
      return {} as Awaited<ReturnType<NotificationService['send']>>;
    });

    await expect(listener.handleAnnouncementCreated(basePayload)).resolves.toBeUndefined();

    expect(notifications.send).toHaveBeenCalledWith('tenant-1', expect.objectContaining({ userId: 'user-3' }));
  });
});
