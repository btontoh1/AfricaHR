import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Decision, DecisionStatus, MeetingMinutes } from '@prisma/client';
import { AuditService } from '@africahr/platform-audit';
import { RequestUser, SystemRole } from '@africahr/platform-auth';
import {
  DecisionRepository,
  DecisionWithOwnerAndScope,
  ManagementReportingEmployeeRepository,
  MeetingMinutesRepository,
  MeetingMinutesWithDecisions,
} from '@africahr/management-reporting-data-access';
import { MeetingMinutesService } from './meeting-minutes.service';
import { CreateMeetingMinutesDto } from './dto/create-meeting-minutes.dto';
import { CreateDecisionDto } from './dto/create-decision.dto';

describe('MeetingMinutesService', () => {
  let service: MeetingMinutesService;
  let meetings: jest.Mocked<MeetingMinutesRepository>;
  let decisions: jest.Mocked<DecisionRepository>;
  let employees: jest.Mocked<ManagementReportingEmployeeRepository>;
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

  function makeMeeting(overrides: Partial<MeetingMinutes> = {}): MeetingMinutesWithDecisions {
    return {
      id: 'meeting-1',
      tenantId: 'tenant-1',
      organizationId: 'org-1',
      title: 'Weekly ops review',
      meetingDate: new Date('2026-12-01T00:00:00.000Z'),
      attendees: null,
      notes: null,
      createdAt: new Date('2026-12-01T00:00:00.000Z'),
      updatedAt: new Date('2026-12-01T00:00:00.000Z'),
      deletedAt: null,
      createdBy: 'actor-1',
      updatedBy: 'actor-1',
      decisions: [],
      ...overrides,
    };
  }

  function makeDecision(overrides: Partial<Decision> = {}): DecisionWithOwnerAndScope {
    return {
      id: 'decision-1',
      tenantId: 'tenant-1',
      meetingMinutesId: 'meeting-1',
      decisionText: 'Approve the new vendor contract',
      ownerEmployeeId: null,
      dueDate: null,
      status: DecisionStatus.OPEN,
      createdAt: new Date('2026-12-01T00:00:00.000Z'),
      updatedAt: new Date('2026-12-01T00:00:00.000Z'),
      deletedAt: null,
      createdBy: 'actor-1',
      updatedBy: 'actor-1',
      owner: null,
      meetingMinutes: { organizationId: 'org-1' },
      ...overrides,
    };
  }

  function makeDto(overrides: Partial<CreateMeetingMinutesDto> = {}): CreateMeetingMinutesDto {
    return {
      title: 'Weekly ops review',
      meetingDate: '2026-12-01',
      ...overrides,
    };
  }

  function makeDecisionDto(overrides: Partial<CreateDecisionDto> = {}): CreateDecisionDto {
    return {
      decisionText: 'Approve the new vendor contract',
      ...overrides,
    };
  }

  beforeEach(() => {
    meetings = {
      create: jest.fn(),
      findById: jest.fn(),
      listForOrganization: jest.fn(),
      update: jest.fn(),
    } as unknown as jest.Mocked<MeetingMinutesRepository>;

    decisions = {
      create: jest.fn(),
      findById: jest.fn(),
      update: jest.fn(),
    } as unknown as jest.Mocked<DecisionRepository>;

    employees = { employeeExistsInOrganization: jest.fn() } as unknown as jest.Mocked<ManagementReportingEmployeeRepository>;
    audit = { record: jest.fn().mockResolvedValue(undefined) } as unknown as jest.Mocked<AuditService>;

    service = new MeetingMinutesService(meetings, decisions, employees, audit);
  });

  describe('create', () => {
    it('creates the meeting and records an audit entry', async () => {
      meetings.create.mockResolvedValue(makeMeeting());

      const result = await service.create('tenant-1', 'org-1', makeDto(), makeActor());

      expect(result.id).toBe('meeting-1');
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'management_reporting.meeting_minutes_created', resourceId: 'meeting-1' }),
      );
    });
  });

  describe('findById / update - organization scope', () => {
    it("rejects an ORG_ADMIN acting on a different organization's meeting", async () => {
      meetings.findById.mockResolvedValue(makeMeeting({ organizationId: 'org-9' }));
      const actor = makeActor({ role: SystemRole.ORG_ADMIN, organizationId: 'org-1' });

      await expect(service.findById('tenant-1', 'meeting-1', actor)).rejects.toThrow(ForbiddenException);
    });

    it("allows an ORG_ADMIN acting on their own organization's meeting", async () => {
      meetings.findById.mockResolvedValue(makeMeeting({ organizationId: 'org-1' }));
      const actor = makeActor({ role: SystemRole.ORG_ADMIN, organizationId: 'org-1' });

      await expect(service.findById('tenant-1', 'meeting-1', actor)).resolves.toMatchObject({ id: 'meeting-1' });
    });

    it('throws NotFoundException for a missing meeting', async () => {
      meetings.findById.mockResolvedValue(null);

      await expect(service.findById('tenant-1', 'missing', makeActor())).rejects.toThrow(NotFoundException);
    });
  });

  describe('addDecision', () => {
    it('rejects an owner outside the meeting\'s organization', async () => {
      meetings.findById.mockResolvedValue(makeMeeting());
      employees.employeeExistsInOrganization.mockResolvedValue(false);

      await expect(
        service.addDecision('tenant-1', 'meeting-1', makeDecisionDto({ ownerEmployeeId: 'emp-9' }), makeActor()),
      ).rejects.toThrow(NotFoundException);
      expect(decisions.create).not.toHaveBeenCalled();
    });

    it('creates the decision and records an audit entry', async () => {
      meetings.findById.mockResolvedValue(makeMeeting());
      decisions.create.mockResolvedValue(makeDecision());

      const result = await service.addDecision('tenant-1', 'meeting-1', makeDecisionDto(), makeActor());

      expect(result.id).toBe('decision-1');
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'management_reporting.decision_created', resourceId: 'decision-1' }),
      );
    });

    it('reports isOverdue true for an OPEN decision past its due date', async () => {
      meetings.findById.mockResolvedValue(makeMeeting());
      decisions.create.mockResolvedValue(
        makeDecision({ dueDate: new Date('2020-01-01T00:00:00.000Z'), status: DecisionStatus.OPEN }),
      );

      const result = await service.addDecision('tenant-1', 'meeting-1', makeDecisionDto(), makeActor());

      expect(result.isOverdue).toBe(true);
    });
  });

  describe('updateDecision', () => {
    it('rejects a decision that belongs to a different meeting', async () => {
      meetings.findById.mockResolvedValue(makeMeeting());
      decisions.findById.mockResolvedValue(makeDecision({ meetingMinutesId: 'other-meeting' }));

      await expect(
        service.updateDecision('tenant-1', 'meeting-1', 'decision-1', { status: DecisionStatus.DONE }, makeActor()),
      ).rejects.toThrow(NotFoundException);
      expect(decisions.update).not.toHaveBeenCalled();
    });

    it('updates the decision and records an audit entry', async () => {
      meetings.findById.mockResolvedValue(makeMeeting());
      decisions.findById.mockResolvedValue(makeDecision());
      decisions.update.mockResolvedValue(makeDecision({ status: DecisionStatus.DONE }));

      const result = await service.updateDecision(
        'tenant-1',
        'meeting-1',
        'decision-1',
        { status: DecisionStatus.DONE },
        makeActor(),
      );

      expect(result.status).toBe('DONE');
      expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'management_reporting.decision_updated' }));
    });

    it('clears the owner and due date when both are set to null', async () => {
      meetings.findById.mockResolvedValue(makeMeeting());
      decisions.findById.mockResolvedValue(makeDecision({ ownerEmployeeId: 'emp-1', dueDate: new Date() }));
      decisions.update.mockResolvedValue(makeDecision({ ownerEmployeeId: null, dueDate: null }));

      await service.updateDecision(
        'tenant-1',
        'meeting-1',
        'decision-1',
        { ownerEmployeeId: null, dueDate: null },
        makeActor(),
      );

      expect(decisions.update).toHaveBeenCalledWith(
        'tenant-1',
        'decision-1',
        expect.objectContaining({ ownerEmployeeId: null, dueDate: null }),
      );
    });
  });
});
