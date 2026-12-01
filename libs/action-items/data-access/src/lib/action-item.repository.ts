import { Injectable } from '@nestjs/common';
import { ActionItem, ActionItemStatus } from '@prisma/client';
import { PrismaService } from '@africahr/platform-database';

export interface ActionItemAssignee {
  id: string;
  firstName: string;
  lastName: string;
}

export interface ActionItemWithAssignee extends ActionItem {
  assignedTo: ActionItemAssignee;
}

export interface CreateActionItemInput {
  organizationId: string;
  title: string;
  description?: string;
  assignedToEmployeeId: string;
  dueDate: Date;
  createdBy?: string;
}

export interface UpdateActionItemInput {
  title?: string;
  description?: string;
  assignedToEmployeeId?: string;
  dueDate?: Date;
  updatedBy?: string;
}

const ASSIGNEE_SELECT = { id: true, firstName: true, lastName: true } as const;
const INCLUDE = { assignedTo: { select: ASSIGNEE_SELECT } } as const;
const ORDER_BY = { dueDate: 'asc' } as const;

@Injectable()
export class ActionItemRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(tenantId: string, input: CreateActionItemInput): Promise<ActionItemWithAssignee> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.actionItem.create({
        data: {
          tenantId,
          organizationId: input.organizationId,
          title: input.title,
          description: input.description,
          assignedToEmployeeId: input.assignedToEmployeeId,
          dueDate: input.dueDate,
          createdBy: input.createdBy,
          updatedBy: input.createdBy,
        },
        include: INCLUDE,
      }),
    );
  }

  findById(tenantId: string, id: string): Promise<ActionItemWithAssignee | null> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.actionItem.findFirst({ where: { id, tenantId, deletedAt: null }, include: INCLUDE }),
    );
  }

  listForOrganization(tenantId: string, organizationId: string): Promise<ActionItemWithAssignee[]> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.actionItem.findMany({
        where: { tenantId, organizationId, deletedAt: null },
        include: INCLUDE,
        orderBy: ORDER_BY,
      }),
    );
  }

  listForEmployee(tenantId: string, employeeId: string): Promise<ActionItemWithAssignee[]> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.actionItem.findMany({
        where: { tenantId, assignedToEmployeeId: employeeId, deletedAt: null },
        include: INCLUDE,
        orderBy: ORDER_BY,
      }),
    );
  }

  /**
   * Every open, past-due item across the given organizations - the raw
   * material CeoDashboardService/CompanyWorkspaceService surface as
   * "overdue actions" alongside Finance/Leave's own pending-approval
   * feeds. "Overdue" is computed here (status OPEN, dueDate < now), never
   * stored - same reasoning as every other derived value in this schema.
   */
  listOverdueForOrganizations(tenantId: string, organizationIds: string[]): Promise<ActionItemWithAssignee[]> {
    if (organizationIds.length === 0) {
      return Promise.resolve([]);
    }
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.actionItem.findMany({
        where: {
          tenantId,
          organizationId: { in: organizationIds },
          deletedAt: null,
          status: ActionItemStatus.OPEN,
          dueDate: { lt: new Date() },
        },
        include: INCLUDE,
        orderBy: ORDER_BY,
      }),
    );
  }

  update(tenantId: string, id: string, input: UpdateActionItemInput): Promise<ActionItemWithAssignee> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.actionItem.update({
        where: { id },
        data: {
          title: input.title,
          description: input.description,
          assignedToEmployeeId: input.assignedToEmployeeId,
          dueDate: input.dueDate,
          updatedBy: input.updatedBy,
        },
        include: INCLUDE,
      }),
    );
  }

  complete(tenantId: string, id: string, updatedBy?: string): Promise<ActionItemWithAssignee> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.actionItem.update({
        where: { id },
        data: { status: ActionItemStatus.DONE, completedAt: new Date(), updatedBy },
        include: INCLUDE,
      }),
    );
  }

  cancel(tenantId: string, id: string, updatedBy?: string): Promise<ActionItemWithAssignee> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.actionItem.update({
        where: { id },
        data: { status: ActionItemStatus.CANCELLED, updatedBy },
        include: INCLUDE,
      }),
    );
  }

  async employeeExistsInOrganization(tenantId: string, organizationId: string, employeeId: string): Promise<boolean> {
    const employee = await this.prisma.withTenantContext(tenantId, (tx) =>
      tx.employee.findFirst({
        where: { id: employeeId, tenantId, organizationId, deletedAt: null },
        select: { id: true },
      }),
    );
    return employee !== null;
  }
}
