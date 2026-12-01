import { PrismaService } from '@africahr/platform-database';
import { ActionItemRepository } from './action-item.repository';

describe('ActionItemRepository', () => {
  let repository: ActionItemRepository;
  let actionItemDelegate: { create: jest.Mock; findFirst: jest.Mock; findMany: jest.Mock; update: jest.Mock };
  let employeeDelegate: { findFirst: jest.Mock };
  let withTenantContext: jest.Mock;
  let prisma: { actionItem: typeof actionItemDelegate; employee: typeof employeeDelegate; withTenantContext: jest.Mock };

  beforeEach(() => {
    actionItemDelegate = { create: jest.fn(), findFirst: jest.fn(), findMany: jest.fn(), update: jest.fn() };
    employeeDelegate = { findFirst: jest.fn() };
    withTenantContext = jest.fn((_tenantId, fn) => fn({ actionItem: actionItemDelegate, employee: employeeDelegate }));
    prisma = { actionItem: actionItemDelegate, employee: employeeDelegate, withTenantContext };

    repository = new ActionItemRepository(prisma as unknown as PrismaService);
  });

  describe('create', () => {
    it('writes every field and includes the assignee', async () => {
      actionItemDelegate.create.mockResolvedValue({ id: 'action-1' });

      await repository.create('tenant-1', {
        organizationId: 'org-1',
        title: 'Renew lease',
        description: 'Office lease expires end of month',
        assignedToEmployeeId: 'employee-1',
        dueDate: new Date('2026-12-31T00:00:00.000Z'),
        createdBy: 'actor-1',
      });

      expect(withTenantContext).toHaveBeenCalledWith('tenant-1', expect.any(Function));
      expect(actionItemDelegate.create).toHaveBeenCalledWith({
        data: {
          tenantId: 'tenant-1',
          organizationId: 'org-1',
          title: 'Renew lease',
          description: 'Office lease expires end of month',
          assignedToEmployeeId: 'employee-1',
          dueDate: new Date('2026-12-31T00:00:00.000Z'),
          createdBy: 'actor-1',
          updatedBy: 'actor-1',
        },
        include: { assignedTo: { select: { id: true, firstName: true, lastName: true } } },
      });
    });
  });

  describe('listOverdueForOrganizations', () => {
    it('returns an empty array without querying when no organizations are given', async () => {
      const result = await repository.listOverdueForOrganizations('tenant-1', []);

      expect(result).toEqual([]);
      expect(withTenantContext).not.toHaveBeenCalled();
    });

    it('filters to OPEN items past their due date, across the given organizations', async () => {
      actionItemDelegate.findMany.mockResolvedValue([]);

      await repository.listOverdueForOrganizations('tenant-1', ['org-1', 'org-2']);

      const call = actionItemDelegate.findMany.mock.calls[0][0];
      expect(call.where).toMatchObject({
        tenantId: 'tenant-1',
        organizationId: { in: ['org-1', 'org-2'] },
        deletedAt: null,
        status: 'OPEN',
      });
      expect(call.where.dueDate.lt).toBeInstanceOf(Date);
    });
  });

  describe('complete', () => {
    it('marks the item DONE and stamps completedAt', async () => {
      actionItemDelegate.update.mockResolvedValue({ id: 'action-1', status: 'DONE' });

      await repository.complete('tenant-1', 'action-1', 'actor-1');

      const call = actionItemDelegate.update.mock.calls[0][0];
      expect(call.where).toEqual({ id: 'action-1' });
      expect(call.data.status).toBe('DONE');
      expect(call.data.completedAt).toBeInstanceOf(Date);
      expect(call.data.updatedBy).toBe('actor-1');
    });
  });

  describe('cancel', () => {
    it('marks the item CANCELLED without touching completedAt', async () => {
      actionItemDelegate.update.mockResolvedValue({ id: 'action-1', status: 'CANCELLED' });

      await repository.cancel('tenant-1', 'action-1', 'actor-1');

      const call = actionItemDelegate.update.mock.calls[0][0];
      expect(call.data).toEqual({ status: 'CANCELLED', updatedBy: 'actor-1' });
    });
  });

  describe('employeeExistsInOrganization', () => {
    it('returns true when the employee belongs to that organization', async () => {
      employeeDelegate.findFirst.mockResolvedValue({ id: 'employee-1' });
      expect(await repository.employeeExistsInOrganization('tenant-1', 'org-1', 'employee-1')).toBe(true);
      expect(employeeDelegate.findFirst).toHaveBeenCalledWith({
        where: { id: 'employee-1', tenantId: 'tenant-1', organizationId: 'org-1', deletedAt: null },
        select: { id: true },
      });
    });

    it('returns false when the employee belongs to a different organization', async () => {
      employeeDelegate.findFirst.mockResolvedValue(null);
      expect(await repository.employeeExistsInOrganization('tenant-1', 'org-1', 'employee-9')).toBe(false);
    });
  });
});
