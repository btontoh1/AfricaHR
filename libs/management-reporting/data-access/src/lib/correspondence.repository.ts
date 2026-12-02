import { Injectable } from '@nestjs/common';
import { Correspondence, CorrespondenceDirection, CorrespondenceStatus } from '@prisma/client';
import { PrismaService } from '@africahr/platform-database';

export interface CorrespondenceOwner {
  id: string;
  firstName: string;
  lastName: string;
}

export interface CorrespondenceWithOwner extends Correspondence {
  owner: CorrespondenceOwner | null;
}

export interface CreateCorrespondenceInput {
  organizationId: string;
  direction: CorrespondenceDirection;
  counterpart: string;
  subject: string;
  correspondenceDate: Date;
  summary?: string;
  ownerEmployeeId?: string;
  createdBy?: string;
}

export interface UpdateCorrespondenceInput {
  direction?: CorrespondenceDirection;
  counterpart?: string;
  subject?: string;
  correspondenceDate?: Date;
  summary?: string;
  ownerEmployeeId?: string | null;
  status?: CorrespondenceStatus;
  updatedBy?: string;
}

const OWNER_SELECT = { id: true, firstName: true, lastName: true } as const;
const INCLUDE = { owner: { select: OWNER_SELECT } } as const;
const ORDER_BY = { correspondenceDate: 'desc' } as const;

@Injectable()
export class CorrespondenceRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(tenantId: string, input: CreateCorrespondenceInput): Promise<CorrespondenceWithOwner> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.correspondence.create({
        data: {
          tenantId,
          organizationId: input.organizationId,
          direction: input.direction,
          counterpart: input.counterpart,
          subject: input.subject,
          correspondenceDate: input.correspondenceDate,
          summary: input.summary,
          ownerEmployeeId: input.ownerEmployeeId,
          createdBy: input.createdBy,
          updatedBy: input.createdBy,
        },
        include: INCLUDE,
      }),
    );
  }

  findById(tenantId: string, id: string): Promise<CorrespondenceWithOwner | null> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.correspondence.findFirst({ where: { id, tenantId, deletedAt: null }, include: INCLUDE }),
    );
  }

  listForOrganization(tenantId: string, organizationId: string): Promise<CorrespondenceWithOwner[]> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.correspondence.findMany({
        where: { tenantId, organizationId, deletedAt: null },
        include: INCLUDE,
        orderBy: ORDER_BY,
      }),
    );
  }

  update(tenantId: string, id: string, input: UpdateCorrespondenceInput): Promise<CorrespondenceWithOwner> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.correspondence.update({
        where: { id },
        data: {
          direction: input.direction,
          counterpart: input.counterpart,
          subject: input.subject,
          correspondenceDate: input.correspondenceDate,
          summary: input.summary,
          ownerEmployeeId: input.ownerEmployeeId,
          status: input.status,
          updatedBy: input.updatedBy,
        },
        include: INCLUDE,
      }),
    );
  }
}
