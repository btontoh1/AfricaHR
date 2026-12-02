import { Injectable, NotFoundException } from '@nestjs/common';
import { DecisionStatus } from '@prisma/client';
import {
  DecisionRepository,
  DecisionWithOwner,
  ManagementReportingEmployeeRepository,
  MeetingMinutesRepository,
  MeetingMinutesWithDecisions,
} from '@africahr/management-reporting-data-access';
import { assertOrganizationScope, RequestUser } from '@africahr/platform-auth';
import { AuditService } from '@africahr/platform-audit';
import { CreateMeetingMinutesDto } from './dto/create-meeting-minutes.dto';
import { UpdateMeetingMinutesDto } from './dto/update-meeting-minutes.dto';
import { CreateDecisionDto } from './dto/create-decision.dto';
import { UpdateDecisionDto } from './dto/update-decision.dto';
import { MeetingMinutesResponseDto } from './dto/meeting-minutes-response.dto';
import { DecisionResponseDto } from './dto/decision-response.dto';

/**
 * The "management reporting" module from the Josh Group Connect proposal -
 * meeting minutes with decisions recorded against them, each optionally
 * owned and due-dated. Company-level only, same split as ActionItemService:
 * ActionItemController's counterpart (MeetingMinutesController) takes
 * organizationId as a URL param checked once by assertOrganizationScope;
 * item-level routes (get/update a meeting, add/update a decision) re-check
 * scope here against the loaded meeting's own organizationId, since those
 * URLs don't carry one.
 */
@Injectable()
export class MeetingMinutesService {
  constructor(
    private readonly meetings: MeetingMinutesRepository,
    private readonly decisions: DecisionRepository,
    private readonly employees: ManagementReportingEmployeeRepository,
    private readonly audit: AuditService,
  ) {}

  async create(
    tenantId: string,
    organizationId: string,
    dto: CreateMeetingMinutesDto,
    actor: RequestUser,
  ): Promise<MeetingMinutesResponseDto> {
    const meeting = await this.meetings.create(tenantId, {
      organizationId,
      title: dto.title,
      meetingDate: new Date(dto.meetingDate),
      attendees: dto.attendees,
      notes: dto.notes,
      createdBy: actor.sub,
    });

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'management_reporting.meeting_minutes_created',
      resourceType: 'MeetingMinutes',
      resourceId: meeting.id,
      metadata: { organizationId },
    });

    return this.toDto(meeting);
  }

  async listForOrganization(tenantId: string, organizationId: string): Promise<MeetingMinutesResponseDto[]> {
    const meetings = await this.meetings.listForOrganization(tenantId, organizationId);
    return meetings.map((meeting) => this.toDto(meeting));
  }

  async findById(tenantId: string, id: string, actor: RequestUser): Promise<MeetingMinutesResponseDto> {
    const meeting = await this.requireMeeting(tenantId, id, actor);
    return this.toDto(meeting);
  }

  async update(
    tenantId: string,
    id: string,
    dto: UpdateMeetingMinutesDto,
    actor: RequestUser,
  ): Promise<MeetingMinutesResponseDto> {
    await this.requireMeeting(tenantId, id, actor);

    const updated = await this.meetings.update(tenantId, id, {
      title: dto.title,
      meetingDate: dto.meetingDate ? new Date(dto.meetingDate) : undefined,
      attendees: dto.attendees,
      notes: dto.notes,
      updatedBy: actor.sub,
    });

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'management_reporting.meeting_minutes_updated',
      resourceType: 'MeetingMinutes',
      resourceId: id,
    });

    return this.toDto(updated);
  }

  async addDecision(
    tenantId: string,
    meetingMinutesId: string,
    dto: CreateDecisionDto,
    actor: RequestUser,
  ): Promise<DecisionResponseDto> {
    const meeting = await this.requireMeeting(tenantId, meetingMinutesId, actor);

    if (dto.ownerEmployeeId) {
      await this.requireEmployeeInOrganization(tenantId, meeting.organizationId, dto.ownerEmployeeId);
    }

    const decision = await this.decisions.create(tenantId, {
      meetingMinutesId,
      decisionText: dto.decisionText,
      ownerEmployeeId: dto.ownerEmployeeId,
      dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
      createdBy: actor.sub,
    });

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'management_reporting.decision_created',
      resourceType: 'Decision',
      resourceId: decision.id,
      metadata: { meetingMinutesId },
    });

    return this.toDecisionDto(decision);
  }

  async updateDecision(
    tenantId: string,
    meetingMinutesId: string,
    decisionId: string,
    dto: UpdateDecisionDto,
    actor: RequestUser,
  ): Promise<DecisionResponseDto> {
    const meeting = await this.requireMeeting(tenantId, meetingMinutesId, actor);

    const existing = await this.decisions.findById(tenantId, decisionId);
    if (!existing || existing.meetingMinutesId !== meetingMinutesId) {
      throw new NotFoundException(`Decision "${decisionId}" not found on this meeting`);
    }

    if (dto.ownerEmployeeId) {
      await this.requireEmployeeInOrganization(tenantId, meeting.organizationId, dto.ownerEmployeeId);
    }

    const updated = await this.decisions.update(tenantId, decisionId, {
      decisionText: dto.decisionText,
      ownerEmployeeId: dto.ownerEmployeeId,
      dueDate: dto.dueDate === null ? null : dto.dueDate ? new Date(dto.dueDate) : undefined,
      status: dto.status,
      updatedBy: actor.sub,
    });

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'management_reporting.decision_updated',
      resourceType: 'Decision',
      resourceId: decisionId,
    });

    return this.toDecisionDto(updated);
  }

  private async requireMeeting(
    tenantId: string,
    id: string,
    actor: RequestUser,
  ): Promise<MeetingMinutesWithDecisions> {
    const meeting = await this.meetings.findById(tenantId, id);
    if (!meeting) {
      throw new NotFoundException(`Meeting minutes "${id}" not found`);
    }
    assertOrganizationScope(actor, meeting.organizationId);
    return meeting;
  }

  private async requireEmployeeInOrganization(
    tenantId: string,
    organizationId: string,
    employeeId: string,
  ): Promise<void> {
    const exists = await this.employees.employeeExistsInOrganization(tenantId, organizationId, employeeId);
    if (!exists) {
      throw new NotFoundException(`Employee "${employeeId}" not found in this organization`);
    }
  }

  private toDto(meeting: MeetingMinutesWithDecisions): MeetingMinutesResponseDto {
    return {
      id: meeting.id,
      organizationId: meeting.organizationId,
      title: meeting.title,
      meetingDate: meeting.meetingDate.toISOString(),
      attendees: meeting.attendees,
      notes: meeting.notes,
      decisions: meeting.decisions.map((decision) => this.toDecisionDto(decision)),
      createdAt: meeting.createdAt.toISOString(),
      updatedAt: meeting.updatedAt.toISOString(),
    };
  }

  private toDecisionDto(decision: DecisionWithOwner): DecisionResponseDto {
    return {
      id: decision.id,
      meetingMinutesId: decision.meetingMinutesId,
      decisionText: decision.decisionText,
      ownerEmployeeId: decision.ownerEmployeeId,
      ownerName: decision.owner ? `${decision.owner.firstName} ${decision.owner.lastName}` : null,
      dueDate: decision.dueDate ? decision.dueDate.toISOString() : null,
      status: decision.status,
      isOverdue: decision.status === DecisionStatus.OPEN && !!decision.dueDate && decision.dueDate < new Date(),
      createdAt: decision.createdAt.toISOString(),
      updatedAt: decision.updatedAt.toISOString(),
    };
  }
}
