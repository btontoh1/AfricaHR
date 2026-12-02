import { Injectable } from '@nestjs/common';
import { Decision, DecisionStatus } from '@prisma/client';
import { PrismaService } from '@africahr/platform-database';

export interface DecisionOwner {
  id: string;
  firstName: string;
  lastName: string;
}

/** Used for decisions nested under a MeetingMinutes - see MeetingMinutesRepository. */
export interface DecisionWithOwner extends Decision {
  owner: DecisionOwner | null;
}

/**
 * This repository's own return type additionally carries the parent
 * meeting's organizationId - enough for MeetingMinutesService to re-check
 * assertOrganizationScope when a decision is looked up directly by id,
 * since MeetingMinutesItemController's decision routes are already scoped
 * via the :id (meeting) param, but this is kept available for that same
 * reasoning as ActionItemItemController re-checking against the loaded
 * item's own organizationId.
 */
export interface DecisionWithOwnerAndScope extends DecisionWithOwner {
  meetingMinutes: { organizationId: string };
}

export interface CreateDecisionInput {
  meetingMinutesId: string;
  decisionText: string;
  ownerEmployeeId?: string;
  dueDate?: Date;
  createdBy?: string;
}

export interface UpdateDecisionInput {
  decisionText?: string;
  ownerEmployeeId?: string | null;
  dueDate?: Date | null;
  status?: DecisionStatus;
  updatedBy?: string;
}

const OWNER_SELECT = { id: true, firstName: true, lastName: true } as const;
const INCLUDE = {
  owner: { select: OWNER_SELECT },
  meetingMinutes: { select: { organizationId: true } },
} as const;

@Injectable()
export class DecisionRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(tenantId: string, input: CreateDecisionInput): Promise<DecisionWithOwnerAndScope> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.decision.create({
        data: {
          tenantId,
          meetingMinutesId: input.meetingMinutesId,
          decisionText: input.decisionText,
          ownerEmployeeId: input.ownerEmployeeId,
          dueDate: input.dueDate,
          createdBy: input.createdBy,
          updatedBy: input.createdBy,
        },
        include: INCLUDE,
      }),
    );
  }

  findById(tenantId: string, id: string): Promise<DecisionWithOwnerAndScope | null> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.decision.findFirst({ where: { id, tenantId, deletedAt: null }, include: INCLUDE }),
    );
  }

  update(tenantId: string, id: string, input: UpdateDecisionInput): Promise<DecisionWithOwnerAndScope> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.decision.update({
        where: { id },
        data: {
          decisionText: input.decisionText,
          ownerEmployeeId: input.ownerEmployeeId,
          dueDate: input.dueDate,
          status: input.status,
          updatedBy: input.updatedBy,
        },
        include: INCLUDE,
      }),
    );
  }
}
