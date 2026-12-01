import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ActionItemStatus } from '@prisma/client';
import {
  ActionItemEmployeeRepository,
  ActionItemRepository,
  ActionItemWithAssignee,
} from '@africahr/action-items-data-access';
import { assertOrganizationScope, RequestUser } from '@africahr/platform-auth';
import { AuditService } from '@africahr/platform-audit';
import { CreateActionItemDto } from './dto/create-action-item.dto';
import { UpdateActionItemDto } from './dto/update-action-item.dto';
import { ActionItemResponseDto } from './dto/action-item-response.dto';

/**
 * The "approvals and follow-ups" register from the Josh Group Connect
 * proposal - a general-purpose action item, standalone from the Finance/
 * Leave approval feeds already on the CEO Dashboard/Company Workspace
 * (see CeoDashboardService's own doc comment for why those aren't
 * unified with this one). Company-level only in v1: TENANT_ADMIN manages
 * any company's items via ActionItemController (organizationId is a URL
 * param there, checked once by assertOrganizationScope); ORG_ADMIN only
 * their own. Item-level actions (update/complete/cancel) re-check
 * assertOrganizationScope here against the loaded item's own
 * organizationId, since the URL for those doesn't carry one.
 */
@Injectable()
export class ActionItemService {
  constructor(
    private readonly actionItems: ActionItemRepository,
    private readonly employees: ActionItemEmployeeRepository,
    private readonly audit: AuditService,
  ) {}

  async create(
    tenantId: string,
    organizationId: string,
    dto: CreateActionItemDto,
    actor: RequestUser,
  ): Promise<ActionItemResponseDto> {
    const assigneeInOrg = await this.actionItems.employeeExistsInOrganization(
      tenantId,
      organizationId,
      dto.assignedToEmployeeId,
    );
    if (!assigneeInOrg) {
      throw new NotFoundException(`Employee "${dto.assignedToEmployeeId}" not found in this organization`);
    }

    const item = await this.actionItems.create(tenantId, {
      organizationId,
      title: dto.title,
      description: dto.description,
      assignedToEmployeeId: dto.assignedToEmployeeId,
      dueDate: new Date(dto.dueDate),
      createdBy: actor.sub,
    });

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'action_item.created',
      resourceType: 'ActionItem',
      resourceId: item.id,
      metadata: { organizationId, assignedToEmployeeId: dto.assignedToEmployeeId },
    });

    return this.toDto(item);
  }

  async listForOrganization(tenantId: string, organizationId: string): Promise<ActionItemResponseDto[]> {
    const items = await this.actionItems.listForOrganization(tenantId, organizationId);
    return items.map((item) => this.toDto(item));
  }

  async findById(tenantId: string, id: string, actor: RequestUser): Promise<ActionItemResponseDto> {
    const item = await this.requireItem(tenantId, id, actor);
    return this.toDto(item);
  }

  async update(
    tenantId: string,
    id: string,
    dto: UpdateActionItemDto,
    actor: RequestUser,
  ): Promise<ActionItemResponseDto> {
    const existing = await this.requireItem(tenantId, id, actor);

    if (dto.assignedToEmployeeId) {
      const assigneeInOrg = await this.actionItems.employeeExistsInOrganization(
        tenantId,
        existing.organizationId,
        dto.assignedToEmployeeId,
      );
      if (!assigneeInOrg) {
        throw new NotFoundException(`Employee "${dto.assignedToEmployeeId}" not found in this organization`);
      }
    }

    const updated = await this.actionItems.update(tenantId, id, {
      title: dto.title,
      description: dto.description,
      assignedToEmployeeId: dto.assignedToEmployeeId,
      dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
      updatedBy: actor.sub,
    });

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'action_item.updated',
      resourceType: 'ActionItem',
      resourceId: id,
    });

    return this.toDto(updated);
  }

  async complete(tenantId: string, id: string, actor: RequestUser): Promise<ActionItemResponseDto> {
    await this.requireItem(tenantId, id, actor);
    return this.completeInternal(tenantId, id, actor, 'action_item.completed');
  }

  async cancel(tenantId: string, id: string, actor: RequestUser): Promise<ActionItemResponseDto> {
    await this.requireItem(tenantId, id, actor);

    const updated = await this.actionItems.cancel(tenantId, id, actor.sub);

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'action_item.cancelled',
      resourceType: 'ActionItem',
      resourceId: id,
    });

    return this.toDto(updated);
  }

  /** Self-service "my actions" tier - every item assigned to the caller's own Employee record. */
  async listForSelf(tenantId: string, actor: RequestUser): Promise<ActionItemResponseDto[]> {
    const employee = await this.requireEmployee(tenantId, actor);
    const items = await this.actionItems.listForEmployee(tenantId, employee.id);
    return items.map((item) => this.toDto(item));
  }

  /** Self-service complete - only reachable for an item actually assigned to the caller. */
  async completeForSelf(tenantId: string, id: string, actor: RequestUser): Promise<ActionItemResponseDto> {
    const employee = await this.requireEmployee(tenantId, actor);
    const item = await this.actionItems.findById(tenantId, id);
    if (!item) {
      throw new NotFoundException(`Action item "${id}" not found`);
    }
    if (item.assignedToEmployeeId !== employee.id) {
      throw new ForbiddenException('This action item is not assigned to you');
    }

    return this.completeInternal(tenantId, id, actor, 'action_item.completed');
  }

  private async completeInternal(
    tenantId: string,
    id: string,
    actor: RequestUser,
    auditAction: string,
  ): Promise<ActionItemResponseDto> {
    const updated = await this.actionItems.complete(tenantId, id, actor.sub);

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: auditAction,
      resourceType: 'ActionItem',
      resourceId: id,
    });

    return this.toDto(updated);
  }

  private async requireItem(tenantId: string, id: string, actor: RequestUser): Promise<ActionItemWithAssignee> {
    const item = await this.actionItems.findById(tenantId, id);
    if (!item) {
      throw new NotFoundException(`Action item "${id}" not found`);
    }
    assertOrganizationScope(actor, item.organizationId);
    return item;
  }

  private async requireEmployee(tenantId: string, actor: RequestUser) {
    const employee = await this.employees.findByUserId(tenantId, actor.sub);
    if (!employee) {
      throw new ForbiddenException('No employee record linked to this account');
    }
    return employee;
  }

  private toDto(item: ActionItemWithAssignee): ActionItemResponseDto {
    return {
      id: item.id,
      organizationId: item.organizationId,
      title: item.title,
      description: item.description,
      assignedToEmployeeId: item.assignedToEmployeeId,
      assignedToName: `${item.assignedTo.firstName} ${item.assignedTo.lastName}`,
      dueDate: item.dueDate.toISOString(),
      status: item.status,
      isOverdue: item.status === ActionItemStatus.OPEN && item.dueDate < new Date(),
      completedAt: item.completedAt ? item.completedAt.toISOString() : null,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    };
  }
}
