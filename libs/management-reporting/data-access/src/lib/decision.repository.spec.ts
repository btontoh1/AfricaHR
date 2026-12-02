import { PrismaService } from '@africahr/platform-database';
import { DecisionRepository } from './decision.repository';

describe('DecisionRepository', () => {
  let repository: DecisionRepository;
  let decisionDelegate: { create: jest.Mock; findFirst: jest.Mock; update: jest.Mock };
  let withTenantContext: jest.Mock;
  let prisma: { decision: typeof decisionDelegate; withTenantContext: jest.Mock };

  const INCLUDE = {
    owner: { select: { id: true, firstName: true, lastName: true } },
    meetingMinutes: { select: { organizationId: true } },
  };

  beforeEach(() => {
    decisionDelegate = { create: jest.fn(), findFirst: jest.fn(), update: jest.fn() };
    withTenantContext = jest.fn((_tenantId, fn) => fn({ decision: decisionDelegate }));
    prisma = { decision: decisionDelegate, withTenantContext };

    repository = new DecisionRepository(prisma as unknown as PrismaService);
  });

  describe('create', () => {
    it('writes every field and includes the owner and parent meeting scope', async () => {
      decisionDelegate.create.mockResolvedValue({ id: 'decision-1' });

      await repository.create('tenant-1', {
        meetingMinutesId: 'meeting-1',
        decisionText: 'Approve the vendor contract',
        ownerEmployeeId: 'employee-1',
        dueDate: new Date('2026-12-15T00:00:00.000Z'),
        createdBy: 'actor-1',
      });

      expect(withTenantContext).toHaveBeenCalledWith('tenant-1', expect.any(Function));
      expect(decisionDelegate.create).toHaveBeenCalledWith({
        data: {
          tenantId: 'tenant-1',
          meetingMinutesId: 'meeting-1',
          decisionText: 'Approve the vendor contract',
          ownerEmployeeId: 'employee-1',
          dueDate: new Date('2026-12-15T00:00:00.000Z'),
          createdBy: 'actor-1',
          updatedBy: 'actor-1',
        },
        include: INCLUDE,
      });
    });
  });

  describe('update', () => {
    it('clears the owner and due date when both are explicitly set to null', async () => {
      decisionDelegate.update.mockResolvedValue({ id: 'decision-1' });

      await repository.update('tenant-1', 'decision-1', {
        ownerEmployeeId: null,
        dueDate: null,
        status: 'DONE',
        updatedBy: 'actor-1',
      });

      const call = decisionDelegate.update.mock.calls[0][0];
      expect(call.where).toEqual({ id: 'decision-1' });
      expect(call.data).toEqual({
        decisionText: undefined,
        ownerEmployeeId: null,
        dueDate: null,
        status: 'DONE',
        updatedBy: 'actor-1',
      });
      expect(call.include).toEqual(INCLUDE);
    });

    it('leaves the owner and due date untouched when omitted', async () => {
      decisionDelegate.update.mockResolvedValue({ id: 'decision-1' });

      await repository.update('tenant-1', 'decision-1', { status: 'DONE' });

      const call = decisionDelegate.update.mock.calls[0][0];
      expect(call.data.ownerEmployeeId).toBeUndefined();
      expect(call.data.dueDate).toBeUndefined();
    });
  });

  describe('findById', () => {
    it('excludes soft-deleted decisions', async () => {
      decisionDelegate.findFirst.mockResolvedValue(null);

      await repository.findById('tenant-1', 'decision-1');

      expect(decisionDelegate.findFirst).toHaveBeenCalledWith({
        where: { id: 'decision-1', tenantId: 'tenant-1', deletedAt: null },
        include: INCLUDE,
      });
    });
  });
});
