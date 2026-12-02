import { PrismaService } from '@africahr/platform-database';
import { CorrespondenceRepository } from './correspondence.repository';

describe('CorrespondenceRepository', () => {
  let repository: CorrespondenceRepository;
  let correspondenceDelegate: { create: jest.Mock; findFirst: jest.Mock; findMany: jest.Mock; update: jest.Mock };
  let withTenantContext: jest.Mock;
  let prisma: { correspondence: typeof correspondenceDelegate; withTenantContext: jest.Mock };

  const INCLUDE = { owner: { select: { id: true, firstName: true, lastName: true } } };

  beforeEach(() => {
    correspondenceDelegate = { create: jest.fn(), findFirst: jest.fn(), findMany: jest.fn(), update: jest.fn() };
    withTenantContext = jest.fn((_tenantId, fn) => fn({ correspondence: correspondenceDelegate }));
    prisma = { correspondence: correspondenceDelegate, withTenantContext };

    repository = new CorrespondenceRepository(prisma as unknown as PrismaService);
  });

  describe('create', () => {
    it('writes every field and includes the owner', async () => {
      correspondenceDelegate.create.mockResolvedValue({ id: 'correspondence-1' });

      await repository.create('tenant-1', {
        organizationId: 'org-1',
        direction: 'OUTBOUND',
        counterpart: 'Accra City Hotel',
        subject: 'Conference room booking',
        correspondenceDate: new Date('2026-12-01T00:00:00.000Z'),
        summary: 'Booked the main room',
        ownerEmployeeId: 'employee-1',
        createdBy: 'actor-1',
      });

      expect(withTenantContext).toHaveBeenCalledWith('tenant-1', expect.any(Function));
      expect(correspondenceDelegate.create).toHaveBeenCalledWith({
        data: {
          tenantId: 'tenant-1',
          organizationId: 'org-1',
          direction: 'OUTBOUND',
          counterpart: 'Accra City Hotel',
          subject: 'Conference room booking',
          correspondenceDate: new Date('2026-12-01T00:00:00.000Z'),
          summary: 'Booked the main room',
          ownerEmployeeId: 'employee-1',
          createdBy: 'actor-1',
          updatedBy: 'actor-1',
        },
        include: INCLUDE,
      });
    });
  });

  describe('listForOrganization', () => {
    it('filters to the given organization, excluding deleted rows, ordered by date descending', async () => {
      correspondenceDelegate.findMany.mockResolvedValue([]);

      await repository.listForOrganization('tenant-1', 'org-1');

      const call = correspondenceDelegate.findMany.mock.calls[0][0];
      expect(call.where).toEqual({ tenantId: 'tenant-1', organizationId: 'org-1', deletedAt: null });
      expect(call.orderBy).toEqual({ correspondenceDate: 'desc' });
    });
  });

  describe('update', () => {
    it('clears the owner when explicitly set to null', async () => {
      correspondenceDelegate.update.mockResolvedValue({ id: 'correspondence-1' });

      await repository.update('tenant-1', 'correspondence-1', { ownerEmployeeId: null, updatedBy: 'actor-1' });

      const call = correspondenceDelegate.update.mock.calls[0][0];
      expect(call.where).toEqual({ id: 'correspondence-1' });
      expect(call.data.ownerEmployeeId).toBeNull();
    });
  });
});
