import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ActionItem, ActionItemStatus } from '@prisma/client';
import { AuditService } from '@africahr/platform-audit';
import { RequestUser, SystemRole } from '@africahr/platform-auth';
import { ActionItemEmployeeRepository, ActionItemRepository, ActionItemWithAssignee } from '@africahr/action-items-data-access';
import { ActionItemService } from './action-item.service';
import { CreateActionItemDto } from './dto/create-action-item.dto';

describe('ActionItemService', () => {
  let service: ActionItemService;
  let actionItems: jest.Mocked<ActionItemRepository>;
  let employees: jest.Mocked<ActionItemEmployeeRepository>;
  let audit: jest.Mocked<AuditService>;

  function makeActor(overrides: Partial<RequestUser> = {}): RequestUser {
    return {
      sub: 'actor-1',
      email: 'actor@test.com',
      role: SystemRole.TENANT_ADMIN,
      tenantId: 'tenant-1',
      organizationId: null,
      organizationUnitId: null,
      iat: 0,
      exp: 0,
      ...overrides,
    };
  }

  function makeItem(overrides: Partial<ActionItem> = {}): ActionItemWithAssignee {
    return {
      id: 'action-1',
      tenantId: 'tenant-1',
      organizationId: 'org-1',
      title: 'Renew lease',
      description: null,
      assignedToEmployeeId: 'employee-1',
      dueDate: new Date('2026-12-31T00:00:00.000Z'),
      status: ActionItemStatus.OPEN,
      completedAt: null,
      createdAt: new Date('2026-12-01T00:00:00.000Z'),
      updatedAt: new Date('2026-12-01T00:00:00.000Z'),
      deletedAt: null,
      createdBy: 'actor-1',
      updatedBy: 'actor-1',
      assignedTo: { id: 'employee-1', firstName: 'Ama', lastName: 'Owusu' },
      ...overrides,
    };
  }

  function makeDto(overrides: Partial<CreateActionItemDto> = {}): CreateActionItemDto {
    return {
      title: 'Renew lease',
      assignedToEmployeeId: 'employee-1',
      dueDate: '2026-12-31',
      ...overrides,
    };
  }

  beforeEach(() => {
    actionItems = {
      create: jest.fn(),
      findById: jest.fn(),
      listForOrganization: jest.fn(),
      listForEmployee: jest.fn(),
      listOverdueForOrganizations: jest.fn(),
      update: jest.fn(),
      complete: jest.fn(),
      cancel: jest.fn(),
      employeeExistsInOrganization: jest.fn(),
    } as unknown as jest.Mocked<ActionItemRepository>;

    employees = { findByUserId: jest.fn() } as unknown as jest.Mocked<ActionItemEmployeeRepository>;
    audit = { record: jest.fn().mockResolvedValue(undefined) } as unknown as jest.Mocked<AuditService>;

    service = new ActionItemService(actionItems, employees, audit);
  });

  describe('create', () => {
    it('rejects an assignee outside the target organization', async () => {
      actionItems.employeeExistsInOrganization.mockResolvedValue(false);

      await expect(service.create('tenant-1', 'org-1', makeDto(), makeActor())).rejects.toThrow(NotFoundException);
      expect(actionItems.create).not.toHaveBeenCalled();
    });

    it('creates the item and reports isOverdue false for a future due date', async () => {
      actionItems.employeeExistsInOrganization.mockResolvedValue(true);
      actionItems.create.mockResolvedValue(makeItem({ dueDate: new Date('2099-01-01T00:00:00.000Z') }));

      const result = await service.create('tenant-1', 'org-1', makeDto(), makeActor());

      expect(result.isOverdue).toBe(false);
      expect(result.assignedToName).toBe('Ama Owusu');
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'action_item.created', resourceId: 'action-1' }),
      );
    });
  });

  describe('findById / update / complete / cancel - organization scope', () => {
    it('rejects an ORG_ADMIN acting on a different organization\'s item', async () => {
      actionItems.findById.mockResolvedValue(makeItem({ organizationId: 'org-9' }));
      const actor = makeActor({ role: SystemRole.ORG_ADMIN, organizationId: 'org-1' });

      await expect(service.findById('tenant-1', 'action-1', actor)).rejects.toThrow(ForbiddenException);
    });

    it('allows an ORG_ADMIN acting on their own organization\'s item', async () => {
      actionItems.findById.mockResolvedValue(makeItem({ organizationId: 'org-1' }));
      const actor = makeActor({ role: SystemRole.ORG_ADMIN, organizationId: 'org-1' });

      await expect(service.findById('tenant-1', 'action-1', actor)).resolves.toMatchObject({ id: 'action-1' });
    });

    it('throws NotFoundException for a missing item', async () => {
      actionItems.findById.mockResolvedValue(null);

      await expect(service.findById('tenant-1', 'missing', makeActor())).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('rejects reassigning to an employee outside the item\'s organization', async () => {
      actionItems.findById.mockResolvedValue(makeItem());
      actionItems.employeeExistsInOrganization.mockResolvedValue(false);

      await expect(
        service.update('tenant-1', 'action-1', { assignedToEmployeeId: 'employee-9' }, makeActor()),
      ).rejects.toThrow(NotFoundException);
      expect(actionItems.update).not.toHaveBeenCalled();
    });
  });

  describe('complete / cancel', () => {
    it('marks DONE and records an audit entry', async () => {
      actionItems.findById.mockResolvedValue(makeItem());
      actionItems.complete.mockResolvedValue(makeItem({ status: ActionItemStatus.DONE, completedAt: new Date() }));

      const result = await service.complete('tenant-1', 'action-1', makeActor());

      expect(result.status).toBe('DONE');
      expect(result.isOverdue).toBe(false);
      expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'action_item.completed' }));
    });

    it('marks CANCELLED and records an audit entry', async () => {
      actionItems.findById.mockResolvedValue(makeItem());
      actionItems.cancel.mockResolvedValue(makeItem({ status: ActionItemStatus.CANCELLED }));

      const result = await service.cancel('tenant-1', 'action-1', makeActor());

      expect(result.status).toBe('CANCELLED');
      expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'action_item.cancelled' }));
    });
  });

  describe('listForSelf', () => {
    it('rejects a caller with no linked employee record', async () => {
      employees.findByUserId.mockResolvedValue(null);

      await expect(service.listForSelf('tenant-1', makeActor())).rejects.toThrow(ForbiddenException);
    });

    it('lists only items assigned to the caller\'s own employee record', async () => {
      employees.findByUserId.mockResolvedValue({ id: 'employee-1', organizationId: 'org-1', firstName: 'Ama', lastName: 'Owusu' });
      actionItems.listForEmployee.mockResolvedValue([makeItem()]);

      const result = await service.listForSelf('tenant-1', makeActor());

      expect(actionItems.listForEmployee).toHaveBeenCalledWith('tenant-1', 'employee-1');
      expect(result).toHaveLength(1);
    });
  });

  describe('completeForSelf', () => {
    it('rejects completing an item not assigned to the caller', async () => {
      employees.findByUserId.mockResolvedValue({ id: 'employee-1', organizationId: 'org-1', firstName: 'Ama', lastName: 'Owusu' });
      actionItems.findById.mockResolvedValue(makeItem({ assignedToEmployeeId: 'employee-9' }));

      await expect(service.completeForSelf('tenant-1', 'action-1', makeActor())).rejects.toThrow(ForbiddenException);
      expect(actionItems.complete).not.toHaveBeenCalled();
    });

    it('completes an item assigned to the caller', async () => {
      employees.findByUserId.mockResolvedValue({ id: 'employee-1', organizationId: 'org-1', firstName: 'Ama', lastName: 'Owusu' });
      actionItems.findById.mockResolvedValue(makeItem({ assignedToEmployeeId: 'employee-1' }));
      actionItems.complete.mockResolvedValue(makeItem({ status: ActionItemStatus.DONE, completedAt: new Date() }));

      const result = await service.completeForSelf('tenant-1', 'action-1', makeActor());

      expect(result.status).toBe('DONE');
    });
  });

  describe('isOverdue', () => {
    it('is true for an OPEN item past its due date', async () => {
      actionItems.employeeExistsInOrganization.mockResolvedValue(true);
      actionItems.create.mockResolvedValue(makeItem({ dueDate: new Date('2020-01-01T00:00:00.000Z'), status: ActionItemStatus.OPEN }));

      const result = await service.create('tenant-1', 'org-1', makeDto(), makeActor());

      expect(result.isOverdue).toBe(true);
    });

    it('is false for a DONE item even if its due date has passed', async () => {
      actionItems.employeeExistsInOrganization.mockResolvedValue(true);
      actionItems.create.mockResolvedValue(
        makeItem({ dueDate: new Date('2020-01-01T00:00:00.000Z'), status: ActionItemStatus.DONE }),
      );

      const result = await service.create('tenant-1', 'org-1', makeDto(), makeActor());

      expect(result.isOverdue).toBe(false);
    });
  });
});
