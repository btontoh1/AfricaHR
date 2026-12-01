import { NotificationChannel } from '@prisma/client';
import { PolicyDueForReview, PolicyReviewReminderRepository } from '@africahr/intranet-data-access';
import { NotificationService } from '@africahr/notifications-feature';
import { PolicyReviewReminderService } from './policy-review-reminder.service';

describe('PolicyReviewReminderService', () => {
  let service: PolicyReviewReminderService;
  let reminders: jest.Mocked<PolicyReviewReminderRepository>;
  let notifications: jest.Mocked<NotificationService>;

  const due: PolicyDueForReview[] = [
    {
      tenantId: 'tenant-1',
      userId: 'user-1',
      employeeId: 'employee-1',
      firstName: 'Ama',
      policyId: 'policy-1',
      title: 'Annual Leave Policy',
      reviewDate: new Date('2026-11-01T00:00:00.000Z'),
    },
    {
      tenantId: 'tenant-2',
      userId: 'user-2',
      employeeId: 'employee-2',
      firstName: 'Kwame',
      policyId: 'policy-2',
      title: 'Code of Conduct',
      reviewDate: new Date('2026-10-01T00:00:00.000Z'),
    },
  ];

  beforeEach(() => {
    reminders = { findPoliciesDueForReview: jest.fn() } as unknown as jest.Mocked<PolicyReviewReminderRepository>;
    notifications = { send: jest.fn().mockResolvedValue(undefined) } as unknown as jest.Mocked<NotificationService>;

    service = new PolicyReviewReminderService(reminders, notifications);
  });

  it('sends an in-app reminder to every policy owner whose review date has passed', async () => {
    reminders.findPoliciesDueForReview.mockResolvedValue(due);

    await service.sendReminders();

    expect(notifications.send).toHaveBeenCalledTimes(2);
    expect(notifications.send).toHaveBeenCalledWith('tenant-1', {
      userId: 'user-1',
      channel: NotificationChannel.IN_APP,
      subject: 'Policy review due',
      body: expect.stringContaining('Annual Leave Policy'),
      linkPath: '/intranet/policies',
    });
  });

  it('keeps sending to other owners when one notification fails', async () => {
    reminders.findPoliciesDueForReview.mockResolvedValue(due);
    notifications.send.mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce(undefined as never);

    await service.sendReminders();

    expect(notifications.send).toHaveBeenCalledTimes(2);
  });

  it('does nothing when the lookup itself fails', async () => {
    reminders.findPoliciesDueForReview.mockRejectedValue(new Error('db down'));

    await service.sendReminders();

    expect(notifications.send).not.toHaveBeenCalled();
  });

  it('sends nothing when no policy is due for review', async () => {
    reminders.findPoliciesDueForReview.mockResolvedValue([]);

    await service.sendReminders();

    expect(notifications.send).not.toHaveBeenCalled();
  });
});
