import { PrismaService } from '@africahr/platform-database';
import { MeetingMinutesRepository } from './meeting-minutes.repository';

describe('MeetingMinutesRepository', () => {
  let repository: MeetingMinutesRepository;
  let meetingMinutesDelegate: { create: jest.Mock; findFirst: jest.Mock; findMany: jest.Mock; update: jest.Mock };
  let withTenantContext: jest.Mock;
  let prisma: { meetingMinutes: typeof meetingMinutesDelegate; withTenantContext: jest.Mock };

  beforeEach(() => {
    meetingMinutesDelegate = { create: jest.fn(), findFirst: jest.fn(), findMany: jest.fn(), update: jest.fn() };
    withTenantContext = jest.fn((_tenantId, fn) => fn({ meetingMinutes: meetingMinutesDelegate }));
    prisma = { meetingMinutes: meetingMinutesDelegate, withTenantContext };

    repository = new MeetingMinutesRepository(prisma as unknown as PrismaService);
  });

  describe('create', () => {
    it('writes every field and includes decisions with their owner', async () => {
      meetingMinutesDelegate.create.mockResolvedValue({ id: 'meeting-1' });

      await repository.create('tenant-1', {
        organizationId: 'org-1',
        title: 'Weekly ops review',
        meetingDate: new Date('2026-12-01T00:00:00.000Z'),
        attendees: 'Ama Staff',
        notes: 'Discussed Q1',
        createdBy: 'actor-1',
      });

      expect(withTenantContext).toHaveBeenCalledWith('tenant-1', expect.any(Function));
      expect(meetingMinutesDelegate.create).toHaveBeenCalledWith({
        data: {
          tenantId: 'tenant-1',
          organizationId: 'org-1',
          title: 'Weekly ops review',
          meetingDate: new Date('2026-12-01T00:00:00.000Z'),
          attendees: 'Ama Staff',
          notes: 'Discussed Q1',
          createdBy: 'actor-1',
          updatedBy: 'actor-1',
        },
        include: {
          decisions: {
            where: { deletedAt: null },
            include: { owner: { select: { id: true, firstName: true, lastName: true } } },
            orderBy: { createdAt: 'asc' },
          },
        },
      });
    });
  });

  describe('listForOrganization', () => {
    it('filters to the given organization, excluding deleted rows', async () => {
      meetingMinutesDelegate.findMany.mockResolvedValue([]);

      await repository.listForOrganization('tenant-1', 'org-1');

      const call = meetingMinutesDelegate.findMany.mock.calls[0][0];
      expect(call.where).toEqual({ tenantId: 'tenant-1', organizationId: 'org-1', deletedAt: null });
      expect(call.orderBy).toEqual({ meetingDate: 'desc' });
    });
  });

  describe('update', () => {
    it('passes only the provided fields through to Prisma', async () => {
      meetingMinutesDelegate.update.mockResolvedValue({ id: 'meeting-1' });

      await repository.update('tenant-1', 'meeting-1', { title: 'Renamed', updatedBy: 'actor-1' });

      const call = meetingMinutesDelegate.update.mock.calls[0][0];
      expect(call.where).toEqual({ id: 'meeting-1' });
      expect(call.data).toEqual({
        title: 'Renamed',
        meetingDate: undefined,
        attendees: undefined,
        notes: undefined,
        updatedBy: 'actor-1',
      });
    });
  });
});
