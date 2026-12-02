import { Injectable } from '@nestjs/common';
import { MeetingMinutes } from '@prisma/client';
import { PrismaService } from '@africahr/platform-database';
import { DecisionWithOwner } from './decision.repository';

export interface MeetingMinutesWithDecisions extends MeetingMinutes {
  decisions: DecisionWithOwner[];
}

export interface CreateMeetingMinutesInput {
  organizationId: string;
  title: string;
  meetingDate: Date;
  attendees?: string;
  notes?: string;
  createdBy?: string;
}

export interface UpdateMeetingMinutesInput {
  title?: string;
  meetingDate?: Date;
  attendees?: string;
  notes?: string;
  updatedBy?: string;
}

const OWNER_SELECT = { id: true, firstName: true, lastName: true } as const;
const INCLUDE = {
  decisions: {
    where: { deletedAt: null },
    include: { owner: { select: OWNER_SELECT } },
    orderBy: { createdAt: 'asc' },
  },
} as const;
const ORDER_BY = { meetingDate: 'desc' } as const;

@Injectable()
export class MeetingMinutesRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(tenantId: string, input: CreateMeetingMinutesInput): Promise<MeetingMinutesWithDecisions> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.meetingMinutes.create({
        data: {
          tenantId,
          organizationId: input.organizationId,
          title: input.title,
          meetingDate: input.meetingDate,
          attendees: input.attendees,
          notes: input.notes,
          createdBy: input.createdBy,
          updatedBy: input.createdBy,
        },
        include: INCLUDE,
      }),
    );
  }

  findById(tenantId: string, id: string): Promise<MeetingMinutesWithDecisions | null> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.meetingMinutes.findFirst({ where: { id, tenantId, deletedAt: null }, include: INCLUDE }),
    );
  }

  listForOrganization(tenantId: string, organizationId: string): Promise<MeetingMinutesWithDecisions[]> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.meetingMinutes.findMany({
        where: { tenantId, organizationId, deletedAt: null },
        include: INCLUDE,
        orderBy: ORDER_BY,
      }),
    );
  }

  update(tenantId: string, id: string, input: UpdateMeetingMinutesInput): Promise<MeetingMinutesWithDecisions> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.meetingMinutes.update({
        where: { id },
        data: {
          title: input.title,
          meetingDate: input.meetingDate,
          attendees: input.attendees,
          notes: input.notes,
          updatedBy: input.updatedBy,
        },
        include: INCLUDE,
      }),
    );
  }
}
